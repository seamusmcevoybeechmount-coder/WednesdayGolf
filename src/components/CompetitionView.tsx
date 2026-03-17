import React, { useState, useMemo } from 'react';
import { ChevronLeft, AlertCircle, RefreshCcw, Users, Trash2, X, Plus } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { User, Competition, Course } from '../types';
import { cn } from '../utils';

export const CompetitionView = ({ 
  competitions, 
  courses, 
  fetchData, 
  setView, 
  setSelectedComp, 
  currentUser,
  users,
  showConfirm,
  showNotification
}: { 
  competitions: Competition[], 
  courses: Course[], 
  fetchData: () => Promise<void>, 
  setView: (v: any) => void, 
  setSelectedComp: (c: Competition) => void,
  currentUser: User | null,
  users: User[],
  showConfirm: (title: string, message: string, onConfirm: () => void) => void,
  showNotification: (message: string, type?: 'success' | 'error' | 'info') => void
}) => {
  const [name, setName] = useState('');
  const [courseId, setCourseId] = useState('');
  const [format, setFormat] = useState<'stableford' | 'stroke' | 'vpar'>('stableford');
  const [allowance, setAllowance] = useState('1.0');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [time, setTime] = useState(new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }));
  const [isCreating, setIsCreating] = useState(false);
  const [managingPlayersComp, setManagingPlayersComp] = useState<Competition | null>(null);
  const [compPlayers, setCompPlayers] = useState<User[]>([]);

  const sortedCompetitions = useMemo(() => {
    return [...competitions].sort((a, b) => {
      const timeA = a.created_at ? new Date(a.created_at).getTime() : new Date(a.date).getTime();
      const timeB = b.created_at ? new Date(b.created_at).getTime() : new Date(b.date).getTime();
      return timeB - timeA;
    });
  }, [competitions]);

  const fetchCompPlayers = async (compId: string) => {
    const res = await fetch(`/api/competitions/${compId}/players`);
    const data = await res.json();
    setCompPlayers(data);
  };

  const addPlayerToComp = async (playerId: string, courseId?: string) => {
    if (!managingPlayersComp) return;
    await fetch(`/api/competitions/${managingPlayersComp.id}/players`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ 
        player_id: playerId,
        course_id: courseId || managingPlayersComp.course_id 
      })
    });
    fetchCompPlayers(managingPlayersComp.id);
  };

  const removePlayerFromComp = async (playerId: string) => {
    if (!managingPlayersComp) return;
    await fetch(`/api/competitions/${managingPlayersComp.id}/players/${playerId}`, { method: 'DELETE' });
    fetchCompPlayers(managingPlayersComp.id);
  };

  const createComp = async () => {
    if (!name || !courseId) {
      showNotification("Please enter a name and select a course", "error");
      return;
    }
    setIsCreating(true);
    console.log("Creating competition:", { name, courseId, date, time, format, allowance });
    try {
      const res = await fetch('/api/competitions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          name, 
          second_name: `${date}+${time}`,
          course_id: courseId, 
          date, 
          time,
          format,
          allowance: parseFloat(allowance)
        })
      });
      
      console.log("Create competition response status:", res.status);
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Failed to create competition");
      }

      console.log("Fetching data after creation...");
      await fetchData();
      setName('');
      setCourseId('');
      setAllowance('1.0');
      showNotification("Competition created successfully!", "success");
    } catch (err: any) {
      console.error("Create competition error:", err);
      showNotification("Error: " + err.message, "error");
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <div className="p-6 space-y-8">
      <header className="flex items-center gap-4">
        <button onClick={() => setView('home')}><ChevronLeft className="w-6 h-6" /></button>
        <h2 className="text-2xl font-bold">Competitions</h2>
      </header>

      {currentUser?.role !== 'guest' && (
        <section className="space-y-4">
          <h3 className="font-bold text-gray-500 uppercase text-xs tracking-widest">New Competition</h3>
          <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-sm space-y-3">
            <input placeholder="Comp Name" className="w-full p-3 bg-gray-50 rounded-xl border-none font-bold text-gray-700" value={name} onChange={e => setName(e.target.value)} />
            <div className="flex gap-2">
              <div className="flex-1 space-y-1">
                <label className="text-[10px] font-bold text-gray-400 uppercase ml-1">Date (Fixed)</label>
                <div className="w-full p-3 bg-gray-100 rounded-xl font-bold text-gray-500 border border-gray-200">
                  {new Date(date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
                </div>
              </div>
              <div className="flex-1 space-y-1">
                <label className="text-[10px] font-bold text-gray-400 uppercase ml-1">Time (Fixed)</label>
                <div className="w-full p-3 bg-gray-100 rounded-xl font-bold text-gray-500 border border-gray-200">
                  {time}
                </div>
              </div>
            </div>
            <select className="w-full p-3 bg-gray-50 rounded-xl border-none font-bold text-gray-600" value={courseId} onChange={e => setCourseId(e.target.value)}>
              <option value="">Select Course</option>
              {courses.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            {courses.length === 0 && (
              <p className="text-[10px] text-amber-600 font-bold bg-amber-50 p-2 rounded-lg flex items-center gap-2">
                <AlertCircle className="w-3 h-3" />
                No courses found. Please upload a course first.
              </p>
            )}
            <select className="w-full p-3 bg-gray-50 rounded-xl border-none font-bold text-gray-600" value={format} onChange={e => setFormat(e.target.value as any)}>
              <option value="stableford">Stableford</option>
              <option value="stroke">Stroke Play</option>
              <option value="vpar">V-Par</option>
            </select>
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-gray-400 uppercase ml-1">Handicap Allowance</label>
              <select className="w-full p-3 bg-gray-50 rounded-xl border-none font-bold text-gray-600" value={allowance} onChange={e => setAllowance(e.target.value)}>
                <option value="1.0">100% (Individual Stroke)</option>
                <option value="0.95">95% (Individual Stableford)</option>
                <option value="0.85">85% (Four-Ball)</option>
                <option value="0.5">50% (Foursomes)</option>
              </select>
            </div>
            <button 
              onClick={createComp} 
              disabled={isCreating}
              className={cn(
                "w-full p-4 rounded-xl font-bold shadow-lg transition-all flex items-center justify-center gap-2",
                isCreating 
                  ? "bg-emerald-400 text-white/50 cursor-not-allowed" 
                  : "bg-emerald-600 text-white shadow-emerald-100 active:scale-95"
              )}
            >
              {isCreating ? (
                <>
                  <RefreshCcw className="w-5 h-5 animate-spin" />
                  Creating...
                </>
              ) : (
                "Create Competition"
              )}
            </button>
          </div>
        </section>
      )}

      <section className="space-y-4">
        <h3 className="font-bold text-gray-500 uppercase text-xs tracking-widest">Active Rounds</h3>
        <div className="grid gap-3">
          {sortedCompetitions.map(c => (
            <div key={c.id} className="p-4 bg-white rounded-2xl border border-gray-100 shadow-sm space-y-3">
                <div className="flex items-start gap-2">
                  <div className="flex-1">
                    <p className="font-bold text-lg text-gray-900">{c.name}</p>
                    {c.second_name && <p className="text-xs text-gray-400 font-medium italic">{c.second_name}</p>}
                    <p className="text-[10px] text-emerald-600 font-black uppercase tracking-widest mb-1">
                      {c.date} {c.time && `@ ${c.time}`}
                    </p>
                    <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider mb-1">
                      {new Date(c.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
                    </p>
                    <p className="text-xs text-gray-500 uppercase font-bold">{c.course_name} • {c.format} • {Math.round((c.allowance || 1) * 100)}%</p>
                  </div>
                  <div className="flex flex-col items-end gap-2">
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-1 bg-emerald-100 text-emerald-700 text-[10px] font-bold rounded-full uppercase">Live</span>
                      {currentUser?.role === 'admin' && (
                        <button 
                          onClick={() => {
                            setManagingPlayersComp(c);
                            fetchCompPlayers(c.id);
                          }}
                          className="flex items-center gap-1 px-3 py-1.5 bg-emerald-50 text-emerald-700 rounded-lg text-xs font-bold border border-emerald-100 hover:bg-emerald-100 transition-colors"
                        >
                          <Users className="w-4 h-4" />
                          Players
                        </button>
                      )}
                      {currentUser?.role === 'admin' && (
                        <button 
                          onClick={async (e) => { 
                            e.stopPropagation();
                            showConfirm(
                              "Delete Competition",
                              "Delete competition? This will also delete all scores for this round.",
                              async () => {
                                try {
                                  const res = await fetch(`/api/competitions/${c.id}`, { method: 'DELETE' });
                                  if (!res.ok) throw new Error("Failed to delete competition");
                                  await fetchData();
                                  showNotification("Competition deleted", "success");
                                } catch (err: any) {
                                  showNotification(err.message, "error");
                                }
                              }
                            );
                          }}
                          className="p-2 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-full transition-colors"
                          title="Delete Competition"
                        >
                          <Trash2 className="w-5 h-5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              <div className="flex gap-2">
                {currentUser?.role !== 'guest' && (
                  <button 
                    onClick={() => { 
                      setSelectedComp(c); 
                      setView('scoring'); 
                    }}
                    className="flex-1 bg-emerald-600 text-white py-2 rounded-xl font-bold text-sm"
                  >
                    Enter Scores
                  </button>
                )}
                {currentUser?.role !== 'guest' && (
                  <button 
                    onClick={() => { 
                      setManagingPlayersComp(c);
                      fetchCompPlayers(c.id);
                    }}
                    className="flex-1 bg-amber-50 text-amber-600 py-2 rounded-xl font-bold text-sm border border-amber-100"
                  >
                    Players
                  </button>
                )}
                <button 
                  onClick={() => { setSelectedComp(c); setView('leaderboard'); }}
                  className="flex-1 bg-gray-100 text-gray-700 py-2 rounded-xl font-bold text-sm"
                >
                  Leaderboard
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Player Management Modal */}
      <AnimatePresence>
        {managingPlayersComp && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-end sm:items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setManagingPlayersComp(null)}
              className="absolute inset-0"
            />
            <motion.div 
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              className="bg-white w-full max-w-lg rounded-t-[32px] sm:rounded-[32px] overflow-hidden shadow-2xl relative z-10"
            >
              <div className="p-6 border-b flex items-center justify-between bg-gray-50">
                <div>
                  <h4 className="font-bold text-gray-900">Manage Players</h4>
                  <p className="text-xs text-gray-500 font-medium">{managingPlayersComp.name}</p>
                </div>
                <button onClick={() => setManagingPlayersComp(null)} className="p-2 bg-white rounded-full shadow-sm border border-gray-100">
                  <X className="w-5 h-5 text-gray-400" />
                </button>
              </div>
              <div className="p-6 space-y-6 max-h-[70vh] overflow-y-auto">
                <div className="space-y-3">
                  <h5 className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">In Competition ({compPlayers.length})</h5>
                  <div className="grid gap-2">
                    {compPlayers.map(p => (
                      <div key={p.id} className="p-3 bg-emerald-50 rounded-2xl border border-emerald-100 space-y-2">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 bg-emerald-200 rounded-full flex items-center justify-center text-emerald-800 font-bold text-[10px]">
                              {p.name.charAt(0)}
                            </div>
                            <p className="text-sm font-bold text-emerald-900">{p.name} <span className="text-[10px] opacity-50">({p.handicap_index})</span></p>
                          </div>
                          <button onClick={() => removePlayerFromComp(p.id)} className="p-2 text-emerald-600 hover:text-red-500">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                        <div className="space-y-1">
                          <label className="text-[9px] font-bold text-emerald-600 uppercase ml-1">Assigned Tee</label>
                          <select 
                            className="w-full p-2 bg-white rounded-xl border-none text-xs font-bold text-emerald-800"
                            value={(p as any).comp_course_id || managingPlayersComp.course_id}
                            onChange={(e) => addPlayerToComp(p.id, e.target.value)}
                          >
                            {courses.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                          </select>
                        </div>
                      </div>
                    ))}
                    {compPlayers.length === 0 && <p className="text-center py-4 text-gray-400 text-xs italic">No players added yet</p>}
                  </div>
                </div>

                <div className="space-y-3">
                  <h5 className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Add Players</h5>
                  <div className="grid gap-2">
                    {users.filter(u => !compPlayers.find(cp => cp.id === u.id)).map(u => (
                      <button 
                        key={u.id} 
                        onClick={() => addPlayerToComp(u.id)}
                        className="flex items-center justify-between p-3 bg-gray-50 rounded-2xl border border-gray-100 hover:border-emerald-200 hover:bg-emerald-50 transition-all group"
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 bg-gray-200 rounded-full flex items-center justify-center text-gray-500 font-bold text-[10px] group-hover:bg-emerald-200 group-hover:text-emerald-800">
                            {u.name.charAt(0)}
                          </div>
                          <p className="text-sm font-bold text-gray-700 group-hover:text-emerald-900">{u.name}</p>
                        </div>
                        <Plus className="w-4 h-4 text-gray-300 group-hover:text-emerald-500" />
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
