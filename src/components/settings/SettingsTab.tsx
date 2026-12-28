"use client";

import { useRef, useState } from "react";
import { Download, FileText, RefreshCw, Trash2, Upload } from "lucide-react";
import { dayLabel } from "@/utils/currency";
import { Theme, applyTheme, currentTheme } from "@/utils/theme";
import { Segmented } from "@/components/ui/Segmented";

interface SettingsTabProps {
  lastBackupDate?: string;
  onExportPDF: () => void;
  onExportBackup: () => void;
  onImportBackup: (json: string) => boolean;
  onClear: () => void;
  onReset: () => void;
}

const FRESH_STARTS = [
  {
    id: "clear",
    Icon: Trash2,
    title: "Delete all transactions",
    detail: "Balance and savings go to ₹0. Bills, budgets and target stay.",
    question: "Delete every transaction and set balance and savings to ₹0?",
    action: "Delete transactions",
  },
  {
    id: "reset",
    Icon: RefreshCw,
    title: "Reset the whole app",
    detail: "Everything goes, as if the app was just installed.",
    question: "Delete all transactions, balances, bills, budgets and settings?",
    action: "Reset app",
  },
] as const;

const THEMES = [
  { id: "light", label: "Light" },
  { id: "dark", label: "Dark" },
] as const;

const ROW = "w-full flex items-center gap-3 px-4 py-3.5 text-left transition-colors hover:bg-raised/60";

export function SettingsTab({
  lastBackupDate,
  onExportPDF,
  onExportBackup,
  onImportBackup,
  onClear,
  onReset,
}: SettingsTabProps) {
  const [theme, setTheme] = useState<Theme>(currentTheme);
  const fileRef = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<{ name: string; json: string } | null>(null);
  const [confirming, setConfirming] = useState<"clear" | "reset" | null>(null);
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
            message.ok ? "bg-good/10 text-good" : "bg-bad/10 text-bad"
          }`}
        >
          {message.text}
        </div>
      )}

      <section className="surface-card p-4 space-y-3">
        <h2 className="text-sm font-bold text-ink">Appearance</h2>
        <Segmented
          label="Appearance"
          options={THEMES}
          value={theme}
          onChange={(next) => {
            applyTheme(next);
            setTheme(next);
          }}
        />
      </section>

      <section className="surface-card overflow-hidden">
        <div className="px-4 pt-4 pb-3">
          <h2 className="text-sm font-bold text-ink">Backup</h2>
          <p className="text-xs text-muted mt-1">
            Your data is saved only in this browser. Clearing the browser&apos;s data deletes it, so
            keep a backup. You can also use one to move to another device.
          </p>
        </div>
        <div className="divide-y divide-line border-t border-line">
          <button onClick={onExportBackup} className={ROW}>
            <Download size={17} className="text-brand" />
            <span>
              <span className="block text-sm font-medium text-ink">Download backup</span>
              <span className="block text-xs text-muted mt-0.5">
                Last backup: {lastBackupDate ? dayLabel(lastBackupDate) : "never"}
              </span>
            </span>
          </button>
          <button onClick={() => fileRef.current?.click()} className={ROW}>
            <Upload size={17} className="text-brand" />
            <span className="text-sm font-medium text-ink">Restore from backup</span>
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
              <p className="text-sm text-soft break-words">
                Replace everything in the app with {pending.name}?
              </p>
              <div className="flex gap-2">
                <button
                  onClick={restore}
                  className="btn-tap flex-1 h-11 rounded-xl btn-primary text-sm"
                >
                  Replace
                </button>
                <button
                  onClick={() => setPending(null)}
                  className="btn-tap flex-1 h-11 rounded-xl bg-raised text-soft text-sm font-semibold"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>
      </section>

      <section className="surface-card overflow-hidden">
        <button onClick={onExportPDF} className={ROW}>
          <FileText size={17} className="text-brand" />
          <span className="text-sm font-medium text-ink">Export PDF statement</span>
        </button>
      </section>

      <section className="surface-card overflow-hidden">
        <h2 className="text-sm font-bold text-ink px-4 pt-4 pb-3">Start fresh</h2>
        <div className="divide-y divide-line border-t border-line">
          {FRESH_STARTS.map(({ id, Icon, title, detail, question, action }) =>
            confirming === id ? (
              <div key={id} className="p-4 space-y-3">
                <p className="text-sm text-soft">{question}</p>
                <div className="flex gap-2">
                  <button
                    onClick={() => {
                      (id === "clear" ? onClear : onReset)();
                      setConfirming(null);
                      setMessage(null);
                    }}
                    className="btn-tap flex-1 h-11 rounded-xl bg-danger text-white text-sm font-bold"
                  >
                    {action}
                  </button>
                  <button
                    onClick={() => setConfirming(null)}
                    className="btn-tap flex-1 h-11 rounded-xl bg-raised text-soft text-sm font-semibold"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <button key={id} onClick={() => setConfirming(id)} className={ROW}>
                <Icon size={17} className="text-bad flex-shrink-0" />
                <span>
                  <span className="block text-sm font-medium text-bad">{title}</span>
                  <span className="block text-xs text-muted mt-0.5">{detail}</span>
                </span>
              </button>
            )
          )}
        </div>
      </section>
    </div>
  );
}
