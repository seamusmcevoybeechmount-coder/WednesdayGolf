import React from 'react';
import { Trophy, BarChart3, Users, MapPin, RefreshCcw, Settings } from 'lucide-react';
import { User } from '../types';
import { MenuCard } from './MenuCard';

export const HomeView = ({ currentUser, setView }: { currentUser: User | null, setView: (v: any) => void }) => {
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
