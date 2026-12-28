"use client";

import { useState } from "react";
import { formatBalance, formatINR } from "@/utils/currency";
import { Budget, getBudgetForDays } from "@/utils/finance";

interface DailyBudgetProps {
  budget: Budget;
  balance: number;
}

const DAY_PRESETS = [1, 2, 5, 10, 15];

export function DailyBudget({ budget, balance }: DailyBudgetProps) {
  const [days, setDays] = useState("");
  const { dailyLimit, remainingDays, billsDue, held, spentToday } = budget;
  const custom = Math.min(365, Math.floor(Number(days)) || 0);
  const result = custom > 0 ? getBudgetForDays(budget, custom) : null;

  const rows = [
    { label: "Balance now", value: formatBalance(balance) },
    spentToday > 0 && { label: "Already spent today", value: `+${formatINR(spentToday)}` },
    billsDue > 0 && { label: "Bills still due this month", value: `-${formatINR(billsDue)}` },
    held > 0 && { label: "Kept for your savings target", value: `-${formatINR(held)}` },
  ].filter((r): r is { label: string; value: string } => Boolean(r));

  return (
    <section className="surface-card p-5 space-y-4">
      <div>
        <h2 className="text-sm text-zinc-400">Today&apos;s limit</h2>
        <div className="flex items-baseline gap-2 mt-1">
          <span className="text-3xl font-extrabold tracking-tight text-white tabular-nums">
            {formatINR(dailyLimit)}
          </span>
          <span className="text-sm text-zinc-400">
            a day for {remainingDays} {remainingDays === 1 ? "day" : "days"}
          </span>
        </div>
      </div>

      <dl className="space-y-2 text-sm">
        {rows.map((r) => (
          <div key={r.label} className="flex items-center justify-between">
            <dt className="text-zinc-400">{r.label}</dt>
            <dd className="font-semibold text-white tabular-nums">{r.value}</dd>
          </div>
        ))}
      </dl>

      <div className="grid grid-cols-5 divide-x divide-zinc-800 text-center pt-4 border-t border-zinc-800">
        {DAY_PRESETS.map((n) => (
          <div key={n} className="px-1 min-w-0">
            <div className="text-xs text-zinc-400">
              {n} {n === 1 ? "day" : "days"}
            </div>
            <div className="text-xs font-bold text-white tabular-nums mt-1">
              {formatINR(getBudgetForDays(budget, n).total)}
            </div>
          </div>
        ))}
      </div>

      <div className="flex items-center gap-3 text-sm text-zinc-400">
        <input
          type="number"
          inputMode="numeric"
          min={1}
          max={365}
          value={days}
          onChange={(e) => setDays(e.target.value)}
          placeholder="Days"
          aria-label="Custom number of days"
          className="field tabular-nums"
          style={{ width: 84 }}
        />
        {result ? (
          <span className="tabular-nums">
            <strong className="text-white font-semibold">{formatINR(result.total)}</strong>, or{" "}
            {formatINR(result.perDay)} a day
          </span>
        ) : (
          <span>Check any number of days</span>
        )}
      </div>
    </section>
  );
}
