"use client";

import { useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AlertTriangle } from "lucide-react";
import { UndoNotice } from "@/hooks/useWalletStore";

interface UndoBarProps {
  notice: UndoNotice | null;
  onUndo: () => void;
  onDismiss: () => void;
}

/** Confirms the last change. Red and shaking when it crossed a limit. */
export function UndoBar({ notice, onUndo, onDismiss }: UndoBarProps) {
  useEffect(() => {
    if (!notice) return;
    const crossed = notice.warnings.length > 0;
    if (crossed) navigator.vibrate?.([120, 60, 120]);
    const timer = setTimeout(onDismiss, crossed ? 9000 : 6000);
    return () => clearTimeout(timer);
  }, [notice, onDismiss]);

  const crossed = notice !== null && notice.warnings.length > 0;

  return (
    <div
      role={crossed ? "alert" : "status"}
      className="fixed inset-x-0 bottom-24 lg:bottom-6 lg:pl-60 z-40 px-4 flex justify-center pointer-events-none"
    >
      <AnimatePresence mode="wait">
        {notice && (
          <motion.div
            key={notice.before.transactions.length + notice.text}
            initial={{ y: 16, opacity: 0 }}
            animate={{ y: 0, opacity: 1, x: crossed ? [0, -10, 10, -8, 8, -4, 0] : 0 }}
            exit={{ y: 16, opacity: 0 }}
            transition={{ duration: 0.18, x: { duration: 0.45, delay: 0.1 } }}
            className={`pointer-events-auto w-full max-w-sm flex items-center gap-3 rounded-2xl pl-4 pr-2 shadow-lg shadow-black/25 ${
              crossed ? "bg-danger text-white py-3" : "bg-ink text-app py-1.5"
            }`}
          >
            {crossed && <AlertTriangle size={22} className="flex-shrink-0" />}
            <div className="flex-1 min-w-0">
              {crossed && (
                <div className="text-sm font-bold">
                  Limit crossed
                  {notice.warnings.map((w) => (
                    <div key={w} className="text-sm font-semibold tabular-nums">
                      {w}
                    </div>
                  ))}
                </div>
              )}
              <div className={`truncate font-medium ${crossed ? "text-xs mt-1" : "text-sm"}`}>
                {notice.text}
              </div>
            </div>
            <button
              onClick={onUndo}
              className="btn-tap px-3 h-10 rounded-lg text-sm font-bold underline underline-offset-4 flex-shrink-0"
            >
              Undo
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
