"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { AutoRule, BucketKey } from "@/types";
import { formatINR } from "@/utils/currency";
import { getDueDates } from "@/utils/finance";
import { Segmented } from "@/components/ui/Segmented";
import { Sheet } from "@/components/ui/Sheet";

interface BillsProps {
  rules: AutoRule[];
  needsBalance: number;
  onAdd: (rule: Omit<AutoRule, "id">) => void;
  onUpdate: (id: string, updates: Partial<AutoRule>) => void;
  onDelete: (id: string) => void;
}

const FREQUENCIES = [
  { id: "monthly", label: "Every month" },
  { id: "daily", label: "Every day" },
] as const;

const POCKETS = [
  { id: "needs", label: "Needs" },
  { id: "spend", label: "Spend" },
  { id: "savings", label: "Vault" },
] as const;

function dueLabel(rule: AutoRule, next?: Date): string {
  if (!rule.enabled) return "Paused";
  if (rule.frequency === "daily") return "Every day";
  if (!next) return "";
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const days = Math.round((next.getTime() - today.getTime()) / 86400000);
  const date = next.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
  return days === 1 ? `Due tomorrow, ${date}` : `Due in ${days} days, ${date}`;
}

export function Bills({ rules, needsBalance, onAdd, onUpdate, onDelete }: BillsProps) {
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<AutoRule | null>(null);
  const [name, setName] = useState("");
  const [amount, setAmount] = useState("");
  const [frequency, setFrequency] = useState<AutoRule["frequency"]>("monthly");
  const [dayOfMonth, setDayOfMonth] = useState("1");
  const [bucket, setBucket] = useState<BucketKey>("needs");
  const [confirming, setConfirming] = useState(false);

  const bills = rules
    .map((rule) => ({ rule, next: getDueDates(rule, 31)[0] as Date | undefined }))
    .sort((a, b) => (a.next?.getTime() ?? Infinity) - (b.next?.getTime() ?? Infinity));
  const dueSoon = (list: AutoRule[]) =>
    list.reduce((sum, r) => sum + r.amount * getDueDates(r, 30).length, 0);
  const total = dueSoon(rules);
  const needsDue = dueSoon(rules.filter((r) => r.bucket === "needs"));
  const short = needsDue - Math.max(0, needsBalance);
  const value = parseFloat(amount) || 0;

  const openSheet = (rule?: AutoRule) => {
    setEditing(rule ?? null);
    setName(rule?.name ?? "");
    setAmount(rule ? String(rule.amount) : "");
    setFrequency(rule?.frequency ?? "monthly");
    setDayOfMonth(String(rule?.dayOfMonth ?? 1));
    setBucket(rule?.bucket ?? "needs");
    setConfirming(false);
    setOpen(true);
  };

  const save = () => {
    if (!name.trim() || value <= 0) return;
    const fields = {
      name: name.trim(),
      amount: value,
      frequency,
      dayOfMonth:
        frequency === "monthly"
          ? Math.min(31, Math.max(1, parseInt(dayOfMonth) || 1))
          : undefined,
      bucket,
    };
    if (editing) onUpdate(editing.id, fields);
    else onAdd({ ...fields, enabled: true });
    setOpen(false);
  };

  return (
    <section className="surface-card overflow-hidden">
      <div className="px-5 pt-5 pb-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-white">Regular bills</h2>
          <button
            onClick={() => openSheet()}
            className="btn-tap flex items-center gap-1 text-xs font-semibold text-emerald-400"
          >
            <Plus size={14} />
            Add bill
          </button>
        </div>
        {total > 0 ? (
          <>
            <div className="text-2xl font-bold text-white tabular-nums mt-2">
              {formatINR(total)}
              <span className="text-xs font-normal text-zinc-400"> due in the next 30 days</span>
            </div>
            {needsDue > 0 && (
              <p
                className={`text-xs mt-1 tabular-nums ${
                  short > 0 ? "text-amber-300" : "text-zinc-400"
                }`}
              >
                {short > 0
                  ? `Needs is ${formatINR(short)} short for its bills`
                  : "Needs has enough for its bills"}
              </p>
            )}
          </>
        ) : (
          <p className="text-xs text-zinc-400 mt-2">
            Add rent, Wi-Fi or travel once, and it&apos;s deducted automatically on its day.
          </p>
        )}
      </div>

      {bills.length > 0 && (
        <div className="divide-y divide-zinc-800/70 border-t border-zinc-800/70">
          {bills.map(({ rule, next }) => (
            <button
              key={rule.id}
              onClick={() => openSheet(rule)}
              className={`w-full px-5 py-3.5 flex items-center justify-between gap-3 text-left transition-colors hover:bg-zinc-800/40 ${
                rule.enabled ? "" : "opacity-60"
              }`}
            >
              <span className="min-w-0">
                <span className="block text-sm font-medium text-white truncate">{rule.name}</span>
                <span className="block text-xs text-zinc-400 mt-0.5">{dueLabel(rule, next)}</span>
              </span>
              <span className="text-sm font-semibold text-white tabular-nums flex-shrink-0">
                {formatINR(rule.amount)}
              </span>
            </button>
          ))}
        </div>
      )}

      <Sheet open={open} title={editing ? "Edit bill" : "Add bill"} onClose={() => setOpen(false)}>
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            save();
          }}
        >
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Name, like Rent"
            aria-label="Bill name"
            className="field"
          />
          <input
            type="number"
            inputMode="decimal"
            step="any"
            min={0}
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="₹ Amount"
            aria-label="Bill amount"
            className="field tabular-nums"
          />
          <Segmented label="How often" options={FREQUENCIES} value={frequency} onChange={setFrequency} />
          {frequency === "monthly" && (
            <label className="flex items-center justify-between gap-3">
              <span className="text-sm text-zinc-300">Day of the month</span>
              <input
                type="number"
                inputMode="numeric"
                min={1}
                max={31}
                value={dayOfMonth}
                onChange={(e) => setDayOfMonth(e.target.value)}
                className="field tabular-nums text-center"
                style={{ width: 80 }}
              />
            </label>
          )}
          <div className="space-y-1.5">
            <span className="text-xs text-zinc-400">Pay from</span>
            <Segmented label="Pay from" options={POCKETS} value={bucket} onChange={setBucket} />
          </div>
          <button
            type="submit"
            disabled={!name.trim() || value <= 0}
            className="btn-tap w-full h-12 rounded-xl bg-emerald-500 disabled:opacity-40 text-zinc-950 text-sm font-bold"
          >
            {editing ? "Save changes" : "Add bill"}
          </button>
          {editing && (
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  onUpdate(editing.id, { enabled: !editing.enabled });
                  setOpen(false);
                }}
                className="btn-tap flex-1 h-11 rounded-xl bg-zinc-800 text-zinc-100 text-sm font-semibold"
              >
                {editing.enabled ? "Pause" : "Resume"}
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!confirming) return setConfirming(true);
                  onDelete(editing.id);
                  setOpen(false);
                }}
                className={`btn-tap flex-1 h-11 rounded-xl text-sm font-semibold ${
                  confirming ? "bg-red-500 text-white" : "bg-zinc-800 text-red-400"
                }`}
              >
                {confirming ? "Tap again to delete" : "Delete"}
              </button>
            </div>
          )}
        </form>
      </Sheet>
    </section>
  );
}
