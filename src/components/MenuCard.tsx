import React from 'react';
import { cn } from '../utils';

export function MenuCard({ icon, label, onClick, color, className }: { icon: React.ReactNode, label: string, onClick: () => void, color: string, className?: string }) {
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
