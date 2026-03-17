import React, { useState } from 'react';
import { ChevronLeft, MapPin, ChevronRight, X } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Course, User } from '../types';

export const CoursesView = ({ 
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
