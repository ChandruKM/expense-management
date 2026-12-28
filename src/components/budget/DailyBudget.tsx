"use client";

import { useState } from "react";
import { formatBalance, formatINR } from "@/utils/currency";
import { Budget } from "@/utils/finance";

interface DailyBudgetProps {
  budget: Budget;
  balance: number;
  savings: number;
  plannedDays: number | null;
  onSetDays: (days: number) => void; // 0 = until month end
}

export function DailyBudget({ budget, balance, savings, plannedDays, onSetDays }: DailyBudgetProps) {
  const [days, setDays] = useState(plannedDays ? String(plannedDays) : "");
  const { dailyLimit, remainingDays, billsDue, spentToday } = budget;

  const rows = [
    { label: "Total balance", value: formatBalance(balance + savings) },
    savings > 0 && { label: "In savings", value: `-${formatINR(savings)}` },
    spentToday > 0 && { label: "Already spent today", value: `+${formatINR(spentToday)}` },
    billsDue > 0 && { label: "Bills due in these days", value: `-${formatINR(billsDue)}` },
  ].filter((r): r is { label: string; value: string } => Boolean(r));

  return (
    <section className="surface-card p-5 space-y-4">
      <div>
        <h2 className="text-sm text-muted">Today&apos;s limit</h2>
        <div className="flex items-baseline gap-2 mt-1">
          <span className="text-3xl font-extrabold tracking-tight text-ink tabular-nums">
            {formatINR(dailyLimit)}
          </span>
          <span className="text-sm text-muted">
            a day for {remainingDays} {remainingDays === 1 ? "day" : "days"}
          </span>
        </div>
      </div>

      <dl className="space-y-2 text-sm">
        {rows.map((r) => (
          <div key={r.label} className="flex items-center justify-between">
            <dt className="text-muted">{r.label}</dt>
            <dd className="font-semibold text-ink tabular-nums">{r.value}</dd>
          </div>
        ))}
      </dl>

      <label className="flex items-center gap-3 pt-4 border-t border-line">
        <input
          type="number"
          inputMode="numeric"
          min={1}
          max={365}
          value={days}
          onChange={(e) => {
            setDays(e.target.value);
            onSetDays(Number(e.target.value));
          }}
          placeholder="Days"
          className="field tabular-nums flex-shrink-0"
          style={{ width: 84 }}
        />
        <span>
          <span className="block text-sm font-medium text-ink">Days this money must last</span>
          <span className="block text-xs text-muted mt-0.5">Empty means until month end</span>
        </span>
      </label>
    </section>
  );
}
