"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { WalletState } from "@/types";
import { formatINR } from "@/utils/currency";
import { getCategoryLimits, getMonthlyHistory } from "@/utils/finance";
import { Sheet } from "@/components/ui/Sheet";
import { EXPENSE_CATEGORIES, shortCategory } from "@/components/transactions/categories";

interface CategoryLimitsProps {
  state: WalletState;
  onSetLimit: (category: string, limit: number) => void;
}

export function CategoryLimits({ state, onSetLimit }: CategoryLimitsProps) {
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [category, setCategory] = useState("");
  const [amount, setAmount] = useState("");

  const limits = getCategoryLimits(state);
  const available = EXPENSE_CATEGORIES.filter((c) => !limits.some((l) => l.category === c));
  const lastMonth = getMonthlyHistory(state).slice(-2, -1)[0];
  const lastSpent = lastMonth?.categories.find((c) => c.category === category)?.amount ?? 0;
  const value = parseFloat(amount) || 0;

  const openSheet = (existing?: { category: string; limit: number }) => {
    setEditing(!!existing);
    setCategory(existing?.category ?? available[0]);
    setAmount(existing ? String(existing.limit) : "");
    setOpen(true);
  };

  return (
    <section className="surface-card overflow-hidden">
      <div className="flex items-center justify-between px-5 pt-5 pb-3">
        <h2 className="text-sm font-bold text-white">Monthly limits</h2>
        {available.length > 0 && (
          <button
            onClick={() => openSheet()}
            className="btn-tap flex items-center gap-1 text-xs font-semibold text-emerald-400"
          >
            <Plus size={14} />
            Add limit
          </button>
        )}
      </div>

      {limits.length === 0 ? (
        <p className="px-5 pb-5 text-xs text-zinc-400">
          Cap what you spend on food, shopping or anything else. You&apos;ll be warned before you go
          over.
        </p>
      ) : (
        <div className="divide-y divide-zinc-800/70 border-t border-zinc-800/70">
          {limits.map((l) => {
            const left = l.limit - l.spent;
            const ratio = l.spent / l.limit;
            return (
              <button
                key={l.category}
                onClick={() => openSheet(l)}
                className="w-full px-5 py-3.5 text-left space-y-2 transition-colors hover:bg-zinc-800/40"
              >
                <span className="flex items-center justify-between gap-2 text-sm">
                  <span className="font-medium text-white">{shortCategory(l.category)}</span>
                  <span
                    className={`font-semibold tabular-nums ${
                      left < 0 ? "text-red-400" : ratio >= 0.8 ? "text-amber-300" : "text-white"
                    }`}
                  >
                    {formatINR(left)} {left < 0 ? "over" : "left"}
                  </span>
                </span>
                <span className="block h-2 rounded-full bg-zinc-800 overflow-hidden">
                  <span
                    className={`block h-full rounded-full ${
                      left < 0 ? "bg-red-500" : ratio >= 0.8 ? "bg-amber-500" : "bg-emerald-500"
                    }`}
                    style={{ width: `${Math.min(100, ratio * 100)}%` }}
                  />
                </span>
                <span className="block text-xs text-zinc-400 tabular-nums">
                  {formatINR(l.spent)} of {formatINR(l.limit)}
                </span>
              </button>
            );
          })}
        </div>
      )}

      <Sheet
        open={open}
        title={editing ? `${shortCategory(category)} limit` : "Add monthly limit"}
        onClose={() => setOpen(false)}
      >
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (value <= 0) return;
            onSetLimit(category, value);
            setOpen(false);
          }}
        >
          {!editing && (
            <div className="flex flex-wrap gap-2">
              {available.map((c) => (
                <button
                  key={c}
                  type="button"
                  aria-pressed={category === c}
                  onClick={() => setCategory(c)}
                  className={`btn-tap px-3 py-2 rounded-xl text-xs font-medium border transition-colors ${
                    category === c
                      ? "bg-emerald-500/15 border-emerald-500/50 text-emerald-300"
                      : "border-zinc-800 text-zinc-300"
                  }`}
                >
                  {shortCategory(c)}
                </button>
              ))}
            </div>
          )}
          <input
            type="number"
            inputMode="decimal"
            step="any"
            min={0}
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="₹ Limit per month"
            aria-label="Limit per month"
            className="field tabular-nums"
          />
          {lastSpent > 0 && (
            <p className="text-xs text-zinc-400 tabular-nums">
              You spent {formatINR(lastSpent)} on this last month.
            </p>
          )}
          <button
            type="submit"
            disabled={value <= 0}
            className="btn-tap w-full h-12 rounded-xl bg-emerald-500 disabled:opacity-40 text-zinc-950 text-sm font-bold"
          >
            Save limit
          </button>
          {editing && (
            <button
              type="button"
              onClick={() => {
                onSetLimit(category, 0);
                setOpen(false);
              }}
              className="btn-tap w-full h-11 text-sm font-semibold text-red-400"
            >
              Remove limit
            </button>
          )}
        </form>
      </Sheet>
    </section>
  );
}
