import React, { useState, useEffect, useMemo } from 'react';
import { ChevronLeft, ChevronRight, Wifi, WifiOff, CheckCircle2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { User, Competition, Course } from '../types';
import { cn, PENDING_SCORES_KEY } from '../utils';

export const ScoringView = ({ 
  currentUser, 
  selectedComp, 
  courses, 
  isOnline, 
  syncing, 
  setView, 
  saveScore,
  showNotification,
  showConfirm
}: { 
  currentUser: User | null; 
  selectedComp: Competition | null; 
  courses: Course[]; 
  isOnline: boolean; 
  syncing: boolean; 
  setView: (v: any) => void; 
  saveScore: (s: any) => void; 
  showNotification: (message: string, type?: 'success' | 'error' | 'info') => void;
  showConfirm: (title: string, message: string, onConfirm: () => void) => void;
}) => {
  const [holeIdx, setHoleIdx] = useState(0);
  const [allScores, setAllScores] = useState<any[]>([]);
  const [compPlayers, setCompPlayers] = useState<User[]>([]);
  const [activePlayerId, setActivePlayerId] = useState<string | null>(currentUser?.id || null);
  const [showSummary, setShowSummary] = useState(false);
  
  const course = courses.find(c => c.id === selectedComp?.course_id);
  const hole = course?.holes[holeIdx];
  const activePlayer = compPlayers.find(p => p.id === activePlayerId);

  useEffect(() => {
    if (selectedComp) {
      fetch(`/api/competitions/${selectedComp.id}/players`)
        .then(r => r.json())
        .then(data => {
          setCompPlayers(data);
          if (!data.find((p: User) => p.id === currentUser?.id) && currentUser?.role !== 'guest' && data.length > 0) {
            setActivePlayerId(data[0].id);
          }
        });
    }
  }, [selectedComp, currentUser]);

  useEffect(() => {
    if (currentUser?.role !== 'guest' && compPlayers.length > 0) {
      setActivePlayerId(compPlayers[0].id);
    }
  }, [holeIdx, compPlayers, currentUser?.role]);

  useEffect(() => {
    if (selectedComp) {
      fetch(`/api/scores?competition_id=${selectedComp.id}`)
        .then(r => r.json())
        .then(scoreData => {
          let fetchedScores = Array.isArray(scoreData) ? scoreData : [];
          
          // Merge pending scores
          const pending = JSON.parse(localStorage.getItem(PENDING_SCORES_KEY) || '[]');
          const pendingForComp = pending.filter((s: any) => s.competition_id === selectedComp.id);
          
          const merged = [...fetchedScores];
          pendingForComp.forEach((ps: any) => {
            const idx = merged.findIndex(s => s.player_id === ps.player_id && s.hole_number === ps.hole_number);
            if (idx > -1) merged[idx] = ps;
            else merged.push(ps);
          });
          
          setAllScores(merged);
        })
        .catch(e => console.error("Failed to fetch scores", e));
    }
  }, [selectedComp]);

  const scores = useMemo(() => {
    const map: Record<number, number> = {};
    allScores.filter(s => s.player_id === activePlayerId).forEach(s => {
      map[s.hole_number] = s.shots;
    });
    return map;
  }, [allScores, activePlayerId]);

  if (!selectedComp || !course || !hole) return null;

  const handleScore = (val: number) => {
    if (!activePlayerId) {
      showNotification("Please select a player first", "error");
      return;
    }
    
    const newScoreObj = {
      competition_id: selectedComp.id,
      player_id: activePlayerId,
      hole_number: hole.hole,
      shots: val
    };

    setAllScores(prev => {
      const next = [...prev];
      const idx = next.findIndex(s => s.player_id === activePlayerId && s.hole_number === hole.hole);
      if (idx > -1) next[idx] = newScoreObj;
      else next.push(newScoreObj);
      return next;
    });

    saveScore(newScoreObj);
    
    // Switch to next player on same hole if available
    const currentPlayerIdx = compPlayers.findIndex(p => p.id === activePlayerId);
    if (currentPlayerIdx !== -1 && currentPlayerIdx < compPlayers.length - 1) {
      setActivePlayerId(compPlayers[currentPlayerIdx + 1].id);
    }
  };

  // WHS Calculations for Active Player
  const coursePar = course.holes.reduce((acc: number, h: any) => acc + h.par, 0);
  const totalStrokes = Object.values(scores).reduce((acc: number, s: number) => acc + s, 0);
  const toPar = Number(totalStrokes) - Number(coursePar);
  const toParDisplay = toPar > 0 ? `+${toPar}` : toPar.toString();
  const slope = course.slope || 113;
  const rating = course.rating || coursePar;
  const allowance = selectedComp.allowance || 1.0;

  const playingHcp = activePlayer 
    ? Math.round(((activePlayer.handicap_index * (slope / 113)) + (rating - coursePar)) * allowance)
    : 0;
  const strokesReceived = Math.floor(playingHcp / 18) + (hole.index <= (playingHcp % 18) ? 1 : 0);

  const currentShots = scores[hole.hole] || 0;
  
  const calculateStableford = (shots: number, par: number, received: number) => {
    if (shots === 0) return 0;
    const net = shots - received;
    return Math.max(0, par - net + 2);
  };

  const calculateVPar = (shots: number, par: number, received: number) => {
    if (shots === 0) return '0';
    const net = shots - received;
    if (net < par) return '+';
    if (net === par) return '0';
    return '-';
  };

  const stablefordPoints = calculateStableford(currentShots, hole.par, strokesReceived);
  const vParResult = calculateVPar(currentShots, hole.par, strokesReceived);
  const netScore = currentShots > 0 ? currentShots - strokesReceived : 0;
  const strokeplayPoints = currentShots > 0 ? netScore - hole.par : 0;
  const strokeplayDisplay = strokeplayPoints === 0 ? 'E' : strokeplayPoints > 0 ? `+${strokeplayPoints}` : strokeplayPoints.toString();

  const totalStableford = Object.entries(scores).reduce((acc, [hNum, s]) => {
    const h = course.holes.find(hole => hole.hole === parseInt(hNum));
    if (!h) return acc;
    const shots = s as number;
    const hReceived = Math.floor(playingHcp / 18) + (h.index <= (playingHcp % 18) ? 1 : 0);
    return acc + calculateStableford(shots, h.par, hReceived);
  }, 0);

  const totalVPar = Object.entries(scores).reduce((acc, [hNum, s]) => {
    const h = course.holes.find(hole => hole.hole === parseInt(hNum));
    if (!h) return acc;
    const shots = s as number;
    const hReceived = Math.floor(playingHcp / 18) + (h.index <= (playingHcp % 18) ? 1 : 0);
    const res = calculateVPar(shots, h.par, hReceived);
    if (res === '+') return acc + 1;
    if (res === '-') return acc - 1;
    return acc;
  }, 0);

  const vParDisplay = totalVPar > 0 ? `+${totalVPar}` : totalVPar.toString();

  return (
    <div className="h-screen flex flex-col bg-gray-50">
      <header className="p-3 bg-white border-b flex items-center justify-between">
        <div className="flex items-center gap-2">
          <button onClick={() => setView('competition')}><ChevronLeft className="w-6 h-6" /></button>
          <div className="flex items-center gap-1">
            {isOnline ? (
              <Wifi className="w-3.5 h-3.5 text-emerald-500" />
            ) : (
              <WifiOff className="w-3.5 h-3.5 text-amber-500" />
            )}
            {syncing && <CheckCircle2 className="w-3.5 h-3.5 text-blue-500 animate-pulse" />}
          </div>
        </div>
        <div className="text-center">
          <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">{selectedComp.name}</p>
          <p className="font-bold">Hole {hole.hole}</p>
        </div>
        <button 
          onClick={() => {
            if (Object.keys(scores).length < course.holes.length) {
              showConfirm(
                "Incomplete Round",
                "You haven't entered scores for all holes. Finish anyway?",
                () => setShowSummary(true)
              );
            } else {
              setShowSummary(true);
            }
          }} 
          className="text-xs font-bold text-emerald-600 uppercase"
        >
          Finish
        </button>
      </header>

      {/* Player Selector for Admins */}
      {currentUser?.role !== 'guest' && compPlayers.length > 0 && (
        <div className="bg-white border-b px-4 py-3 flex flex-col gap-2 max-h-48 overflow-y-auto">
          {compPlayers.map(p => {
            const pScores = allScores.filter(s => s.player_id === p.id);
            const pHoleScore = pScores.find(s => s.hole_number === hole.hole)?.shots || 0;
            
            const pSlope = course.slope || 113;
            const pRating = course.rating || coursePar;
            const pAllowance = selectedComp.allowance || 1.0;
            const pPlayingHcp = Math.round(((p.handicap_index * (pSlope / 113)) + (pRating - coursePar)) * pAllowance);
            
            const pTotalStableford = pScores.reduce((acc, s) => {
              const h = course.holes.find(h => h.hole === s.hole_number);
              if (!h) return acc;
              const hReceived = Math.floor(pPlayingHcp / 18) + (h.index <= (pPlayingHcp % 18) ? 1 : 0);
              const net = s.shots - hReceived;
              return acc + Math.max(0, h.par - net + 2);
            }, 0);

            let pHolePts = 0;
            if (pHoleScore > 0) {
              const hReceived = Math.floor(pPlayingHcp / 18) + (hole.index <= (pPlayingHcp % 18) ? 1 : 0);
              const net = pHoleScore - hReceived;
              pHolePts = Math.max(0, hole.par - net + 2);
            }

            return (
              <button 
                key={p.id}
                onClick={() => setActivePlayerId(p.id)}
                className={cn(
                  "w-full text-left p-3 rounded-xl border flex items-center justify-between transition-all",
                  activePlayerId === p.id 
                    ? "bg-emerald-50 border-emerald-200 shadow-sm" 
                    : "bg-white border-gray-100 hover:border-gray-200"
                )}
              >
                <div>
                  <p className={cn("font-bold text-sm", activePlayerId === p.id ? "text-emerald-900" : "text-gray-700")}>
                    {p.name}
                  </p>
                  <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mt-0.5">
                    Total: {pTotalStableford} pts
                  </p>
                </div>
                <div className="text-right">
                  <p className={cn("text-lg font-black leading-none", activePlayerId === p.id ? "text-emerald-700" : "text-gray-900")}>
                    {pHoleScore > 0 ? pHoleScore : '-'}
                  </p>
                  <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mt-1">
                    {pHoleScore > 0 ? `${pHolePts} pts` : 'No Score'}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      )}

      <main className="flex-1 p-4 space-y-3 overflow-y-auto">
        <div className="flex justify-between items-end">
          <div className="space-y-0.5">
            <p className="text-2xl font-black text-emerald-900">Par {hole.par}</p>
            <p className="text-[10px] font-bold text-gray-500 uppercase">Index {hole.index} • {hole.dist}m</p>
          </div>
          <div className="text-right">
            <p className="text-[10px] font-bold text-emerald-600 uppercase">
              {activePlayer?.name.split(' ')[0]}'s Rec.
            </p>
            <p className="text-xl font-bold text-emerald-900">+{strokesReceived}</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="bg-white p-3 rounded-xl shadow-sm border border-gray-100 text-center">
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest leading-none mb-1">Shots</p>
            <p className="text-4xl font-black text-gray-900 leading-none">{currentShots}</p>
          </div>
          <div className="grid grid-cols-3 gap-1">
            <div className="bg-emerald-50 p-1.5 rounded-xl border border-emerald-100 text-center flex flex-col justify-center">
              <p className="text-[7px] font-bold text-emerald-600 uppercase tracking-widest leading-none mb-1">Stab</p>
              <p className="text-base font-black text-emerald-700 leading-none">{stablefordPoints}</p>
            </div>
            <div className="bg-blue-50 p-1.5 rounded-xl border border-blue-100 text-center flex flex-col justify-center">
              <p className="text-[7px] font-bold text-blue-600 uppercase tracking-widest leading-none mb-1">V-Par</p>
              <p className="text-base font-black text-blue-700 leading-none">{vParResult}</p>
            </div>
            <div className="bg-amber-50 p-1.5 rounded-xl border border-amber-100 text-center flex flex-col justify-center">
              <p className="text-[7px] font-bold text-amber-600 uppercase tracking-widest leading-none mb-1">Net</p>
              <p className="text-base font-black text-amber-700 leading-none">{strokeplayDisplay}</p>
            </div>
          </div>
        </div>

        {/* Thumb-friendly Keypad - Half Size */}
        <div className="grid grid-cols-3 gap-1.5">
          {[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => (
            <button 
              key={n} 
              onClick={() => handleScore(n)}
              className="h-12 bg-white rounded-lg border border-gray-200 text-base font-bold text-gray-700 shadow-sm active:bg-emerald-600 active:text-white transition-colors"
            >
              {n}
            </button>
          ))}
          <button 
            onClick={() => {
              const idx = compPlayers.findIndex(p => p.id === activePlayerId);
              if (idx > 0) setActivePlayerId(compPlayers[idx - 1].id);
            }} 
            className="h-12 bg-gray-100 rounded-lg flex items-center justify-center text-gray-500 hover:bg-gray-200 transition-colors"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button onClick={() => handleScore(0)} className="h-12 bg-white rounded-lg border border-gray-200 text-base font-bold text-gray-700 shadow-sm active:bg-emerald-600 active:text-white transition-colors">0</button>
          <button 
            onClick={() => {
              const idx = compPlayers.findIndex(p => p.id === activePlayerId);
              if (idx < compPlayers.length - 1) setActivePlayerId(compPlayers[idx + 1].id);
            }} 
            className="h-12 bg-gray-100 rounded-lg flex items-center justify-center text-gray-500 hover:bg-gray-200 transition-colors"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button 
            onClick={() => setHoleIdx(Math.max(0, holeIdx - 1))}
            disabled={holeIdx === 0}
            className="flex items-center justify-center gap-2 p-3 bg-white border border-gray-100 rounded-xl text-xs font-bold text-gray-600 disabled:opacity-50"
          >
            <ChevronLeft className="w-4 h-4" /> Previous Hole
          </button>
          <button 
            onClick={() => setHoleIdx(Math.min(course.holes.length - 1, holeIdx + 1))}
            disabled={holeIdx === course.holes.length - 1}
            className="flex items-center justify-center gap-2 p-3 bg-white border border-gray-100 rounded-xl text-xs font-bold text-emerald-600 disabled:opacity-50"
          >
            Next Hole <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </main>

      <footer className="p-2 bg-white border-t grid grid-cols-4 gap-1">
        <div className="text-center">
          <p className="text-[10px] font-bold text-gray-400 uppercase">100%</p>
          <p className="font-bold text-sm">{playingHcp}</p>
        </div>
        <div className="text-center">
          <p className="text-[10px] font-bold text-gray-400 uppercase">Total</p>
          <p className="font-bold text-sm">{totalStrokes}</p>
        </div>
        <div className="text-center">
          <p className="text-[10px] font-bold text-gray-400 uppercase">Hole</p>
          <p className="font-bold text-sm">{holeIdx + 1}/18</p>
        </div>
        <div className="text-center">
          <p className="text-[10px] font-bold text-gray-400 uppercase">Par</p>
          <p className="font-bold text-sm">{coursePar}</p>
        </div>
      </footer>

      {/* Summary Overlay */}
      <AnimatePresence>
        {showSummary && (
          <motion.div 
            initial={{ opacity: 0, y: 100 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 100 }}
            className="fixed inset-0 bg-white z-50 flex flex-col"
          >
            <header className="p-4 border-b flex items-center justify-between bg-gray-50">
              <button onClick={() => setShowSummary(false)} className="p-2 bg-white rounded-full shadow-sm border border-gray-100">
                <ChevronLeft className="w-5 h-5 text-gray-400" />
              </button>
              <h4 className="font-bold text-gray-900">Round Summary</h4>
              <div className="w-9" />
            </header>
            
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              <div className="bg-emerald-900 text-white p-4 rounded-2xl shadow-xl shadow-emerald-100">
                <p className="text-[10px] font-bold uppercase opacity-60 tracking-widest mb-0.5">{activePlayer?.name}</p>
                <div className="flex justify-between items-end">
                  <div>
                    <p className="text-3xl font-black">{totalStrokes}</p>
                    <p className="text-[8px] font-bold uppercase opacity-60">Total Strokes</p>
                  </div>
                  <div className="flex gap-4 text-right">
                    <div>
                      <p className="text-lg font-bold">{totalStableford}</p>
                      <p className="text-[8px] font-bold uppercase opacity-60">Stableford</p>
                    </div>
                    <div>
                      <p className="text-lg font-bold">{vParDisplay}</p>
                      <p className="text-[8px] font-bold uppercase opacity-60">V-Par</p>
                    </div>
                    <div>
                      <p className="text-lg font-bold">{toParDisplay}</p>
                      <p className="text-[8px] font-bold uppercase opacity-60">To Par</p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-6 gap-1.5">
                {course.holes.map((h, i) => (
                  <button 
                    key={h.hole}
                    onClick={() => { setHoleIdx(i); setShowSummary(false); }}
                    className={cn(
                      "aspect-square rounded-xl flex flex-col items-center justify-center border transition-all",
                      scores[h.hole] ? "bg-white border-gray-100 shadow-sm" : "bg-gray-50 border-dashed border-gray-200"
                    )}
                  >
                    <span className="text-[8px] font-bold text-gray-400 uppercase">H{h.hole}</span>
                    <span className={cn("font-bold", scores[h.hole] === h.par ? "text-gray-400" : scores[h.hole] < h.par ? "text-emerald-600" : "text-red-600")}>
                      {scores[h.hole] || '-'}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className="p-4 bg-white border-t space-y-2">
              <button 
                onClick={() => { 
                  showConfirm(
                    "Finish Round",
                    "Are you sure you want to submit your final scores?",
                    () => {
                      setView('leaderboard');
                      showNotification("Round completed and submitted!", "success");
                    }
                  );
                }}
                className="w-full bg-emerald-600 text-white p-3 rounded-xl font-bold shadow-lg shadow-emerald-100 active:scale-95 transition-all"
              >
                Confirm & Finish Round
              </button>
              <button 
                onClick={() => setShowSummary(false)}
                className="w-full bg-gray-100 text-gray-600 p-3 rounded-xl font-bold active:scale-95 transition-all"
              >
                Keep Scoring
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
