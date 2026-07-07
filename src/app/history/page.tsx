import { promises as fs } from 'node:fs';
import { join } from 'node:path';
import Link from 'next/link';
import { ItineraryEntry } from '@/app/actions/saveItinerary';

async function getItineraries(): Promise<ItineraryEntry[]> {
  try {
    const filePath = join(process.cwd(), 'data', 'itineraries.json');
    const raw = await fs.readFile(filePath, 'utf-8');
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

export default async function HistoryPage() {
  const itineraries = await getItineraries();

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-start p-4 py-16">
      <main className="w-full max-w-3xl space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Past Trips
          </h1>
          <Link
            href="/"
            className="text-indigo-600 text-sm font-medium hover:underline transition-all duration-200"
          >
            ← Back
          </Link>
        </div>

        {itineraries.length === 0 ? (
          <p className="text-slate-400 text-sm">No trips saved yet.</p>
        ) : (
          <div className="space-y-4">
            {itineraries.map((trip) => (
              <div
                key={trip.id}
                className="bg-white border border-slate-100 rounded-xl shadow-sm p-5"
              >
                <p className="text-xs text-slate-400 mb-3">
                  {new Date(trip.createdAt).toLocaleString()}
                </p>
                {trip.calculatedResults && trip.calculatedResults.length > 0 && (
                  <div className="mb-3 p-3 bg-indigo-50/30 border border-slate-100 rounded-lg">
                    <p className="text-xs font-medium text-slate-500 uppercase mb-1">
                      Top Hub: {trip.calculatedResults[0]?.city},{' '}
                      {trip.calculatedResults[0]?.country}
                    </p>
                    <p className="text-xs text-slate-600">
                      {trip.calculatedResults[0]?.visaStatus} • Score:{' '}
                      {trip.calculatedResults[0]?.totalScore}
                    </p>
                  </div>
                )}
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-100">
                      <th className="text-left font-medium text-slate-400 pb-2">
                        Name
                      </th>
                      <th className="text-left font-medium text-slate-400 pb-2">
                        Current City
                      </th>
                      <th className="text-left font-medium text-slate-400 pb-2">
                        Passport Country
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {trip.team.map((member, idx) => (
                      <tr key={idx} className="border-b border-slate-50 last:border-0">
                        <td className="py-2 text-slate-900">{member.name}</td>
                        <td className="py-2 text-slate-900">{member.city}</td>
                        <td className="py-2 text-slate-900">{member.passport}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}