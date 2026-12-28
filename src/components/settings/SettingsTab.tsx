"use client";

import { useRef, useState } from "react";
import { Download, FileText, RefreshCw, Upload } from "lucide-react";
import { dayLabel } from "@/utils/currency";

interface SettingsTabProps {
  lastBackupDate?: string;
  onExportPDF: () => void;
  onExportBackup: () => void;
  onImportBackup: (json: string) => boolean;
  onReset: () => void;
}

const ROW = "w-full flex items-center gap-3 px-4 py-3.5 text-left transition-colors hover:bg-zinc-800/40";

export function SettingsTab({
  lastBackupDate,
  onExportPDF,
  onExportBackup,
  onImportBackup,
  onReset,
}: SettingsTabProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<{ name: string; json: string } | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const restore = () => {
    if (!pending) return;
    const ok = onImportBackup(pending.json);
    setMessage(
      ok
        ? { ok, text: "Backup restored" }
        : { ok, text: "That file isn't a wallet backup. Nothing was changed." }
    );
    setPending(null);
  };

  return (
    <div className="space-y-4 max-w-xl">
      {message && (
        <div
          role="status"
          className={`px-4 py-3 rounded-xl text-sm font-medium ${
            message.ok ? "bg-emerald-500/10 text-emerald-300" : "bg-red-500/10 text-red-300"
          }`}
        >
          {message.text}
        </div>
      )}

      <section className="surface-card overflow-hidden">
        <div className="px-4 pt-4 pb-3">
          <h2 className="text-sm font-bold text-white">Backup</h2>
          <p className="text-xs text-zinc-400 mt-1">
            Your data is saved only in this browser. Clearing the browser&apos;s data deletes it, so
            keep a backup. You can also use one to move to another device.
          </p>
        </div>
        <div className="divide-y divide-zinc-800/70 border-t border-zinc-800/70">
          <button onClick={onExportBackup} className={ROW}>
            <Download size={17} className="text-emerald-400" />
            <span>
              <span className="block text-sm font-medium text-white">Download backup</span>
              <span className="block text-xs text-zinc-400 mt-0.5">
                Last backup: {lastBackupDate ? dayLabel(lastBackupDate) : "never"}
              </span>
            </span>
          </button>
          <button onClick={() => fileRef.current?.click()} className={ROW}>
            <Upload size={17} className="text-emerald-400" />
            <span className="text-sm font-medium text-white">Restore from backup</span>
          </button>
          <input
            ref={fileRef}
            type="file"
            accept=".json,application/json"
            aria-label="Backup file"
            className="hidden"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (!file) return;
              setMessage(null);
              setPending({ name: file.name, json: await file.text() });
            }}
          />
          {pending && (
            <div className="p-4 space-y-3">
              <p className="text-sm text-zinc-200 break-words">
                Replace everything in the app with {pending.name}?
              </p>
              <div className="flex gap-2">
                <button
                  onClick={restore}
                  className="btn-tap flex-1 h-11 rounded-xl bg-emerald-500 text-zinc-950 text-sm font-bold"
                >
                  Replace
                </button>
                <button
                  onClick={() => setPending(null)}
                  className="btn-tap flex-1 h-11 rounded-xl bg-zinc-800 text-zinc-200 text-sm font-semibold"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>
      </section>

      <section className="surface-card divide-y divide-zinc-800/70 overflow-hidden">
        <button onClick={onExportPDF} className={ROW}>
          <FileText size={17} className="text-emerald-400" />
          <span className="text-sm font-medium text-white">Export PDF statement</span>
        </button>
        {confirmReset ? (
          <div className="p-4 space-y-3">
            <p className="text-sm text-zinc-200">
              Delete all transactions, balances and rules? Only a backup can bring them back.
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => {
                  onReset();
                  setConfirmReset(false);
                  setMessage({ ok: true, text: "All data deleted" });
                }}
                className="btn-tap flex-1 h-11 rounded-xl bg-red-500 text-white text-sm font-bold"
              >
                Delete all
              </button>
              <button
                onClick={() => setConfirmReset(false)}
                className="btn-tap flex-1 h-11 rounded-xl bg-zinc-800 text-zinc-200 text-sm font-semibold"
              >
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <button onClick={() => setConfirmReset(true)} className={ROW}>
            <RefreshCw size={17} className="text-red-400" />
            <span className="text-sm font-medium text-red-400">Reset all data</span>
          </button>
        )}
      </section>
    </div>
  );
}
