'use server';

import { promises as fs } from 'node:fs';
import { join } from 'node:path';
import { revalidatePath } from 'next/cache';

export interface TeamMember {
  name: string;
  city: string;
  passport: string;
}

export interface HubResult {
  city: string;
  country: string;
  countryCode: string;
  flightCost: number;
  visaFriction: number;
  visaStatus: string;
  wifiRating: number;
  totalScore: number;
}

export interface ItineraryEntry {
  id: string;
  createdAt: string;
  team: TeamMember[];
  calculatedResults?: HubResult[];
}

export interface SaveResult {
  ok: boolean;
  error?: string;
  calculatedResults?: HubResult[];
}

// 4 destination hubs
const HUBS: Array<{ city: string; country: string; countryCode: string }> = [
  { city: 'Lisbon', country: 'Portugal', countryCode: 'PT' },
  { city: 'Bangkok', country: 'Thailand', countryCode: 'TH' },
  { city: 'London', country: 'UK', countryCode: 'GB' },
  { city: 'New York', country: 'USA', countryCode: 'US' },
];

// Deterministic hash for stable mock values on server
function hashString(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash * 31 + str.charCodeAt(i)) % 100000;
  }
  return Math.abs(hash);
}

// Convert USD to ZAR (1 USD ≈ 16.4 ZAR since Rand is ~0.061 of USD)
const USD_TO_ZAR = 16.4;

async function fetchPassportMatrix() {
  const url =
    'https://cdn.jsdelivr.net/gh/ilyankou/passport-index-dataset@master/passport-index-matrix.json';
  try {
    const res = await fetch(url, { next: { revalidate: 86400 } });
    if (!res.ok) {
      console.error(`Passport API failed with status: ${res.status}`);
      return null;
    }
    return res.json() as Promise<Record<string, Record<string, string>>>;
  } catch (err) {
    console.error('Failed to fetch passport matrix:', err);
    return null;
  }
}

async function geocodeCity(city: string): Promise<{ lat: number; lon: number } | null> {
  const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(city)}`;
  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': 'dev-travel/1.0 (contact@yourdomain.com)' },
    });
    if (!res.ok) return null;
    const data = (await res.json()) as Array<{ lat: string; lon: string }>;
    if (data.length > 0) {
      return { lat: parseFloat(data[0].lat), lon: parseFloat(data[0].lon) };
    }
    return null;
  } catch {
    return null;
  }
}

async function calculateHubsLive(
  members: TeamMember[]
): Promise<HubResult[]> {
  const passportMatrix = await fetchPassportMatrix();

  const results: HubResult[] = await Promise.all(
    HUBS.map(async (hub) => {
      let totalVisaFriction = 0;
      let visaStatuses: string[] = [];

      for (const m of members) {
        const passportKey = m.passport
          .trim()
          .split(' ')
          .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
          .join(' ');
        const hubKey = hub.countryCode;
        const status = passportMatrix?.[passportKey]?.[hubKey];

        let friction = 50;
        let visaText = 'Visa Required';

        if (
          status === '3' ||
          status === 'Visa-free' ||
          String(status).toLowerCase().includes('free')
        ) {
          friction = 0;
          visaText = 'Visa Free';
        } else if (
          status === '2' ||
          status === 'Visa on arrival' ||
          String(status).toLowerCase().includes('arrival')
        ) {
          friction = 15;
          visaText = 'Visa on Arrival';
        }

        totalVisaFriction += friction;
        visaStatuses.push(visaText);
      }

      // Mock flight cost calculation (in USD, then convert to ZAR)
      const baseCostUsd = 600 + members.reduce((acc, m) => acc + m.city.length, 0) * 25;
      const variance = (hashString(hub.city) % 400) - 200;
      const flightCost = Math.round(Math.max(400, baseCostUsd + variance) * USD_TO_ZAR);

      // Mock wifi rating
      const wifiRating = 50 + (hashString(hub.countryCode + 'wifi') % 60);

      // Total score (flight in ZAR + visa friction)
      const totalScore = flightCost + totalVisaFriction * 10;

      return {
        city: hub.city,
        country: hub.country,
        countryCode: hub.countryCode.toLowerCase(),
        flightCost,
        visaFriction: totalVisaFriction,
        visaStatus: visaStatuses.join(', '),
        wifiRating,
        totalScore,
      };
    })
  );

  return results.sort((a, b) => a.totalScore - b.totalScore);
}

export async function saveItinerary(
  members: TeamMember[]
): Promise<SaveResult> {
  try {
    const dataDir = join(process.cwd(), 'data');
    const filePath = join(dataDir, 'itineraries.json');

    await fs.mkdir(dataDir, { recursive: true });

    const sanitizedMembers: TeamMember[] = members.map((m) => ({
      name: m.name.trim(),
      city: m.city.trim(),
      passport: m.passport.trim(),
    }));

    for (const m of sanitizedMembers) {
      if (!m.name || !m.city || !m.passport) {
        return {
          ok: false,
          error: 'All fields (Name, City, Passport) are required.',
        };
      }
    }

    const calculatedResults = await calculateHubsLive(sanitizedMembers);

    let existing: ItineraryEntry[] = [];
    try {
      const raw = await fs.readFile(filePath, 'utf-8');
      existing = JSON.parse(raw);
    } catch {
      // File doesn't exist yet – that's okay
    }

    const entry: ItineraryEntry = {
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
      team: sanitizedMembers,
      calculatedResults,
    };

    const updated = [...existing, entry];
    await fs.writeFile(filePath, JSON.stringify(updated, null, 2), 'utf-8');

    revalidatePath('/history');

    return { ok: true, calculatedResults };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Unknown error',
    };
  }
}