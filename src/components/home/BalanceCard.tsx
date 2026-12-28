"use client";

import { AlertTriangle } from "lucide-react";
import { formatBalance, formatINR } from "@/utils/currency";
import { Budget } from "@/utils/finance";

interface BalanceCardProps {
  balance: number;
  budget: Budget;
}

export function BalanceCard({ balance, budget }: BalanceCardProps) {
  const { dailyLimit, spendable, remainingDays, status, shortfall } = budget;

  return (
    <section className="surface-card p-5">
      <h2 className="text-sm text-zinc-400">Available balance</h2>
      <div
        className={`text-4xl font-bold tracking-tight tabular-nums mt-1 ${
          balance < 0 ? "text-red-400" : "text-white"
        }`}
      >
        {formatBalance(balance)}
      </div>
      <p className="text-xs text-zinc-400 mt-1.5">Your total savings, carried into next month</p>

      <div className="grid grid-cols-2 gap-4 mt-5 pt-4 border-t border-zinc-800">
        <div>
          <div className="text-xs text-zinc-400">Daily limit</div>
          <div className="text-xl font-bold text-emerald-400 tabular-nums mt-0.5">
            {formatINR(dailyLimit)}
          </div>
        </div>
        <div>
          <div className="text-xs text-zinc-400">
            Left to spend, {remainingDays} {remainingDays === 1 ? "day" : "days"}
          </div>
          <div className="text-xl font-bold text-white tabular-nums mt-0.5">
            {formatINR(spendable)}
          </div>
        </div>
      </div>

      {(status === "short" || status === "tight") && (
        <div
          role="alert"
          className={`mt-4 flex items-center gap-2 px-3 py-2.5 rounded-xl text-xs font-medium ${
            status === "short" ? "bg-red-500/10 text-red-300" : "bg-amber-500/10 text-amber-300"
          }`}
        >
          <AlertTriangle size={14} className="flex-shrink-0" />
          <span>
            {status === "short"
              ? `Savings are ${formatINR(shortfall)} below your target`
              : `Only ${formatINR(spendable)} left before you dip into your savings target`}
          </span>
        </div>
      )}
    </section>
  );
}
