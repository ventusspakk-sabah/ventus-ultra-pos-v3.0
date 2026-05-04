
import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Users, Minus, Plus } from 'lucide-react';

interface GenderModalProps {
  isOpen: boolean;
  serviceName: string;
  onClose: () => void;
  onConfirm: (headcount: { female: number; male: number }) => void;
}

export default function GenderModal({ isOpen, serviceName, onClose, onConfirm }: GenderModalProps) {
  const [female, setFemale] = useState(1);
  const [male, setMale] = useState(0);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-slate-900/60 backdrop-blur-sm">
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        className="bg-white rounded-[32px] w-full max-w-md overflow-hidden shadow-2xl"
      >
        <div className="p-8 border-b border-slate-100 flex items-center justify-between">
          <div>
            <p className="text-[10px] font-black uppercase tracking-widest text-indigo-600 mb-1">Guest Configuration</p>
            <h3 className="text-xl font-bold text-slate-800">{serviceName}</h3>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-full transition-all">
            <X size={24} />
          </button>
        </div>

        <div className="p-8 space-y-8">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 bg-pink-50 rounded-2xl flex items-center justify-center text-3xl">👩</div>
              <div>
                <p className="font-black text-slate-800">Female</p>
                <p className="text-xs text-slate-400 font-bold uppercase">Guest Count</p>
              </div>
            </div>
            <div className="flex items-center gap-4 bg-slate-100 p-2 rounded-2xl border-2 border-slate-200">
              <button onClick={() => setFemale(Math.max(0, female - 1))} className="w-10 h-10 bg-white rounded-xl shadow-sm flex items-center justify-center text-slate-600 hover:bg-pink-50 hover:text-pink-600 transition-all font-bold">
                <Minus size={20} />
              </button>
              <span className="w-12 text-center text-2xl font-black text-slate-800">{female}</span>
              <button onClick={() => setFemale(female + 1)} className="w-10 h-10 bg-white rounded-xl shadow-sm flex items-center justify-center text-slate-600 hover:bg-pink-50 hover:text-pink-600 transition-all font-bold">
                <Plus size={20} />
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 bg-blue-50 rounded-2xl flex items-center justify-center text-3xl">👨</div>
              <div>
                <p className="font-black text-slate-800">Male</p>
                <p className="text-xs text-slate-400 font-bold uppercase">Guest Count</p>
              </div>
            </div>
            <div className="flex items-center gap-4 bg-slate-100 p-2 rounded-2xl border-2 border-slate-200">
              <button onClick={() => setMale(Math.max(0, male - 1))} className="w-10 h-10 bg-white rounded-xl shadow-sm flex items-center justify-center text-slate-600 hover:bg-blue-50 hover:text-blue-600 transition-all font-bold">
                <Minus size={20} />
              </button>
              <span className="w-12 text-center text-2xl font-black text-slate-800">{male}</span>
              <button onClick={() => setMale(male + 1)} className="w-10 h-10 bg-white rounded-xl shadow-sm flex items-center justify-center text-slate-600 hover:bg-blue-50 hover:text-blue-600 transition-all font-bold">
                <Plus size={20} />
              </button>
            </div>
          </div>

          <div className="bg-indigo-50 p-6 rounded-3xl flex items-center justify-between border-2 border-indigo-100">
            <div className="flex items-center gap-3">
              <Users className="text-indigo-600" size={24} />
              <div>
                <p className="text-xs font-bold text-indigo-400 uppercase">Total Guests</p>
                <p className="text-xl font-black text-indigo-600 tracking-tight">{female + male} Persons</p>
              </div>
            </div>
            <button
              onClick={() => onConfirm({ female, male })}
              disabled={female + male === 0}
              className="px-8 py-4 bg-indigo-600 text-white rounded-2xl font-black shadow-xl shadow-indigo-100 hover:bg-indigo-700 disabled:bg-indigo-300 transition-all"
            >
              CONFIRM
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
