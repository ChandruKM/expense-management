"use client";

import { useState } from "react";
import { CalendarDays } from "lucide-react";
import { formatINR } from "@/utils/currency";
import { Budget, getBudgetForDays } from "@/utils/finance";

interface BudgetPlannerProps {
  budget: Budget;
  spendBalance: number;
}

const DAY_PRESETS = [1, 2, 5, 10, 15];

export function BudgetPlanner({ budget, spendBalance }: BudgetPlannerProps) {
  const [customDays, setCustomDays] = useState("");
  const custom = Math.min(365, Math.floor(Number(customDays)) || 0);
  const customBudget = custom > 0 ? getBudgetForDays(budget, custom) : null;

  return (
    <section className="surface-card p-4 space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-sm font-bold text-white flex items-center gap-1.5">
          <CalendarDays size={14} className="text-emerald-400" />
          Budget ahead
        </span>
        <span className="text-xs text-zinc-400 tabular-nums">
          {formatINR(budget.spendable)} to spend
        </span>
      </div>

      <div className="grid grid-cols-5 divide-x divide-zinc-800/70 text-center">
        {DAY_PRESETS.map((days) => (
          <div key={days} className="px-1">
            <div className="text-[11px] text-zinc-500">
              {days} {days === 1 ? "day" : "days"}
            </div>
            <div className="text-xs font-bold text-white tabular-nums mt-0.5">
              {formatINR(getBudgetForDays(budget, days).total)}
            </div>
          </div>
        ))}
      </div>

      <div className="flex items-center gap-2.5 text-xs text-zinc-400">
        <input
          type="number"
          inputMode="numeric"
          min={1}
          max={365}
          value={customDays}
          onChange={(e) => setCustomDays(e.target.value)}
          placeholder="Days"
          aria-label="Custom number of days"
          className="w-20 bg-zinc-950 border border-zinc-800 text-white text-sm rounded-xl px-3 py-2 outline-none placeholder:text-zinc-600 tabular-nums"
        />
        {customBudget ? (
          <span className="tabular-nums">
            <strong className="text-white font-semibold">{formatINR(customBudget.total)}</strong>{" "}
            for {custom} {custom === 1 ? "day" : "days"}, {formatINR(customBudget.perDay)} a day
          </span>
        ) : (
          <span>Check any number of days</span>
        )}
      </div>

      {spendBalance < 0 && (
        <p className="text-[11px] text-amber-300 tabular-nums">
          Spend is {formatINR(spendBalance)} below zero. Withdraw from the Vault or re-split your
          balance in Plan.
        </p>
      )}
    </section>
  );
}
