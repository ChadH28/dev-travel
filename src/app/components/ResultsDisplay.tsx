'use client';

import { HubResult } from '@/app/actions/saveItinerary';

interface ResultsDisplayProps {
  results: HubResult[];
}

export default function ResultsDisplay({ results }: ResultsDisplayProps) {
  const topThree = results.slice(0, 3);

  const getVisaBadgeClass = (visaStatus: string) => {
    if (visaStatus === 'Visa Free') {
      return 'bg-green-50 text-green-700 border-green-200';
    }
    return 'bg-amber-50 text-amber-700 border-amber-200';
  };

  return (
    <div className="w-full max-w-3xl mx-auto mt-8">
      <h2 className="text-lg font-semibold text-slate-900 tracking-tight mb-4">
        Top Meetup Hubs
      </h2>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {topThree.map((hub, index) => (
          <div
            key={hub.countryCode}
            className="bg-white border border-slate-100 rounded-xl shadow-sm p-5 transition-all duration-200 hover:shadow-md"
          >
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-medium text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                #{index + 1}
              </span>
              <span
                className={`text-xs font-medium px-2 py-0.5 rounded border ${getVisaBadgeClass(
                  hub.visaStatus
                )}`}
              >
                {hub.visaStatus}
              </span>
            </div>
            <h3 className="text-xl font-bold text-slate-900 tracking-tight">
              {hub.city}
            </h3>
            <p className="text-sm text-slate-600 mb-3">{hub.country}</p>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-400">Flight Estimate</span>
                 <span className="text-slate-900 font-medium">
                  R{hub.flightCost.toLocaleString()}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Wi-Fi Rating</span>
                <span className="text-slate-900 font-medium">
                  {hub.wifiRating} Mbps
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Total Score</span>
                <span className="text-indigo-600 font-medium">
                  {hub.totalScore}
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}