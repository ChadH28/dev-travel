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

// 4 hardcoded destination hubs
const HUBS: Array<{ city: string; country: string; countryCode: string }> = [
  { city: 'Lisbon', country: 'Portugal', countryCode: 'pt' },
  { city: 'Bangkok', country: 'Thailand', countryCode: 'th' },
  { city: 'London', country: 'UK', countryCode: 'gb' },
  { city: 'New York', country: 'USA', countryCode: 'us' },
];

// Deterministic hash for stable mock values on server
function hashString(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash * 31 + str.charCodeAt(i)) % 100000;
  }
  return Math.abs(hash);
}

async function fetchPassportMatrix() {
  const url =
    'https://raw.githubusercontent.com/ilyankou/passport-index-dataset/master/passport-index-matrix.json';
  try {
    const res = await fetch(url, { next: { revalidate: 86400 } });
    if (!res.ok) return null;
    return res.json() as Promise<Record<string, Record<string, string>>>;
  } catch {
    return null;
  }
}

async function geocodeCity(city: string): Promise<{ lat: number; lon: number } | null> {
  const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(city)}`;
  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': 'dev-travel/1.0' },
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
        const passportKey = m.passport.charAt(0).toUpperCase() + m.passport.slice(1).toLowerCase();
        const hubKey = hub.countryCode;
        const status = passportMatrix?.[passportKey]?.[hubKey];

        let friction = 50; // default required
        let visaText = 'Visa Required';

        if (status === 'Visa-free') {
          friction = 0;
          visaText = 'Visa Free';
        } else if (status === 'Visa on arrival') {
          friction = 15;
          visaText = 'Visa on Arrival';
        }

        totalVisaFriction += friction;
        visaStatuses.push(visaText);
      }

      // Mock flight cost based on city length + deterministic hash
      const baseCost = 600 + members.reduce((acc, m) => acc + m.city.length, 0) * 25;
      const variance = (hashString(hub.city) % 400) - 200;
      const flightCost = Math.max(400, baseCost + variance);

      // Mock wifi rating (higher is better, based on hub)
      const wifiRating = 50 + (hashString(hub.countryCode + 'wifi') % 60);

      // Total score = flight cost + visa friction (lower is better)
      const totalScore = flightCost + totalVisaFriction * 10;

      return {
        city: hub.city,
        country: hub.country,
        countryCode: hub.countryCode,
        flightCost,
        visaFriction: totalVisaFriction,
        visaStatus: visaStatuses[0] || 'N/A',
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

    // Ensure directory exists
    await fs.mkdir(dataDir, { recursive: true });

    // Sanitize: trim all string fields
    const sanitizedMembers: TeamMember[] = members.map((m) => ({
      name: m.name.trim(),
      city: m.city.trim(),
      passport: m.passport.trim(),
    }));

    // Validate: reject if any field is empty after trim
    for (const m of sanitizedMembers) {
      if (!m.name || !m.city || !m.passport) {
        return {
          ok: false,
          error: 'All fields (Name, City, Passport) are required.',
        };
      }
    }

    // Calculate hubs with live APIs
    const calculatedResults = await calculateHubsLive(sanitizedMembers);

    // Read existing data, or start fresh
    let existing: ItineraryEntry[] = [];
    try {
      const raw = await fs.readFile(filePath, 'utf-8');
      existing = JSON.parse(raw);
    } catch {
      // File doesn't exist or is empty – that's okay
    }

    // Create new entry with calculated results
    const entry: ItineraryEntry = {
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
      team: sanitizedMembers,
      calculatedResults,
    };

    // Append and write back
    const updated = [...existing, entry];
    await fs.writeFile(filePath, JSON.stringify(updated, null, 2), 'utf-8');

    // Revalidate history page
    revalidatePath('/history');

    return { ok: true, calculatedResults };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Unknown error',
    };
  }
}