import React from 'react';
import { motion } from 'motion/react';

export const ConfirmDialog = ({ title, message, onConfirm, onCancel }: { title: string, message: string, onConfirm: () => void, onCancel: () => void }) => {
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
