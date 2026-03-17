import React, { useState, useEffect, useMemo } from 'react';
import { 
  Wifi,
  WifiOff,
  RefreshCcw,
  Lock,
  AlertCircle,
  CheckCircle2
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

import { AdminView } from './components/AdminView';
import { ScoringView } from './components/ScoringView';
import { HomeView } from './components/HomeView';
import { CompetitionView } from './components/CompetitionView';
import { LeaderboardView } from './components/LeaderboardView';
import { LiveLeaderboardView } from './components/LiveLeaderboardView';
import { PlayersView } from './components/PlayersView';
import { CoursesView } from './components/CoursesView';
import { OldRoundsView } from './components/OldRoundsView';
import { Notification } from './components/Notification';
import { ConfirmDialog } from './components/ConfirmDialog';
import { View, User, Course, Competition, Score } from './types';
import { PENDING_SCORES_KEY, PENDING_USERS_KEY, CURRENT_USER_KEY, cn } from './utils';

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
                  <div key={i} className={cn(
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


