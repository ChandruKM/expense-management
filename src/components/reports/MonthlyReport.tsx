"use client";

import { useMemo, useState } from "react";
import { WalletState } from "@/types";
import {
  formatBalance,
  formatINR,
  formatINRSigned,
  monthLabel,
  parseISODate,
} from "@/utils/currency";
import { shortCategory } from "@/components/transactions/categories";
import { getMonthlyHistory } from "@/utils/finance";

interface MonthlyReportProps {
  state: WalletState;
}

// Validated as a colour-blind-safe pair on this dark surface
const SPENT = "#f43f5e";
const SAVED = "#8b5cf6";

export function MonthlyReport({ state }: MonthlyReportProps) {
  const history = useMemo(() => getMonthlyHistory(state), [state]);
  const [selectedKey, setSelectedKey] = useState<string | null>(null);

  const found = history.findIndex((m) => m.month === selectedKey);
  const index = found === -1 ? history.length - 1 : found;
  const selected = history[index];
  const previous = index > 0 ? history[index - 1] : null;

  const start = Math.max(0, Math.min(index - 2, history.length - 6));
  const visible = history.slice(start, start + 6);
  const max = Math.max(1, ...visible.flatMap((m) => [m.expenses, m.closing]));
  const maxCategory = selected.categories[0]?.amount ?? 1;

  const totals = [
    { label: "Previous savings", value: formatBalance(selected.opening), color: selected.opening < 0 ? "text-red-400" : "text-white" },
    { label: "Income", value: `${selected.income > 0 ? "+" : ""}${formatINR(selected.income)}`, color: "text-emerald-400" },
    { label: "Expenses", value: `${selected.expenses > 0 ? "-" : ""}${formatINR(selected.expenses)}`, color: "text-rose-400" },
    { label: "Savings at month end", value: formatBalance(selected.closing), color: selected.closing < 0 ? "text-red-400" : "text-white" },
  ];
  const isLatest = index === history.length - 1;
  if (isLatest) totals[3].label = "Savings now";

  const comparisons = previous
    ? [
        { label: "Spending", diff: selected.expenses - previous.expenses, goodWhenUp: false },
        { label: "Savings", diff: selected.closing - previous.closing, goodWhenUp: true },
      ]
    : [];

  return (
    <div className="space-y-4 lg:grid lg:grid-cols-2 lg:gap-4 lg:space-y-0 lg:items-start">
      {/* Spending vs savings, tap a month for its details */}
      <section className="surface-card p-5 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-white">Spending and savings</h2>
          <div className="flex items-center gap-3 text-[11px] text-zinc-400">
            {[
              { label: "Spent", color: SPENT },
              { label: "Savings", color: SAVED },
            ].map((l) => (
              <span key={l.label} className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-sm" style={{ backgroundColor: l.color }} />
                {l.label}
              </span>
            ))}
          </div>
        </div>

        <div className="flex">
          {visible.map((m) => {
            const active = m.month === selected.month;
            return (
              <button
                key={m.month}
                onClick={() => setSelectedKey(m.month)}
                aria-pressed={active}
                aria-label={`${monthLabel(m.month, true)}: spent ${formatINR(m.expenses)}, savings ${formatBalance(m.closing)}`}
                title={`${monthLabel(m.month, true)}: spent ${formatINR(m.expenses)}, savings ${formatBalance(m.closing)}`}
                className="btn-tap flex-1 min-w-0"
              >
                <div
                  className={`h-28 flex items-end justify-center gap-0.5 border-b border-zinc-700 transition-opacity ${
                    active ? "" : "opacity-50"
                  }`}
                >
                  {[
                    { value: m.expenses, color: SPENT },
                    { value: m.closing, color: SAVED },
                  ].map((bar) => (
                    <div
                      key={bar.color}
                      className="w-3.5 rounded-t"
                      style={{
                        backgroundColor: bar.color,
                        height: `${(Math.max(0, bar.value) / max) * 100}%`,
                      }}
                    />
                  ))}
                </div>
                <span
                  className={`inline-block mt-2 px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                    active ? "bg-zinc-800 text-white" : "text-zinc-500"
                  }`}
                >
                  {monthLabel(m.month)}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Selected month */}
      <section className="surface-card p-4 space-y-3">
        <h3 className="text-sm font-bold text-white">{monthLabel(selected.month, true)}</h3>
        <div className="grid grid-cols-2 gap-x-4 gap-y-3">
          {totals.map((t) => (
            <div key={t.label}>
              <div className="text-[11px] font-medium text-zinc-400">{t.label}</div>
              <div className={`text-base font-bold tabular-nums mt-0.5 ${t.color}`}>{t.value}</div>
            </div>
          ))}
        </div>
        {previous && (
          <div className="pt-3 border-t border-zinc-800/70 space-y-1.5">
            {comparisons.map(({ label, diff, goodWhenUp }) => (
              <div key={label} className="flex items-center justify-between text-xs">
                <span className="text-zinc-400">
                  {label} vs {monthLabel(previous.month)}
                </span>
                <span
                  className={`font-semibold tabular-nums ${
                    diff === 0
                      ? "text-zinc-400"
                      : diff > 0 === goodWhenUp
                      ? "text-emerald-400"
                      : "text-rose-400"
                  }`}
                >
                  {diff === 0 ? "Same" : formatINRSigned(diff)}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Category breakdown */}
      <section className="surface-card p-4 space-y-3">
        <h3 className="text-sm font-bold text-white">Expenses by category</h3>
        {selected.categories.length === 0 ? (
          <p className="text-xs text-zinc-500">No spending this month</p>
        ) : (
          selected.categories.map((c) => (
            <div key={c.category} className="space-y-1">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="text-zinc-300 truncate">{shortCategory(c.category)}</span>
                <span className="text-zinc-400 tabular-nums flex-shrink-0">
                  <strong className="text-white font-semibold">{formatINR(c.amount)}</strong> ·{" "}
                  {Math.round((c.amount / selected.expenses) * 100)}%
                </span>
              </div>
              <div
                className="h-1.5 rounded-r"
                style={{ backgroundColor: SPENT, width: `${(c.amount / maxCategory) * 100}%` }}
              />
            </div>
          ))
        )}
      </section>

      {/* Income records */}
      <section className="surface-card p-4">
        <h3 className="text-sm font-bold text-white">Income received</h3>
        {selected.incomes.length === 0 ? (
          <p className="text-xs text-zinc-500 mt-3">No income this month</p>
        ) : (
          <div className="divide-y divide-zinc-800/60 mt-1">
            {selected.incomes.map((t) => (
              <div key={t.id} className="flex items-center justify-between gap-3 py-2.5">
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-white truncate">{t.note}</div>
                  <div className="text-[11px] text-zinc-500 mt-0.5">
                    {t.note !== t.category && `${t.category} · `}
                    {parseISODate(t.date).toLocaleDateString("en-IN", {
                      day: "numeric",
                      month: "short",
                    })}
                  </div>
                </div>
                <span className="text-sm font-bold text-emerald-400 tabular-nums">
                  +{formatINR(t.amount)}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
