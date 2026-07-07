'use client';

import { useState } from 'react';
import {
  saveItinerary,
  TeamMember,
  HubResult,
} from '@/app/actions/saveItinerary';

interface TeamFormProps {
  onCalculated?: (results: HubResult[]) => void;
}

export default function TeamForm({ onCalculated }: TeamFormProps) {
  const [members, setMembers] = useState<TeamMember[]>([
    { name: '', city: '', passport: '' },
  ]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const addMember = () => {
    setMembers([...members, { name: '', city: '', passport: '' }]);
  };

  const removeMember = (index: number) => {
    if (members.length === 1) return;
    setMembers(members.filter((_, i) => i !== index));
  };

  const updateMember = (
    index: number,
    field: keyof TeamMember,
    value: string
  ) => {
    const updated = [...members];
    updated[index] = { ...updated[index], [field]: value };
    setMembers(updated);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    // Client-side validation: trim & check empty
    const sanitized = members.map((m) => ({
      name: m.name.trim(),
      city: m.city.trim(),
      passport: m.passport.trim(),
    }));

    const hasEmpty = sanitized.some(
      (m) => !m.name || !m.city || !m.passport
    );

    if (hasEmpty) {
      alert('All fields (Name, City, Passport) are required.');
      setIsSubmitting(false);
      return;
    }

    const result = await saveItinerary(sanitized);

    if (result.ok) {
      alert('Team itinerary saved successfully!');
      setMembers([{ name: '', city: '', passport: '' }]);
      if (result.calculatedResults && onCalculated) {
        onCalculated(result.calculatedResults);
      }
    } else {
      alert(`Error: ${result.error || 'Failed to save'}`);
    }

    setIsSubmitting(false);
  };

  return (
    <div className="w-full max-w-3xl mx-auto">
      <form
        onSubmit={handleSubmit}
        className="bg-white border border-slate-100 rounded-xl shadow-sm p-6 sm:p-8 space-y-6"
      >
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-slate-900 tracking-tight">
            Team Members
          </h2>
          <button
            type="button"
            onClick={addMember}
            className="px-3 py-1.5 text-sm font-medium text-indigo-600 border border-slate-200 rounded-lg transition-all duration-200 hover:bg-slate-50 focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
          >
            + Add Member
          </button>
        </div>

        <div className="space-y-3">
          {members.map((member, index) => (
            <div
              key={index}
              className="grid grid-cols-1 md:grid-cols-[1fr_1fr_1fr_auto] gap-3 items-end"
            >
              <div>
                <label className="block text-slate-400 font-medium text-xs mb-1">
                  Name
                </label>
                <input
                  type="text"
                  value={member.name}
                  onChange={(e) => updateMember(index, 'name', e.target.value)}
                  placeholder="Alex Morgan"
                  className="w-full px-3 py-2 text-slate-900 border border-slate-200 rounded-lg transition-all duration-200 focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                  required
                />
              </div>
              <div>
                <label className="block text-slate-400 font-medium text-xs mb-1">
                  Current City
                </label>
                <input
                  type="text"
                  value={member.city}
                  onChange={(e) => updateMember(index, 'city', e.target.value)}
                  placeholder="Tokyo"
                  className="w-full px-3 py-2 text-slate-900 border border-slate-200 rounded-lg transition-all duration-200 focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                  required
                />
              </div>
              <div>
                <label className="block text-slate-400 font-medium text-xs mb-1">
                  Passport Country
                </label>
                <input
                  type="text"
                  value={member.passport}
                  onChange={(e) => updateMember(index, 'passport', e.target.value)}
                  placeholder="Japan"
                  className="w-full px-3 py-2 text-slate-900 border border-slate-200 rounded-lg transition-all duration-200 focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                  required
                />
              </div>
              <button
                type="button"
                onClick={() => removeMember(index)}
                disabled={members.length === 1}
                className="px-3 py-2 text-sm font-medium text-slate-400 border border-slate-200 rounded-lg transition-all duration-200 hover:bg-slate-50 hover:text-red-500 focus:ring-2 focus:ring-red-500/20 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                ✕
              </button>
            </div>
          ))}
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full md:w-auto px-6 py-2.5 font-medium text-white bg-indigo-600 rounded-lg transition-all duration-200 hover:bg-indigo-700 focus:ring-2 focus:ring-indigo-500/20 disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {isSubmitting ? 'Calculating...' : 'Calculate'}
        </button>
      </form>
    </div>
  );
}