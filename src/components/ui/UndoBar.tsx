"use client";

import { useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { UndoNotice } from "@/hooks/useWalletStore";

interface UndoBarProps {
  notice: UndoNotice | null;
  onUndo: () => void;
  onDismiss: () => void;
}

export function UndoBar({ notice, onUndo, onDismiss }: UndoBarProps) {
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(onDismiss, 6000);
    return () => clearTimeout(timer);
  }, [notice, onDismiss]);

  return (
    <div
      role="status"
      className="fixed inset-x-0 bottom-24 lg:bottom-6 lg:pl-60 z-40 px-4 flex justify-center pointer-events-none"
    >
      <AnimatePresence>
        {notice && (
          <motion.div
            initial={{ y: 16, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 16, opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="pointer-events-auto w-full max-w-sm flex items-center justify-between gap-3 rounded-xl bg-zinc-100 text-zinc-950 pl-4 pr-2 py-1.5 shadow-2xl shadow-black/50"
          >
            <span className="text-sm font-medium truncate">{notice.text}</span>
            <button
              onClick={onUndo}
              className="btn-tap px-3 h-10 rounded-lg text-sm font-bold text-emerald-700 flex-shrink-0"
            >
              Undo
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
