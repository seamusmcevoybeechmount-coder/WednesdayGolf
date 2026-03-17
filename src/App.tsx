import React, { useState, useEffect, useMemo } from 'react';
import { 
  Trophy, 
  Users, 
  MapPin, 
  Settings, 
  Plus, 
  ChevronRight, 
  ChevronLeft, 
  Share2, 
  Upload, 
  Trash2,
  Wifi,
  WifiOff,
  CheckCircle2,
  AlertCircle,
  RefreshCcw,
  Layers,
  Search,
  BarChart3,
  Edit2,
  X,
  Lock
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// Components
const Notification = ({ message, type, onClose }: { message: string, type: 'success' | 'error' | 'info', onClose: () => void }) => {
  useEffect(() => {
    const timer = setTimeout(onClose, 3000);
    return () => clearTimeout(timer);
  }, [onClose]);

  const bgColor = type === 'success' ? 'bg-emerald-500' : type === 'error' ? 'bg-red-500' : 'bg-blue-500';

  return (
    <motion.div
      initial={{ opacity: 0, y: 50 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 50 }}
      className={cn("fixed bottom-4 left-1/2 -translate-x-1/2 px-6 py-3 rounded-2xl text-white font-bold shadow-xl z-[200] whitespace-nowrap", bgColor)}
    >
      {message}
    </motion.div>
  );
};

const ConfirmDialog = ({ title, message, onConfirm, onCancel }: { title: string, message: string, onConfirm: () => void, onCancel: () => void }) => {
  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[300] flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-white w-full max-w-sm rounded-3xl p-6 shadow-2xl space-y-4"
      >
        <div className="space-y-2">
          <h3 className="text-xl font-bold text-gray-900">{title}</h3>
          <p className="text-gray-500 text-sm leading-relaxed">{message}</p>
        </div>
        <div className="flex gap-3">
          <button onClick={onCancel} className="flex-1 py-3 bg-gray-100 text-gray-600 font-bold rounded-2xl">Cancel</button>
          <button onClick={onConfirm} className="flex-1 py-3 bg-red-600 text-white font-bold rounded-2xl">Confirm</button>
        </div>
      </motion.div>
    </div>
  );
};

// Types
type Role = 'admin' | 'superuser' | 'guest';
type View = 'home' | 'admin' | 'competition' | 'scoring' | 'leaderboard' | 'live_leaderboard' | 'players' | 'courses' | 'old_rounds';

interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  handicap_index: number;
  gender: 'male' | 'female';
}

interface Hole {
  hole: number;
  par: number;
  index: number;
  dist: number;
}

interface Course {
  id: string;
  name: string;
  slope: number;
  rating: number;
  holes: Hole[];
}

interface Competition {
  id: string;
  name: string;
  second_name?: string;
  course_id: string;
  course_name?: string;
  date: string;
  time?: string;
  format: 'stableford' | 'stroke' | 'vpar';
  allowance?: number;
}

interface Score {
  competition_id: string;
  player_id: string;
  hole_number: number;
  shots: number;
}

// Offline Storage Keys
const PENDING_SCORES_KEY = 'golf_pending_scores';
const PENDING_USERS_KEY = 'golf_pending_users';
const CURRENT_USER_KEY = 'golf_current_user';

const HomeView = ({ currentUser, setView }: { currentUser: User | null, setView: (v: any) => void }) => {
  const handleShareLeaderboard = async () => {
    const shareUrl = `${window.location.origin}?view=live`;
    if (navigator.share) {
      try {
        await navigator.share({
          title: "Today's Live Leaderboard",
          text: "Check out the live golf leaderboard!",
          url: shareUrl
        });
      } catch (e) {
        console.error("Error sharing", e);
      }
    } else {
      navigator.clipboard.writeText(shareUrl);
      alert("Link copied to clipboard!");
    }
  };

  return (
    <div className="p-6 space-y-8">
      <header className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 bg-emerald-600 rounded-2xl flex items-center justify-center text-white shadow-xl shadow-emerald-100 overflow-hidden">
            <img 
              src="/logo.png" 
              alt="Logo" 
              className="w-full h-full object-cover"
              onError={(e) => {
                (e.target as HTMLImageElement).style.display = 'none';
                (e.target as HTMLImageElement).parentElement!.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="w-8 h-8"><path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"></path></svg>';
              }}
            />
          </div>
          <div className="space-y-1">
            <h1 className="text-3xl font-black text-emerald-900 tracking-tight">Golf Scoring</h1>
            <p className="text-xs font-bold text-gray-400 uppercase tracking-widest flex items-center gap-2">
              <Trophy className="w-3 h-3 text-amber-500" />
              WHS Compliant • 2024
            </p>
          </div>
        </div>
      </header>

      <div className="grid grid-cols-2 gap-4">
        <MenuCard 
          icon={<BarChart3 className="w-6 h-6" />} 
          label="Share Live Leaderboard" 
          onClick={handleShareLeaderboard} 
          color="bg-indigo-600"
          className="col-span-2"
        />
        <MenuCard 
          icon={<Trophy className="w-6 h-6" />} 
          label="Competitions" 
          onClick={() => setView('competition')} 
          color="bg-emerald-600"
        />
      <MenuCard 
        icon={<Users className="w-6 h-6" />} 
        label="Players" 
        onClick={() => setView('players')} 
        color="bg-amber-500"
      />
      <MenuCard 
        icon={<MapPin className="w-6 h-6" />} 
        label="Courses" 
        onClick={() => setView('courses')} 
        color="bg-blue-500"
      />
      <MenuCard 
        icon={<RefreshCcw className="w-6 h-6" />} 
        label="Rounds" 
        onClick={() => setView('old_rounds')} 
        color="bg-slate-600"
      />
    </div>

    {currentUser && (
      <button 
        onClick={() => setView('admin')}
        className="w-full text-left p-6 bg-emerald-900 rounded-[32px] text-white shadow-xl shadow-emerald-200 relative overflow-hidden group"
      >
        <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16 blur-2xl group-hover:scale-150 transition-transform duration-700" />
        <div className="relative z-10 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-white/20 rounded-2xl flex items-center justify-center backdrop-blur-md font-black text-xl">
              {currentUser.name.charAt(0)}
            </div>
            <div>
              <p className="text-[10px] font-bold text-emerald-300 uppercase tracking-widest">Active Profile</p>
              <p className="text-lg font-black">{currentUser.name}</p>
            </div>
          </div>
          <Settings className="w-6 h-6 text-emerald-300/50 group-hover:text-emerald-300 transition-colors" />
        </div>
      </button>
    )}
  </div>
  );
};

const AdminView = ({ 
  isOnline, 
  fetchData, 
  setView, 
  users, 
  currentUser,
  showConfirm,
  showNotification
}: { 
  isOnline: boolean, 
  fetchData: () => Promise<void>, 
  setView: (v: any) => void, 
  users: User[], 
  currentUser: User | null,
  showConfirm: (title: string, message: string, onConfirm: () => void) => void,
  showNotification: (message: string, type?: 'success' | 'error' | 'info') => void
}) => {
  const [hcp, setHcp] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<Role>('guest');
  const [gender, setGender] = useState<'male' | 'female'>('male');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [showHcpInfo, setShowHcpInfo] = useState(false);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      await fetchData();
    } finally {
      setIsRefreshing(false);
    }
  };

  const addUser = async () => {
    if (!name || !hcp) return showNotification("Name and HCP are required", "error");
    const newUser = { name, email, role, handicap_index: parseFloat(hcp), gender };
    
    if (!isOnline) {
      const pending = JSON.parse(localStorage.getItem(PENDING_USERS_KEY) || '[]');
      pending.push({ ...newUser, id: Date.now() });
      localStorage.setItem(PENDING_USERS_KEY, JSON.stringify(pending));
      fetchData();
      setName(''); setEmail(''); setHcp(''); setGender('male');
      showNotification("Saved locally. Will sync when you have signal.", "success");
      return;
    }

    try {
      const res = await fetch('/api/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newUser)
      });
      if (res.ok) {
        await fetchData();
        setName(''); setEmail(''); setHcp(''); setGender('male');
        showNotification("Player added successfully", "success");
      }
    } catch (e) {
      showNotification("Failed to add player. Check connection.", "error");
    }
  };

  const [courseName, setCourseName] = useState('');
  const [slope, setSlope] = useState('113');
  const [rating, setRating] = useState('72.0');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) setSelectedFile(file);
  };

  const handleConfirmUpload = async () => {
    if (!selectedFile) return;
    
    if (!selectedFile.name.toLowerCase().endsWith('.csv')) {
      showNotification("Please select a valid .csv file. Excel (.xlsx) files are not supported directly - please save as CSV first.", "error");
      return;
    }

    setIsUploading(true);
    const formData = new FormData();
    formData.append('file', selectedFile);
    formData.append('name', courseName || selectedFile.name.replace('.csv', ''));
    formData.append('slope', slope);
    formData.append('rating', rating);
    
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 30000);

    try {
      const res = await fetch('/api/courses/upload', { 
        method: 'POST', 
        body: formData,
        signal: controller.signal
      });
      clearTimeout(timeoutId);

      if (res.ok) {
        const contentType = res.headers.get("content-type");
        if (contentType && contentType.includes("application/json")) {
          const data = await res.json();
          await fetchData();
          setCourseName('');
          setSlope('113');
          setRating('72.0');
          setSelectedFile(null);
          const count = data.ids ? data.ids.length : 1;
          showNotification(`${count} course(s) uploaded successfully!`, "success");
        } else {
          // Success status but not JSON? Might be a redirect or SPA fallback
          const text = await res.text();
          console.error("Unexpected successful response format:", text);
          showNotification("Upload appeared successful, but the server response was unexpected. Please refresh and check if the course appears.", "info");
        }
      } else {
        const contentType = res.headers.get("content-type");
        let errorMessage = "Check your CSV format";
        
        if (contentType && contentType.includes("application/json")) {
          const data = await res.json();
          errorMessage = data.error || errorMessage;
        } else {
          const text = await res.text();
          errorMessage = text || `Server error (${res.status})`;
        }
        
        showNotification(`Upload failed: ${errorMessage}`, "error");
      }
    } catch (e: any) {
      clearTimeout(timeoutId);
      if (e.name === 'AbortError') {
        showNotification("Upload timed out. The file might be too large or the server is busy.", "error");
      } else {
        console.error("Upload error:", e);
        showNotification(`Upload failed: ${e.message || "Check your connection"}`, "error");
      }
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="p-6 space-y-8 pb-32">
      <header className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button onClick={() => setView('home')} className="p-2 -ml-2"><ChevronLeft className="w-6 h-6" /></button>
          <div className="w-10 h-10 bg-emerald-600 rounded-xl overflow-hidden flex items-center justify-center shadow-lg shadow-emerald-100">
            <img 
              src="/logo.png" 
              alt="Logo" 
              className="w-full h-full object-cover" 
              onError={(e) => {
                (e.target as HTMLImageElement).style.display = 'none';
                (e.target as HTMLImageElement).parentElement!.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="w-5 h-5 text-white"><path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"></path></svg>';
              }} 
            />
          </div>
          <h2 className="text-2xl font-bold text-emerald-900">Admin</h2>
        </div>
        <button 
          onClick={handleRefresh} 
          className={cn("p-3 rounded-full bg-emerald-50 text-emerald-600 transition-all active:scale-90", isRefreshing && "animate-spin")}
        >
          <RefreshCcw className="w-5 h-5" />
        </button>
      </header>

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-gray-400 uppercase text-[10px] tracking-widest">Handicap Categories</h3>
          <button onClick={() => setShowHcpInfo(!showHcpInfo)} className="text-[10px] font-bold text-emerald-600 underline">
            {showHcpInfo ? 'Hide' : 'Show Details'}
          </button>
        </div>
        {showHcpInfo && (
          <div className="grid grid-cols-2 gap-2">
            {[
              { n: 'Cat 1', r: 'Plus - 5.4' },
              { n: 'Cat 2', r: '5.5 - 12.4' },
              { n: 'Cat 3', r: '12.5 - 20.4' },
              { n: 'Cat 4', r: '20.5 - 28.0' },
              { n: 'Cat 5', r: '28.5 - 36.4' },
              { n: 'Cat 6', r: '36.5 - 54.0' },
            ].map(c => (
              <div key={c.n} className="p-2 bg-white rounded-lg border border-gray-100 text-center">
                <p className="text-[10px] font-bold text-gray-400">{c.n}</p>
                <p className="text-xs font-bold text-gray-700">{c.r}</p>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="space-y-4">
        <h3 className="font-bold text-gray-400 uppercase text-[10px] tracking-widest">Add New Player</h3>
        <div className="bg-white p-5 rounded-3xl border border-gray-100 shadow-sm space-y-4">
          <div className="space-y-3">
            <input placeholder="Player Name" className="w-full p-4 bg-gray-50 rounded-2xl border-none text-sm font-medium focus:ring-2 focus:ring-emerald-500" value={name} onChange={e => setName(e.target.value)} />
            <div className="flex gap-3">
              <input placeholder="HCP Index" type="number" step="0.1" className="flex-1 p-4 bg-gray-50 rounded-2xl border-none text-sm font-medium focus:ring-2 focus:ring-emerald-500" value={hcp} onChange={e => setHcp(e.target.value)} />
              <select className="p-4 bg-gray-50 rounded-2xl border-none text-sm font-bold text-gray-600" value={gender} onChange={e => setGender(e.target.value as any)}>
                <option value="male">Male</option>
                <option value="female">Female</option>
              </select>
              <select className="p-4 bg-gray-50 rounded-2xl border-none text-sm font-bold text-gray-600" value={role} onChange={e => setRole(e.target.value as Role)}>
                <option value="guest">Guest</option>
                <option value="superuser">Super</option>
                <option value="admin">Admin</option>
              </select>
            </div>
          </div>
          <button onClick={addUser} className="w-full bg-emerald-600 text-white p-4 rounded-2xl font-bold shadow-lg shadow-emerald-200 active:scale-95 transition-all">
            Add Player
          </button>
        </div>
      </section>

      <section className="space-y-4">
        <h3 className="font-bold text-gray-400 uppercase text-[10px] tracking-widest">Add New Course</h3>
        <div className="p-6 bg-white rounded-3xl border border-gray-100 shadow-sm space-y-4">
          <input placeholder="Course Name (Optional - will use filename if empty)" className="w-full p-4 bg-gray-50 rounded-2xl border-none text-sm font-medium focus:ring-2 focus:ring-emerald-500" value={courseName} onChange={e => setCourseName(e.target.value)} />
          <div className="space-y-3">
            {!selectedFile ? (
              <label className="flex flex-col items-center justify-center gap-2 p-6 border-2 border-dashed border-gray-200 rounded-2xl cursor-pointer hover:bg-emerald-50 hover:border-emerald-200 transition-all group">
                <Upload className="w-6 h-6 text-gray-300 group-hover:text-emerald-400 transition-colors" />
                <div className="text-center">
                  <p className="text-xs font-bold text-gray-500">Select CSV File</p>
                  <p className="text-[10px] text-gray-400 font-medium">Format: hole, par, index, dist</p>
                </div>
                <input type="file" className="hidden" accept=".csv" onChange={handleFileSelect} />
              </label>
            ) : (
              <div className="p-4 bg-emerald-50 rounded-2xl border border-emerald-100 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-emerald-100 rounded-lg text-emerald-600">
                    <Upload className="w-4 h-4" />
                  </div>
                  <div className="overflow-hidden">
                    <p className="text-xs font-bold text-emerald-900 truncate">{selectedFile.name}</p>
                    <p className="text-[10px] text-emerald-600 font-medium">Ready to upload</p>
                  </div>
                </div>
                <button 
                  onClick={() => setSelectedFile(null)}
                  className="p-2 text-emerald-400 hover:text-emerald-600"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            {selectedFile && (
              <button 
                onClick={handleConfirmUpload}
                disabled={isUploading}
                className={cn(
                  "w-full p-4 rounded-2xl font-bold text-sm shadow-lg transition-all active:scale-95 flex items-center justify-center gap-2",
                  isUploading ? "bg-gray-100 text-gray-400 cursor-not-allowed" : "bg-emerald-600 text-white shadow-emerald-200"
                )}
              >
                {isUploading ? (
                  <>
                    <RefreshCcw className="w-4 h-4 animate-spin" />
                    Uploading...
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4" />
                    Confirm & Upload Course
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </section>

      <section className="space-y-4">
        <h3 className="font-bold text-gray-400 uppercase text-[10px] tracking-widest">Active Players ({users.length})</h3>
        <div className="space-y-2">
          {users.length === 0 && <p className="text-center py-8 text-gray-400 text-sm italic">No players added yet</p>}
          {users.map(u => (
            <div key={u.id} className="flex items-center justify-between p-4 bg-white rounded-2xl border border-gray-100 shadow-sm">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-emerald-100 rounded-full flex items-center justify-center text-emerald-700 font-bold text-xs">
                  {u.name.charAt(0)}
                </div>
                <div>
                  <p className="font-bold text-gray-900">{u.name}</p>
                  <p className="text-[10px] text-gray-400 uppercase font-bold tracking-wider">{u.gender} • {u.role} • HCP {u.handicap_index}</p>
                </div>
              </div>
              {u.id !== currentUser?.id && (
                <button 
                  onClick={async (e) => { 
                    e.stopPropagation();
                    showConfirm(
                      "Delete Player",
                      `Delete player ${u.name}?`,
                      async () => {
                        try {
                          const res = await fetch(`/api/users/${u.id}`, { method: 'DELETE' });
                          if (!res.ok) throw new Error("Failed to delete player");
                          await fetchData();
                          showNotification("Player deleted", "success");
                        } catch (err: any) {
                          showNotification(err.message, "error");
                        }
                      }
                    );
                  }} 
                  className="p-2 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-full transition-colors"
                  title="Delete Player"
                >
                  <Trash2 className="w-5 h-5" />
                </button>
              )}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};

const ScoringView = ({ 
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
  }, [selectedComp]);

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

const CompetitionView = ({ 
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
          {competitions.map(c => (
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

const LeaderboardView = ({ 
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

const LiveLeaderboardView = ({ setView, isStandalone }: { setView: (v: any) => void, isStandalone?: boolean }) => {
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

const PlayersView = ({ 
  users, 
  currentUser, 
  fetchData, 
  setView, 
  courses,
  showNotification
}: { 
  users: User[], 
  currentUser: User | null, 
  fetchData: () => Promise<void>, 
  setView: (v: any) => void, 
  courses: Course[],
  showNotification: (message: string, type?: 'success' | 'error' | 'info') => void
}) => {
  const [search, setSearch] = useState('');
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [selectedCourseId, setSelectedCourseId] = useState<string | 'none'>('none');

  const filteredUsers = users.filter(u => 
    u.name.toLowerCase().includes(search.toLowerCase()) || 
    (u.email && u.email.toLowerCase().includes(search.toLowerCase()))
  );

  const calculateHandicaps = (index: number) => {
    if (selectedCourseId === 'none') return null;
    const course = courses.find(c => c.id === selectedCourseId);
    if (!course) return null;

    const slope = course.slope || 113;
    const rating = course.rating || 72;
    const par = course.holes.reduce((s, h) => s + h.par, 0);

    const courseHcp = (index * (slope / 113)) + (rating - par);
    
    return {
      course: Math.round(courseHcp),
      p100: Math.round(courseHcp * 1.0),
      p95: Math.round(courseHcp * 0.95),
      p85: Math.round(courseHcp * 0.85),
      p10: Math.round(courseHcp * 0.1)
    };
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    try {
      const res = await fetch(`/api/users/${editingUser.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editingUser)
      });
      if (res.ok) {
        await fetchData();
        setEditingUser(null);
        showNotification("Player updated successfully!", "success");
      }
    } catch (e) {
      showNotification("Failed to update player", "error");
    }
  };

  return (
    <div className="p-6 space-y-8 pb-24">
      <header className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button onClick={() => setView('home')} className="p-2 -ml-2"><ChevronLeft className="w-6 h-6" /></button>
          <h2 className="text-2xl font-bold text-emerald-900">Players</h2>
        </div>
        <div className="flex items-center gap-2 px-3 py-1.5 bg-emerald-50 rounded-full">
          <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
          <span className="text-[10px] font-black text-emerald-700 uppercase tracking-widest">Live Directory</span>
        </div>
      </header>

      <div className="space-y-4">
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input 
            placeholder="Search players..." 
            className="w-full pl-12 pr-4 py-4 bg-white rounded-2xl border border-gray-100 shadow-sm text-sm font-medium focus:ring-2 focus:ring-emerald-500"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>

        <div className="space-y-1">
          <label className="text-[10px] font-bold text-gray-400 uppercase ml-2">Calculate for Course</label>
          <select 
            className="w-full p-4 bg-white rounded-2xl border border-gray-100 shadow-sm text-sm font-bold text-emerald-900 focus:ring-2 focus:ring-emerald-500"
            value={selectedCourseId}
            onChange={e => setSelectedCourseId(e.target.value)}
          >
            <option value="none">Select a course for Playing HCPs...</option>
            {courses.map(c => (
              <option key={c.id} value={c.id}>{c.name} (S:{c.slope} R:{c.rating})</option>
            ))}
          </select>
        </div>
      </div>

      <div className="space-y-4">
        {filteredUsers.map(u => {
          const hcps = calculateHandicaps(u.handicap_index);
          
          return (
            <div key={u.id} className="bg-white rounded-[32px] border border-gray-100 shadow-sm overflow-hidden">
              <div className="p-5 flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 bg-emerald-100 rounded-[20px] flex items-center justify-center text-emerald-700 font-black text-xl shadow-inner">
                    {u.name.charAt(0)}
                  </div>
                  <div>
                    <p className="font-bold text-gray-900 text-lg">{u.name}</p>
                    <p className="text-[10px] text-gray-400 uppercase font-bold tracking-widest flex items-center gap-2">
                      <span className={clsx("w-2 h-2 rounded-full", u.gender === 'male' ? 'bg-blue-400' : 'bg-pink-400')} />
                      {u.gender} • {u.role}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <p className="text-2xl font-black text-emerald-600 leading-none">{u.handicap_index}</p>
                    <p className="text-[10px] font-bold text-gray-400 uppercase tracking-tighter">Index</p>
                  </div>
                  {currentUser?.role === 'admin' && (
                    <button 
                      onClick={() => setEditingUser(u)}
                      className="p-3 bg-gray-50 text-gray-400 rounded-2xl hover:text-emerald-600 transition-colors"
                    >
                      <Edit2 className="w-5 h-5" />
                    </button>
                  )}
                </div>
              </div>

              {hcps && (
                <div className="px-5 pb-5 pt-2 border-t border-gray-50 bg-emerald-50/30">
                  <div className="grid grid-cols-5 gap-2">
                    <div className="text-center p-2 bg-white rounded-xl shadow-sm border border-emerald-100">
                      <p className="text-xs font-black text-emerald-700">{hcps.course}</p>
                      <p className="text-[8px] font-bold text-gray-400 uppercase leading-none mt-1">Course</p>
                    </div>
                    <div className="text-center p-2 bg-white rounded-xl shadow-sm border border-emerald-100">
                      <p className="text-xs font-black text-emerald-600">{hcps.p100}</p>
                      <p className="text-[8px] font-bold text-gray-400 uppercase leading-none mt-1">100%</p>
                    </div>
                    <div className="text-center p-2 bg-white rounded-xl shadow-sm border border-emerald-100">
                      <p className="text-xs font-black text-emerald-600">{hcps.p95}</p>
                      <p className="text-[8px] font-bold text-gray-400 uppercase leading-none mt-1">95%</p>
                    </div>
                    <div className="text-center p-2 bg-white rounded-xl shadow-sm border border-emerald-100">
                      <p className="text-xs font-black text-emerald-600">{hcps.p85}</p>
                      <p className="text-[8px] font-bold text-gray-400 uppercase leading-none mt-1">85%</p>
                    </div>
                    <div className="text-center p-2 bg-white rounded-xl shadow-sm border border-emerald-100">
                      <p className="text-xs font-black text-emerald-600">{hcps.p10}</p>
                      <p className="text-[8px] font-bold text-gray-400 uppercase leading-none mt-1">10%</p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })}
        {filteredUsers.length === 0 && (
          <div className="text-center py-12 space-y-2">
            <Users className="w-12 h-12 text-gray-200 mx-auto" />
            <p className="text-gray-400 font-medium italic">No players found</p>
          </div>
        )}
      </div>

      {/* Edit Modal */}
      <AnimatePresence>
        {editingUser && (
          <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setEditingUser(null)}
              className="absolute inset-0 bg-emerald-900/40 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              className="relative w-full max-w-lg bg-white rounded-t-[32px] sm:rounded-[32px] shadow-2xl overflow-hidden"
            >
              <div className="p-6 border-b flex items-center justify-between">
                <h3 className="text-xl font-bold text-emerald-900">Edit Player</h3>
                <button onClick={() => setEditingUser(null)} className="p-2 bg-gray-100 rounded-full"><X className="w-5 h-5" /></button>
              </div>
              <form onSubmit={handleUpdate} className="p-6 space-y-4">
                <div className="space-y-4">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-gray-400 uppercase ml-2">Name</label>
                    <input 
                      className="w-full p-4 bg-gray-50 rounded-2xl border-none text-sm font-medium"
                      value={editingUser.name}
                      onChange={e => setEditingUser({...editingUser, name: e.target.value})}
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-gray-400 uppercase ml-2">Email</label>
                    <input 
                      className="w-full p-4 bg-gray-50 rounded-2xl border-none text-sm font-medium"
                      value={editingUser.email || ''}
                      onChange={e => setEditingUser({...editingUser, email: e.target.value})}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-gray-400 uppercase ml-2">HCP Index</label>
                      <input 
                        type="number"
                        step="0.1"
                        className="w-full p-4 bg-gray-50 rounded-2xl border-none text-sm font-medium"
                        value={editingUser.handicap_index}
                        onChange={e => setEditingUser({...editingUser, handicap_index: parseFloat(e.target.value)})}
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-gray-400 uppercase ml-2">Gender</label>
                      <select 
                        className="w-full p-4 bg-gray-50 rounded-2xl border-none text-sm font-bold text-gray-600"
                        value={editingUser.gender}
                        onChange={e => setEditingUser({...editingUser, gender: e.target.value as any})}
                      >
                        <option value="male">Male</option>
                        <option value="female">Female</option>
                      </select>
                    </div>
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-gray-400 uppercase ml-2">Role</label>
                    <select 
                      className="w-full p-4 bg-gray-50 rounded-2xl border-none text-sm font-bold text-gray-600"
                      value={editingUser.role}
                      onChange={e => setEditingUser({...editingUser, role: e.target.value as any})}
                    >
                      <option value="guest">Guest</option>
                      <option value="superuser">Super User</option>
                      <option value="admin">Admin</option>
                    </select>
                  </div>
                </div>
                <button type="submit" className="w-full bg-emerald-600 text-white p-4 rounded-2xl font-bold shadow-lg shadow-emerald-200 active:scale-95 transition-all mt-4">
                  Save Changes
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

const CoursesView = ({ 
  courses, 
  setView, 
  fetchData, 
  currentUser 
}: { 
  courses: Course[], 
  setView: (v: any) => void, 
  fetchData: () => Promise<void>, 
  currentUser: User | null 
}) => {
  const [inspectingCourse, setInspectingCourse] = useState<Course | null>(null);

  return (
    <div className="p-6 space-y-8 pb-24">
      <header className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button onClick={() => setView('home')} className="p-2 -ml-2"><ChevronLeft className="w-6 h-6" /></button>
          <h2 className="text-2xl font-bold text-emerald-900">Courses</h2>
        </div>
        <div className="flex items-center gap-2 px-3 py-1.5 bg-indigo-50 rounded-full">
          <MapPin className="w-3 h-3 text-indigo-600" />
          <span className="text-[10px] font-black text-indigo-700 uppercase tracking-widest">Directory</span>
        </div>
      </header>

      <div className="grid gap-4">
        {courses.map(c => (
          <button 
            key={c.id}
            onClick={() => setInspectingCourse(c)}
            className="w-full text-left p-6 bg-white rounded-[32px] border border-gray-100 shadow-sm flex items-center justify-between hover:border-indigo-200 transition-all active:scale-[0.98]"
          >
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 bg-indigo-100 rounded-[20px] flex items-center justify-center text-indigo-700">
                <MapPin className="w-7 h-7" />
              </div>
              <div>
                <p className="font-bold text-gray-900 text-lg">{c.name}</p>
                <p className="text-[10px] text-gray-400 uppercase font-bold tracking-widest">
                  {c.holes.length} Holes • Slope {c.slope} • Rating {c.rating}
                </p>
              </div>
            </div>
            <ChevronRight className="w-6 h-6 text-gray-300" />
          </button>
        ))}
        {courses.length === 0 && (
          <div className="text-center py-12 space-y-2">
            <MapPin className="w-12 h-12 text-gray-200 mx-auto" />
            <p className="text-gray-400 font-medium italic">No courses found</p>
          </div>
        )}
      </div>

      {/* Inspection Modal */}
      <AnimatePresence>
        {inspectingCourse && (
          <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setInspectingCourse(null)}
              className="absolute inset-0 bg-emerald-900/40 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              className="relative w-full max-w-2xl bg-white rounded-t-[32px] sm:rounded-[32px] shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
            >
              <div className="p-6 border-b flex items-center justify-between bg-white sticky top-0 z-10">
                <div>
                  <h3 className="text-xl font-bold text-emerald-900">{inspectingCourse.name}</h3>
                  <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">
                    Slope {inspectingCourse.slope} • Rating {inspectingCourse.rating}
                  </p>
                </div>
                <button onClick={() => setInspectingCourse(null)} className="p-2 bg-gray-100 rounded-full"><X className="w-5 h-5" /></button>
              </div>
              
              <div className="flex-1 overflow-y-auto p-6">
                <div className="bg-gray-50 rounded-2xl overflow-hidden border border-gray-100">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-emerald-900 text-white">
                        <th className="p-3 text-[10px] font-bold uppercase tracking-widest">Hole</th>
                        <th className="p-3 text-[10px] font-bold uppercase tracking-widest">Par</th>
                        <th className="p-3 text-[10px] font-bold uppercase tracking-widest">Index</th>
                        <th className="p-3 text-[10px] font-bold uppercase tracking-widest">Dist</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {inspectingCourse.holes.map(h => (
                        <tr key={h.hole} className="bg-white">
                          <td className="p-3 font-black text-emerald-900">{h.hole}</td>
                          <td className="p-3 font-bold text-gray-700">{h.par}</td>
                          <td className="p-3 font-bold text-amber-600">{h.index}</td>
                          <td className="p-3 font-mono text-xs text-gray-500">{h.dist}m</td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot>
                      <tr className="bg-emerald-50 font-black text-emerald-900">
                        <td className="p-3">Total</td>
                        <td className="p-3">{inspectingCourse.holes.reduce((s, h) => s + h.par, 0)}</td>
                        <td className="p-3"></td>
                        <td className="p-3">{inspectingCourse.holes.reduce((s, h) => s + h.dist, 0)}m</td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

const OldRoundsView = ({ 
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
    return [...competitions].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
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

export default function App() {
  const [view, setView] = useState<View>(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('view') === 'live') return 'live_leaderboard';
    return 'home';
  });
  const isStandalone = new URLSearchParams(window.location.search).get('view') === 'live';
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [competitions, setCompetitions] = useState<Competition[]>([]);
  const [selectedComp, setSelectedComp] = useState<Competition | null>(null);
  const [inspectingCourse, setInspectingCourse] = useState<Course | null>(null);
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [syncing, setSyncing] = useState(false);
  const [dbStatus, setDbStatus] = useState<'ok' | 'unconfigured' | 'error' | 'loading'>('loading');
  const [dbError, setDbError] = useState<string | null>(null);
  const [confirmDialog, setConfirmDialog] = useState<{
    title: string;
    message: string;
    onConfirm: () => void;
  } | null>(null);
  const [notification, setNotification] = useState<{
    message: string;
    type: 'success' | 'error' | 'info';
  } | null>(null);

  const showNotification = (message: string, type: 'success' | 'error' | 'info' = 'info') => {
    setNotification({ message, type });
  };

  const showConfirm = (title: string, message: string, onConfirm: () => void) => {
    setConfirmDialog({ title, message, onConfirm });
  };

  // Load Initial Data
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const viewParam = params.get('view') as View;
    if (viewParam) {
      setView(viewParam);
    }

    const checkHealth = async () => {
      try {
        const res = await fetch('/api/health');
        const data = await res.json();
        if (data.status === 'unconfigured') {
          setDbStatus('unconfigured');
        } else if (data.status === 'ok') {
          setDbStatus('ok');
          fetchData(); // Only fetch if OK
        } else {
          setDbStatus('error');
          setDbError(data.details || data.error || "Unknown database error");
        }
      } catch (e: any) {
        setDbStatus('error');
        setDbError(e.message || "Failed to reach health check endpoint");
      }
    };

    checkHealth();
    const savedUser = localStorage.getItem(CURRENT_USER_KEY);
    if (savedUser) setCurrentUser(JSON.parse(savedUser));
    
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  useEffect(() => {
    if (isOnline) {
      syncPendingScores();
      syncPendingUsers();
    }
  }, [isOnline]);

  const fetchData = async () => {
    try {
      const [uRes, cRes, compRes] = await Promise.all([
        fetch('/api/users'),
        fetch('/api/courses'),
        fetch('/api/competitions')
      ]);
      
      if (uRes.status === 503 || cRes.status === 503 || compRes.status === 503) {
        setDbStatus('unconfigured');
        return;
      }

      if (uRes.ok) {
        const usersData = await uRes.json();
        const pendingUsers = JSON.parse(localStorage.getItem(PENDING_USERS_KEY) || '[]');
        setUsers([...usersData, ...pendingUsers]);
      }
      
      if (cRes.ok) {
        setCourses(await cRes.json());
      } else {
        console.error("Failed to fetch courses");
      }

      if (compRes.ok) {
        setCompetitions(await compRes.json());
      } else {
        const errData = await compRes.json().catch(() => ({}));
        console.error("Failed to fetch competitions:", errData.error || compRes.statusText);
      }
      
      setDbStatus('ok');
    } catch (e) {
      console.error("Fetch failed", e);
      setDbStatus('error');
    }
  };

  const syncPendingUsers = async () => {
    const pending = JSON.parse(localStorage.getItem(PENDING_USERS_KEY) || '[]');
    if (pending.length === 0) return;

    setSyncing(true);
    try {
      for (const user of pending) {
        await fetch('/api/users', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(user)
        });
      }
      localStorage.setItem(PENDING_USERS_KEY, '[]');
      fetchData();
    } catch (e) {
      console.error("User sync failed", e);
    } finally {
      setSyncing(false);
    }
  };

  const syncPendingScores = async () => {
    const pending = JSON.parse(localStorage.getItem(PENDING_SCORES_KEY) || '[]');
    if (pending.length === 0) return;

    setSyncing(true);
    try {
      const res = await fetch('/api/scores/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ scores: pending })
      });
      if (res.ok) {
        localStorage.setItem(PENDING_SCORES_KEY, '[]');
      }
    } catch (e) {
      console.error("Sync failed", e);
    } finally {
      setSyncing(false);
    }
  };

  const saveScore = (score: Score) => {
    const pending = JSON.parse(localStorage.getItem(PENDING_SCORES_KEY) || '[]');
    // Update or add
    const existingIdx = pending.findIndex((s: Score) => 
      s.competition_id === score.competition_id && 
      s.player_id === score.player_id && 
      s.hole_number === score.hole_number
    );
    if (existingIdx > -1) pending[existingIdx] = score;
    else pending.push(score);
    
    localStorage.setItem(PENDING_SCORES_KEY, JSON.stringify(pending));
    if (isOnline) syncPendingScores();
  };

  const [isAdminAuthenticated, setIsAdminAuthenticated] = useState(false);
  const [showPinPrompt, setShowPinPrompt] = useState(false);
  const [pin, setPin] = useState('');

  const handleSetView = (newView: View) => {
    if (newView === 'admin' && !isAdminAuthenticated) {
      setShowPinPrompt(true);
      return;
    }
    setView(newView);
    
    // Sync URL
    const url = new URL(window.location.href);
    if (newView === 'home') {
      url.search = '';
    } else {
      url.searchParams.set('view', newView);
      if (newView !== 'old_rounds') {
        url.searchParams.delete('comp_id');
      }
    }
    window.history.replaceState({}, '', url);
  };

  const verifyPin = () => {
    if (pin === '3259') {
      setIsAdminAuthenticated(true);
      setShowPinPrompt(false);
      setView('admin');
      setPin('');
    } else {
      showNotification("Incorrect PIN", "error");
      setPin('');
    }
  };

  const handleLogin = (user: User) => {
    setCurrentUser(user);
    localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(user));
  };

  const handleLogout = () => {
    setCurrentUser(null);
    localStorage.removeItem(CURRENT_USER_KEY);
    setView('home');
  };

  // --- Views ---








  if (isStandalone) {
    return (
      <div className="min-h-screen bg-gray-50 font-sans text-gray-900 selection:bg-emerald-100">
        <LiveLeaderboardView setView={handleSetView} isStandalone={true} />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 font-sans text-gray-900 selection:bg-emerald-100">
      {/* Database Status Overlays */}
      {dbStatus === 'loading' && (
        <div className="fixed inset-0 bg-white/80 backdrop-blur-sm z-[200] flex flex-col items-center justify-center gap-4">
          <RefreshCcw className="w-8 h-8 text-emerald-600 animate-spin" />
          <p className="text-sm font-bold text-emerald-900">Connecting to Database...</p>
        </div>
      )}

      {dbStatus === 'unconfigured' && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[100] w-full max-w-md px-4">
          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 shadow-xl flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <h4 className="font-bold text-amber-900 text-sm">Database Not Connected</h4>
              <p className="text-xs text-amber-700 mt-1 leading-relaxed">
                Please set your Firebase environment variables in the AI Studio settings to enable permanent storage.
              </p>
            </div>
          </div>
        </div>
      )}

      {dbStatus === 'error' && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[100] w-full max-w-md px-4">
          <div className="bg-red-50 border border-red-200 rounded-2xl p-4 shadow-xl flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
            <div className="flex-1">
              <h4 className="font-bold text-red-900 text-sm">Database Error</h4>
              <p className="text-xs text-red-700 mt-1 leading-relaxed">
                {dbError || "There was an error connecting to Firestore. Please check your credentials and ensure Firestore is enabled in your project."}
              </p>
              <button 
                onClick={() => setDbStatus('ok')} 
                className="mt-3 text-[10px] font-bold text-red-600 uppercase tracking-widest hover:underline"
              >
                Continue in Offline Mode
              </button>
            </div>
          </div>
        </div>
      )}

      <AnimatePresence mode="wait">
        <motion.div
          key={view}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.2 }}
        >
          {view === 'home' && <HomeView currentUser={currentUser} setView={handleSetView} />}
          {view === 'admin' && (
            <AdminView 
              isOnline={isOnline} 
              fetchData={fetchData} 
              setView={handleSetView} 
              users={users} 
              currentUser={currentUser} 
              showConfirm={showConfirm}
              showNotification={showNotification}
            />
          )}
          {view === 'competition' && (
            <CompetitionView 
              competitions={competitions} 
              courses={courses} 
              fetchData={fetchData} 
              setView={handleSetView} 
              setSelectedComp={setSelectedComp} 
              currentUser={currentUser}
              users={users} 
              showConfirm={showConfirm}
              showNotification={showNotification}
            />
          )}
          {view === 'scoring' && (
            <ScoringView 
              currentUser={currentUser}
              selectedComp={selectedComp}
              courses={courses}
              isOnline={isOnline}
              syncing={syncing}
              setView={handleSetView}
              saveScore={saveScore}
              showNotification={showNotification}
              showConfirm={showConfirm}
            />
          )}
          {view === 'live_leaderboard' && (
            <LiveLeaderboardView setView={handleSetView} />
          )}
          {view === 'leaderboard' && (
            <LeaderboardView 
              competitions={competitions} 
              setView={handleSetView} 
              setSelectedComp={setSelectedComp} 
              selectedComp={selectedComp!}
            />
          )}
          {view === 'players' && (
            <PlayersView 
              users={users} 
              currentUser={currentUser} 
              fetchData={fetchData} 
              setView={handleSetView} 
              courses={courses} 
              showNotification={showNotification}
            />
          )}
          {view === 'courses' && (
            <CoursesView 
              courses={courses} 
              setView={handleSetView} 
              fetchData={fetchData} 
              currentUser={currentUser} 
            />
          )}
          {view === 'old_rounds' && (
            <OldRoundsView 
              competitions={competitions} 
              courses={courses} 
              setView={handleSetView} 
              users={users}
              showNotification={showNotification}
            />
          )}
        </motion.div>
      </AnimatePresence>

      {/* PIN Prompt Modal */}
      <AnimatePresence>
        {showPinPrompt && (
          <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-emerald-900/60 backdrop-blur-md">
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white rounded-[40px] p-8 w-full max-w-sm shadow-2xl text-center space-y-6"
            >
              <div className="w-20 h-20 bg-emerald-100 rounded-3xl flex items-center justify-center text-emerald-600 mx-auto">
                <Lock className="w-10 h-10" />
              </div>
              <div>
                <h3 className="text-2xl font-black text-emerald-900">Admin Access</h3>
                <p className="text-sm text-gray-500 font-medium">Please enter the 4-digit PIN</p>
              </div>
              <div className="flex justify-center gap-3">
                {[0,1,2,3].map(i => (
                  <div key={i} className={clsx(
                    "w-4 h-4 rounded-full border-2 transition-all duration-300",
                    pin.length > i ? "bg-emerald-600 border-emerald-600 scale-110" : "border-gray-200"
                  )} />
                ))}
              </div>
              <div className="grid grid-cols-3 gap-4">
                {[1,2,3,4,5,6,7,8,9].map(n => (
                  <button 
                    key={n}
                    onClick={() => pin.length < 4 && setPin(pin + n)}
                    className="h-16 rounded-2xl bg-gray-50 text-xl font-black text-emerald-900 active:bg-emerald-100 active:scale-95 transition-all"
                  >
                    {n}
                  </button>
                ))}
                <button 
                  onClick={() => setPin('')}
                  className="h-16 rounded-2xl bg-red-50 text-red-600 font-bold active:scale-95 transition-all"
                >
                  Clear
                </button>
                <button 
                  onClick={() => pin.length < 4 && setPin(pin + '0')}
                  className="h-16 rounded-2xl bg-gray-50 text-xl font-black text-emerald-900 active:bg-emerald-100 active:scale-95 transition-all"
                >
                  0
                </button>
                <button 
                  onClick={() => setShowPinPrompt(false)}
                  className="h-16 rounded-2xl bg-gray-100 text-gray-600 font-bold active:scale-95 transition-all"
                >
                  Cancel
                </button>
              </div>
              {pin.length === 4 && (
                <button 
                  onClick={verifyPin}
                  className="w-full bg-emerald-600 text-white p-5 rounded-2xl font-black shadow-xl shadow-emerald-200 active:scale-95 transition-all"
                >
                  Verify PIN
                </button>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Status Bar */}
      <div className={cn(
        "fixed top-4 right-4 flex items-center gap-2 px-2 py-1 bg-gray-200/80 backdrop-blur-sm rounded-full shadow-sm z-50 transition-all",
        view === 'scoring' && "opacity-0 pointer-events-none"
      )}>
        {isOnline ? (
          <div className="flex items-center gap-1 text-emerald-600">
            <Wifi className="w-3 h-3" />
            <span className="text-[7px] font-black uppercase tracking-widest">Online</span>
          </div>
        ) : (
          <div className="flex items-center gap-1 text-amber-600">
            <WifiOff className="w-3 h-3" />
            <span className="text-[7px] font-black uppercase tracking-widest">Offline</span>
          </div>
        )}
        {syncing && (
          <div className="flex items-center gap-1 text-blue-600 animate-pulse">
            <CheckCircle2 className="w-3 h-3" />
            <span className="text-[7px] font-black uppercase tracking-widest">Sync</span>
          </div>
        )}
      </div>

      <AnimatePresence>
        {notification && (
          <Notification 
            message={notification.message} 
            type={notification.type} 
            onClose={() => setNotification(null)} 
          />
        )}
      </AnimatePresence>

      {confirmDialog && (
        <ConfirmDialog 
          title={confirmDialog.title} 
          message={confirmDialog.message} 
          onConfirm={() => {
            confirmDialog.onConfirm();
            setConfirmDialog(null);
          }} 
          onCancel={() => setConfirmDialog(null)} 
        />
      )}
    </div>
  );
}

function MenuCard({ icon, label, onClick, color, className }: { icon: React.ReactNode, label: string, onClick: () => void, color: string, className?: string }) {
  return (
    <button
      onClick={onClick}
      className={cn("p-1 bg-gray-200 rounded-[32px] shadow-sm active:scale-95 transition-all w-full", className)}
    >
      <div className="bg-white rounded-[28px] p-6 flex flex-col items-center justify-center gap-3">
        <div className={cn("p-3 rounded-2xl text-white", color)}>
          {icon}
        </div>
        <span className="font-black text-gray-700 text-sm">{label}</span>
      </div>
    </button>
  );
}
