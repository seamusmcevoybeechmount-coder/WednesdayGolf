import React, { useState } from 'react';
import { ChevronLeft, Search, Users, Edit2, X } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { clsx } from 'clsx';
import { User, Course } from '../types';

export const PlayersView = ({ 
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
