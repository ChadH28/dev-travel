'use server';

import { promises as fs } from 'node:fs';
import { join } from 'node:path';
import { revalidatePath } from 'next/cache';

export interface TeamMember {
  name: string;
  city: string;
  passport: string;
}

export interface ItineraryEntry {
  id: string;
  createdAt: string;
  team: TeamMember[];
}

export interface SaveResult {
  ok: boolean;
  error?: string;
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

    // Read existing data, or start fresh
    let existing: ItineraryEntry[] = [];
    try {
      const raw = await fs.readFile(filePath, 'utf-8');
      existing = JSON.parse(raw);
    } catch {
      // File doesn't exist or is empty – that's okay
    }

    // Create new entry
    const entry: ItineraryEntry = {
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
      team: sanitizedMembers,
    };

    // Append and write back
    const updated = [...existing, entry];
    await fs.writeFile(filePath, JSON.stringify(updated, null, 2), 'utf-8');

    // Revalidate history page
    revalidatePath('/history');

    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Unknown error',
    };
  }
}