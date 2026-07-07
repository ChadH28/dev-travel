import TeamForm from '@/app/components/TeamForm';
import Link from 'next/link';

export default function Home() {
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4 py-16">
      <main className="w-full max-w-3xl space-y-8">
        <div className="text-center">
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 mb-2">
            Travel Planner for Remote Dev Teams
          </h1>
          <p className="text-slate-600">
            Enter your team members to calculate the best global meetup hubs.
          </p>
          <div className="mt-4">
            <Link
              href="/history"
              className="text-indigo-600 text-sm font-medium hover:underline transition-all duration-200"
            >
              View past trips →
            </Link>
          </div>
        </div>
        <TeamForm />
      </main>
    </div>
  );
}