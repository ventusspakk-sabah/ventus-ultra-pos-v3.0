import { ReactNode } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X } from 'lucide-react';

interface FlagshipModalFrameProps {
  isOpen?: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  maxWidthClass?: string;
  children: ReactNode;
}

export default function FlagshipModalFrame({
  isOpen = true,
  onClose,
  title,
  subtitle,
  maxWidthClass = 'max-w-lg',
  children
}: FlagshipModalFrameProps) {
  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[220] flex items-center justify-center p-6">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-[#020617]/80 backdrop-blur-md"
          />
          <motion.div
            initial={{ scale: 0.94, opacity: 0, y: 18 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.94, opacity: 0, y: 18 }}
            className={`relative w-full ${maxWidthClass} max-h-[90vh] overflow-hidden rounded-[2rem] border border-slate-800 bg-[#0f1728] text-slate-100 shadow-[0_28px_90px_rgba(2,6,23,0.55)] flex flex-col`}
          >
            <div className="flex items-start justify-between gap-4 px-6 py-5 border-b border-slate-800/90">
              <div>
                <div className="text-[10px] font-black uppercase tracking-[0.26em] text-cyan-300/75">Flagship Modal</div>
                <h3 className="text-2xl font-black tracking-tight mt-2">{title}</h3>
                {subtitle ? <p className="text-sm text-slate-400 mt-2">{subtitle}</p> : null}
              </div>
              <button
                onClick={onClose}
                className="w-11 h-11 rounded-2xl bg-slate-900 border border-slate-700 text-slate-300 flex items-center justify-center hover:bg-slate-800 transition-colors"
              >
                <X size={18} />
              </button>
            </div>
            <div className="p-6 flex-1 overflow-y-auto">{children}</div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
