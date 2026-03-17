import React, { useState, useEffect } from 'react';
import { ChevronLeft, RefreshCcw } from 'lucide-react';
import { cn } from '../utils';

export const LiveLeaderboardView = ({ setView, isStandalone }: { setView: (v: any) => void, isStandalone?: boolean }) => {
  const [data, setData] = useState<{ date: string, leaderboard: any[] } | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchLeaderboard = () => {
    setLoading(true);
    fetch('/api/leaderboard/daily')
      .then(r => r.json())
      .then(d => {
        setData(d);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  };

  useEffect(() => {
    fetchLeaderboard();
    const interval = setInterval(fetchLeaderboard, 30000); // Auto refresh every 30 seconds
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="p-6 space-y-8">
      <header className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          {!isStandalone && <button onClick={() => setView('home')}><ChevronLeft className="w-6 h-6" /></button>}
          <h2 className="text-2xl font-bold">Today's Leader</h2>
        </div>
        <button 
          onClick={fetchLeaderboard}
          className={cn("p-2 bg-indigo-50 text-indigo-700 rounded-full transition-all", loading && "animate-spin")}
        >
          <RefreshCcw className="w-5 h-5" />
        </button>
      </header>

      {loading && !data ? (
        <div className="text-center py-20">
          <RefreshCcw className="w-8 h-8 text-indigo-600 animate-spin mx-auto mb-4" />
          <p className="text-gray-400 font-medium italic">Loading Live Standings...</p>
        </div>
      ) : data && data.leaderboard.length > 0 ? (
        <div className="space-y-6">
          <div className="grid gap-3">
            {data.leaderboard.map((entry, idx) => (
              <div key={`${entry.id}-${entry.competitionName}`} className="bg-white p-4 rounded-2xl border border-gray-100 shadow-sm flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className={cn(
                    "w-8 h-8 rounded-full flex items-center justify-center font-black text-xs",
                    entry.rank === 1 ? "bg-amber-100 text-amber-700" : 
                    entry.rank === 2 ? "bg-gray-100 text-gray-600" : 
                    entry.rank === 3 ? "bg-amber-50 text-amber-800" : "text-gray-400"
                  )}>
                    {entry.rank}
                  </div>
                  <div>
                    <p className="font-bold text-gray-900">{entry.name}</p>
                    <p className="text-[10px] text-gray-500 font-medium">
                      HI: <span className="font-bold">{entry.hcp}</span> | CH: <span className="font-bold">{entry.courseHcp}</span> | PH: <span className="font-bold">{entry.playingHcp}</span>
                    </p>
                    <p className="text-[10px] text-gray-400 uppercase font-bold tracking-widest mt-0.5">
                      Thru {entry.maxHolePlayed || 0}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-xl font-black text-emerald-600">{entry.stableford}</p>
                  <p className="text-[10px] font-bold text-gray-400 uppercase tracking-tighter">Points</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="text-center py-20">
          <p className="text-gray-400 font-medium italic">No scores recorded today yet.</p>
        </div>
      )}
    </div>
  );
};
