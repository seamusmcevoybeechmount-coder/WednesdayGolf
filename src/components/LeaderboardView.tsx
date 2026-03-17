import React, { useState, useEffect } from 'react';
import { ChevronLeft } from 'lucide-react';
import { Competition } from '../types';
import { cn } from '../utils';

export const LeaderboardView = ({ 
  competitions, 
  setView, 
  setSelectedComp,
  selectedComp
}: { 
  competitions: Competition[], 
  setView: (v: any) => void, 
  setSelectedComp: (c: Competition) => void,
  selectedComp: Competition | null
}) => {
  const [data, setData] = useState<{ competition: Competition, leaderboard: any[] } | null>(null);

  useEffect(() => {
    if (selectedComp) {
      fetch(`/api/competitions/${selectedComp.id}/leaderboard`)
        .then(r => r.json())
        .then(setData);
    }
  }, [selectedComp]);

  return (
    <div className="p-6 space-y-8">
      <header className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button onClick={() => setView('competition')}><ChevronLeft className="w-6 h-6" /></button>
          <h2 className="text-2xl font-bold">Leaderboard</h2>
        </div>
        <div className="px-3 py-1 bg-indigo-50 rounded-full">
          <span className="text-[10px] font-black text-indigo-700 uppercase tracking-widest">Live Standings</span>
        </div>
      </header>

      {data ? (
        <div className="space-y-6">
          <div className="text-center">
            <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">{data.competition.name}</p>
            <p className="text-sm font-bold text-gray-600">{data.competition.course_name}</p>
          </div>

          <div className="grid gap-3">
            {data.leaderboard.map((entry, idx) => (
              <div key={entry.id} className="bg-white p-4 rounded-2xl border border-gray-100 shadow-sm flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className={cn(
                    "w-8 h-8 rounded-full flex items-center justify-center font-black text-xs",
                    idx === 0 ? "bg-amber-100 text-amber-700" : 
                    idx === 1 ? "bg-gray-100 text-gray-600" : 
                    idx === 2 ? "bg-amber-50 text-amber-800" : "text-gray-400"
                  )}>
                    {idx + 1}
                  </div>
                  <div>
                    <p className="font-bold text-gray-900">{entry.name}</p>
                    <p className="text-[10px] text-gray-400 uppercase font-bold tracking-widest">HCP {entry.handicap_index}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-xl font-black text-emerald-600">{entry.total_points}</p>
                  <p className="text-[10px] font-bold text-gray-400 uppercase tracking-tighter">Points</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="text-center py-20">
          <p className="text-gray-400 font-medium italic">Select a competition to view standings</p>
        </div>
      )}
    </div>
  );
};
