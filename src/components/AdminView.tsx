import React, { useState } from 'react';
import { ChevronLeft, RefreshCcw, Upload, X, CheckCircle2, Trash2 } from 'lucide-react';
import { User, Role } from '../types';
import { cn, PENDING_USERS_KEY } from '../utils';

export const AdminView = ({ 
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
