import React, { useState, useEffect, useMemo } from 'react';
import { ChevronLeft, Share2, Trophy, ChevronRight, RefreshCcw, AlertCircle } from 'lucide-react';
import { Competition, Course, User } from '../types';
import { cn } from '../utils';

export const OldRoundsView = ({ 
  competitions, 
  courses, 
  setView,
  users,
  showNotification
}: { 
  competitions: Competition[], 
  courses: Course[], 
  setView: (v: any) => void,
  users: User[],
  showNotification: (message: string, type?: 'success' | 'error' | 'info') => void
}) => {
  const [selectedCompId, setSelectedCompId] = useState<string | null>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('comp_id') || null;
  });
  const [scores, setScores] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedPlayerId, setSelectedPlayerId] = useState<string | null>(null);

  const sortedComps = useMemo(() => {
    return [...competitions].sort((a, b) => {
      const timeA = a.created_at ? new Date(a.created_at).getTime() : new Date(a.date).getTime();
      const timeB = b.created_at ? new Date(b.created_at).getTime() : new Date(b.date).getTime();
      return timeB - timeA;
    });
  }, [competitions]);

  useEffect(() => {
    const url = new URL(window.location.href);
    if (selectedCompId) {
      url.searchParams.set('view', 'old_rounds');
      url.searchParams.set('comp_id', selectedCompId);
    } else {
      url.searchParams.delete('comp_id');
      if (url.searchParams.get('view') === 'old_rounds') {
        // Keep view=old_rounds if we just went back to the list
      } else {
        url.searchParams.delete('view');
      }
    }
    window.history.replaceState({}, '', url);

    if (selectedCompId) {
      setLoading(true);
      setSelectedPlayerId(null);
      fetch(`/api/scores?competition_id=${selectedCompId}`)
        .then(r => r.json())
        .then(data => {
          if (Array.isArray(data)) {
            setScores(data);
          } else {
            console.error("Expected array of scores, got:", data);
            setScores([]);
          }
          setLoading(false);
        })
        .catch(() => {
          setScores([]);
          setLoading(false);
        });
    }
  }, [selectedCompId]);

  const selectedComp = competitions.find(c => c.id === selectedCompId);
  const course = courses.find(c => c.id === selectedComp?.course_id);

  const formatVPar = (v: number) => {
    if (v > 0) return `+${v}`;
    if (v < 0) return `${v}`;
    return 'E';
  };

  const playerStats = useMemo(() => {
    if (!course || !selectedComp) return [];
    
    const coursePar = course.holes.reduce((acc, h) => acc + h.par, 0);
    const slope = course.slope || 113;
    const rating = course.rating || coursePar;
    const allowance = selectedComp.allowance || 1.0;

    const stats = users.filter(u => scores.some(s => s.player_id === u.id)).map(user => {
      const userScores = scores.filter(s => s.player_id === user.id);
      const playingHcp = Math.round(((user.handicap_index * (slope / 113)) + (rating - coursePar)) * allowance);

      let totalStableford = 0;
      let totalShots = 0;
      let totalParPlayed = 0;
      
      const holeStats = course.holes.map(hole => {
        const score = userScores.find(s => s.hole_number === hole.hole);
        const shots = score?.shots || 0;
        let pts = 0;
        let vPar = 0;
        
        if (shots > 0) {
          const hReceived = Math.floor(playingHcp / 18) + (hole.index <= (playingHcp % 18) ? 1 : 0);
          const net = shots - hReceived;
          pts = Math.max(0, hole.par - net + 2);
          
          totalStableford += pts;
          totalShots += shots;
          totalParPlayed += hole.par;
          vPar = shots - hole.par;
        }
        
        return {
          hole: hole.hole,
          par: hole.par,
          index: hole.index,
          shots,
          pts,
          vPar,
          cumulativeStab: totalStableford,
          cumulativeShots: totalShots,
          cumulativeVPar: totalShots > 0 ? totalShots - totalParPlayed : 0
        };
      });

      const front9 = holeStats.slice(0, 9);
      const back9 = holeStats.slice(9, 18);

      const front9Shots = front9.reduce((acc, h) => acc + h.shots, 0);
      const front9Pts = front9.reduce((acc, h) => acc + h.pts, 0);
      const front9ParPlayed = front9.reduce((acc, h) => acc + (h.shots > 0 ? h.par : 0), 0);
      const front9VPar = front9Shots > 0 ? front9Shots - front9ParPlayed : 0;

      const back9Shots = back9.reduce((acc, h) => acc + h.shots, 0);
      const back9Pts = back9.reduce((acc, h) => acc + h.pts, 0);
      const back9ParPlayed = back9.reduce((acc, h) => acc + (h.shots > 0 ? h.par : 0), 0);
      const back9VPar = back9Shots > 0 ? back9Shots - back9ParPlayed : 0;

      const totalVPar = totalShots > 0 ? totalShots - totalParPlayed : 0;

      return {
        user,
        playingHcp,
        totalShots,
        totalStableford,
        totalVPar,
        holeStats,
        front9: { shots: front9Shots, pts: front9Pts, vPar: front9VPar },
        back9: { shots: back9Shots, pts: back9Pts, vPar: back9VPar }
      };
    });

    return stats.sort((a, b) => b.totalStableford - a.totalStableford);
  }, [users, scores, course, selectedComp]);

  useEffect(() => {
    if (playerStats.length > 0 && !selectedPlayerId) {
      setSelectedPlayerId(playerStats[0].user.id);
    }
  }, [playerStats, selectedPlayerId]);

  const selectedPlayerStats = playerStats.find(p => p.user.id === selectedPlayerId);

  const handleShare = async () => {
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({
          title: `Golf Round: ${selectedComp?.name}`,
          text: `Check out the results for ${selectedComp?.name} at ${course?.name}!`,
          url: url
        });
      } catch (e) {
        console.error("Error sharing:", e);
      }
    } else {
      navigator.clipboard.writeText(url);
      showNotification("Link copied to clipboard!", "success");
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 pb-20">
      <header className="p-4 bg-white border-b sticky top-0 z-20 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button onClick={() => selectedCompId ? setSelectedCompId(null) : setView('home')} className="p-2 hover:bg-gray-100 rounded-full transition-colors">
            <ChevronLeft className="w-6 h-6" />
          </button>
          <h2 className="text-xl font-black text-gray-900 uppercase tracking-tight">
            {selectedCompId ? 'Round Details' : 'Old Rounds'}
          </h2>
          {selectedCompId && (
            <button onClick={handleShare} className="p-2 bg-emerald-50 text-emerald-600 rounded-full hover:bg-emerald-100 transition-colors ml-2">
              <Share2 className="w-5 h-5" />
            </button>
          )}
        </div>
      </header>

      <main className="p-4 space-y-4">
        {!selectedCompId ? (
          <div className="space-y-3">
            {sortedComps.map(comp => (
              <button 
                key={comp.id}
                onClick={() => setSelectedCompId(comp.id)}
                className="w-full p-4 bg-white rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition-all text-left flex items-center justify-between group"
              >
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-emerald-50 rounded-xl flex items-center justify-center text-emerald-600 group-hover:bg-emerald-600 group-hover:text-white transition-colors">
                    <Trophy className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="font-bold text-gray-900">{comp.name}</p>
                    <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest">
                      {new Date(comp.date).toLocaleDateString()} • {comp.time}
                    </p>
                  </div>
                </div>
                <ChevronRight className="w-5 h-5 text-gray-300 group-hover:text-emerald-600 transition-colors" />
              </button>
            ))}
            {sortedComps.length === 0 && (
              <div className="text-center py-20 space-y-4">
                <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto text-gray-300">
                  <RefreshCcw className="w-10 h-10" />
                </div>
                <p className="text-gray-400 font-medium">No rounds found</p>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-6">
            <div className="bg-emerald-900 text-white p-6 rounded-[32px] shadow-xl relative overflow-hidden">
              <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16 blur-2xl" />
              <div className="relative z-10 space-y-1">
                <p className="text-[10px] font-bold text-emerald-300 uppercase tracking-[0.2em]">{course?.name}</p>
                <h3 className="text-2xl font-black">{selectedComp?.name}</h3>
                {selectedComp && (
                  <p className="text-xs font-medium text-emerald-200/60">{new Date(selectedComp.date).toLocaleDateString()} • {selectedComp.time}</p>
                )}
              </div>
            </div>

            {loading ? (
              <div className="flex flex-col items-center justify-center py-20 gap-4">
                <RefreshCcw className="w-8 h-8 text-emerald-600 animate-spin" />
                <p className="text-sm font-bold text-gray-400 uppercase tracking-widest">Loading Scores...</p>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Player Leaderboard / Selector */}
                {playerStats.length > 0 ? (
                  <>
                    <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden">
                      <div className="p-4 border-b bg-gray-50">
                        <h4 className="text-xs font-bold text-gray-500 uppercase tracking-widest">Leaderboard</h4>
                      </div>
                      <div className="divide-y divide-gray-100">
                        {playerStats.map((stat, idx) => (
                          <button
                            key={stat.user.id}
                            onClick={() => setSelectedPlayerId(stat.user.id)}
                            className={cn(
                              "w-full text-left p-4 flex items-center justify-between transition-colors",
                              selectedPlayerId === stat.user.id ? "bg-emerald-50" : "hover:bg-gray-50"
                            )}
                          >
                            <div className="flex items-center gap-4">
                              <div className={cn(
                                "w-8 h-8 rounded-full flex items-center justify-center font-black text-sm",
                                idx === 0 ? "bg-amber-100 text-amber-700" : 
                                idx === 1 ? "bg-slate-200 text-slate-700" :
                                idx === 2 ? "bg-orange-100 text-orange-800" : "bg-gray-100 text-gray-500"
                              )}>
                                {idx + 1}
                              </div>
                              <div>
                                <p className={cn("font-bold", selectedPlayerId === stat.user.id ? "text-emerald-900" : "text-gray-900")}>
                                  {stat.user.name}
                                </p>
                                <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest">
                                  HCP {stat.playingHcp}
                                </p>
                              </div>
                            </div>
                            <div className="text-right">
                              <p className={cn("text-lg font-black", selectedPlayerId === stat.user.id ? "text-emerald-700" : "text-gray-900")}>
                                {stat.totalStableford} pts
                              </p>
                              <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest">
                                {stat.totalShots} shots
                              </p>
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Selected Player Detailed Scorecard */}
                    {selectedPlayerStats && (
                      <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden">
                        <div className="p-4 bg-emerald-900 text-white flex items-center justify-between">
                          <div>
                            <h4 className="font-bold text-lg">{selectedPlayerStats.user.name}'s Card</h4>
                            <p className="text-[10px] text-emerald-300 font-bold uppercase tracking-widest">
                              Playing HCP {selectedPlayerStats.playingHcp}
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="text-xl font-black text-emerald-100">{selectedPlayerStats.totalStableford} pts</p>
                            <p className="text-[10px] text-emerald-300 font-bold uppercase tracking-widest">{selectedPlayerStats.totalShots} shots</p>
                          </div>
                        </div>
                        <div className="overflow-x-auto">
                          <table className="w-full text-center border-collapse min-w-[600px]">
                            <thead>
                              <tr className="bg-gray-50 text-[10px] font-bold text-gray-500 uppercase tracking-widest">
                                <th className="p-3 text-left border-b">Hole</th>
                                <th className="p-3 border-b">Par</th>
                                <th className="p-3 border-b">Index</th>
                                <th className="p-3 border-b">Shots</th>
                                <th className="p-3 border-b">Pts</th>
                                <th className="p-3 border-b">v Par</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                              {selectedPlayerStats.holeStats.slice(0, 9).map(h => (
                                <tr key={h.hole} className="text-sm">
                                  <td className="p-3 font-black text-gray-900 text-left">{h.hole}</td>
                                  <td className="p-3 font-medium text-gray-500">{h.par}</td>
                                  <td className="p-3 font-medium text-amber-600/70">{h.index}</td>
                                  <td className="p-3 font-bold text-gray-900">{h.shots > 0 ? `${h.shots} / ${h.cumulativeShots}` : '-'}</td>
                                  <td className="p-3 font-bold text-emerald-600">{h.shots > 0 ? `${h.pts} / ${h.cumulativeStab}` : '-'}</td>
                                  <td className="p-3 font-bold text-blue-600">{h.shots > 0 ? `${formatVPar(h.vPar)} / ${formatVPar(h.cumulativeVPar)}` : '-'}</td>
                                </tr>
                              ))}
                              <tr className="bg-gray-50 text-sm font-black">
                                <td className="p-3 text-left" colSpan={3}>OUT (Front 9)</td>
                                <td className="p-3">{selectedPlayerStats.front9.shots}</td>
                                <td className="p-3 text-emerald-600">{selectedPlayerStats.front9.pts}</td>
                                <td className="p-3 text-blue-600">{formatVPar(selectedPlayerStats.front9.vPar)}</td>
                              </tr>
                              {selectedPlayerStats.holeStats.slice(9, 18).map(h => (
                                <tr key={h.hole} className="text-sm">
                                  <td className="p-3 font-black text-gray-900 text-left">{h.hole}</td>
                                  <td className="p-3 font-medium text-gray-500">{h.par}</td>
                                  <td className="p-3 font-medium text-amber-600/70">{h.index}</td>
                                  <td className="p-3 font-bold text-gray-900">{h.shots > 0 ? `${h.shots} / ${h.cumulativeShots}` : '-'}</td>
                                  <td className="p-3 font-bold text-emerald-600">{h.shots > 0 ? `${h.pts} / ${h.cumulativeStab}` : '-'}</td>
                                  <td className="p-3 font-bold text-blue-600">{h.shots > 0 ? `${formatVPar(h.vPar)} / ${formatVPar(h.cumulativeVPar)}` : '-'}</td>
                                </tr>
                              ))}
                              {selectedPlayerStats.holeStats.length > 9 && (
                                <tr className="bg-gray-50 text-sm font-black">
                                  <td className="p-3 text-left" colSpan={3}>IN (Back 9)</td>
                                  <td className="p-3">{selectedPlayerStats.back9.shots}</td>
                                  <td className="p-3 text-emerald-600">{selectedPlayerStats.back9.pts}</td>
                                  <td className="p-3 text-blue-600">{formatVPar(selectedPlayerStats.back9.vPar)}</td>
                                </tr>
                              )}
                              <tr className="bg-gray-100 text-sm font-black">
                                <td className="p-3 text-left" colSpan={3}>TOTAL</td>
                                <td className="p-3">{selectedPlayerStats.totalShots}</td>
                                <td className="p-3 text-emerald-600">{selectedPlayerStats.totalStableford}</td>
                                <td className="p-3 text-blue-600">{formatVPar(selectedPlayerStats.totalVPar)}</td>
                              </tr>
                            </tbody>
                          </table>
                        </div>
                      </div>
                    )}
                  </>
                ) : (
                  <div className="text-center py-20 bg-white rounded-3xl border border-gray-100 shadow-sm">
                    <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-4">
                      <AlertCircle className="w-8 h-8 text-gray-300" />
                    </div>
                    <p className="text-gray-500 font-medium">No scores recorded for this round yet.</p>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
};
