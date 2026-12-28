"use client";

import { formatBalance, formatINR, formatINRSigned, monthLabel } from "@/utils/currency";
import { Budget, MonthSummary } from "@/utils/finance";

interface MonthOverviewProps {
  month: MonthSummary;
  budget: Budget;
  onSetTarget: () => void;
}

export function MonthOverview({ month, budget, onSetTarget }: MonthOverviewProps) {
  const { opening, income, expenses, net } = month;
  const { target, protectedAmount, held } = budget;
  const progress = target > 0 ? Math.min(100, (protectedAmount / target) * 100) : 0;

  const rows = [
    {
      label: "Previous savings",
      value: formatBalance(opening),
      color: opening < 0 ? "text-red-400" : "text-white",
    },
    {
      label: "Income",
      value: `${income > 0 ? "+" : ""}${formatINR(income)}`,
      color: "text-emerald-400",
    },
    {
      label: "Expenses",
      value: `${expenses > 0 ? "-" : ""}${formatINR(expenses)}`,
      color: "text-rose-400",
    },
    {
      label: "Saved this month",
      value: `${net === 0 ? formatINR(0) : formatINRSigned(net)}${
        income > 0 && net > 0 ? ` (${Math.round((net / income) * 100)}%)` : ""
      }`,
      color: net < 0 ? "text-rose-400" : "text-white",
    },
  ];

  return (
    <section className="surface-card p-5 space-y-4">
      <h2 className="text-sm font-bold text-white">{monthLabel(month.month, true)}</h2>
      <dl className="space-y-2.5">
        {rows.map((r) => (
          <div key={r.label} className="flex items-center justify-between text-sm">
            <dt className="text-zinc-400">{r.label}</dt>
            <dd className={`font-semibold tabular-nums ${r.color}`}>{r.value}</dd>
          </div>
        ))}
      </dl>

      <div className="pt-4 border-t border-zinc-800 space-y-2">
        {target > 0 ? (
          <>
            <div className="flex items-center justify-between text-sm">
              <span className="text-zinc-400">Savings target</span>
              <span className="text-zinc-400 tabular-nums">
                <strong className="text-white font-semibold">{formatINR(protectedAmount)}</strong> of{" "}
                {formatINR(target)}
              </span>
            </div>
            <div
              role="progressbar"
              aria-label="Savings target"
              aria-valuenow={Math.round(progress)}
              aria-valuemin={0}
              aria-valuemax={100}
              className="h-2 rounded-full bg-violet-500/20 overflow-hidden"
            >
              <div
                className="h-full rounded-full bg-violet-500 transition-all duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>
            <p className="text-xs text-zinc-400 tabular-nums">
              {formatINR(protectedAmount)} protected
              {held > 0 && `, including ${formatINR(held)} held back from Spend`}
            </p>
          </>
        ) : (
          <button onClick={onSetTarget} className="btn-tap text-sm font-semibold text-emerald-400">
            Set a savings target
          </button>
        )}
      </div>
    </section>
  );
}
