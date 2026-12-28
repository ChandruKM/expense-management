"use client";

import { useMemo, useState } from "react";
import { WalletState } from "@/types";
import { formatBalance, formatINR, formatINRSigned, monthLabel } from "@/utils/currency";
import { getMonthlyHistory } from "@/utils/finance";
import { MonthSwitcher } from "@/components/ui/MonthSwitcher";
import { CategoryBreakdown } from "./CategoryBreakdown";

// Checked as a colour-blind-safe pair on this dark surface
const INCOME = "#00a888";
const EXPENSES = "#e76624";

export function StatsTab({ state }: { state: WalletState }) {
  const history = useMemo(() => getMonthlyHistory(state), [state]);
  const [key, setKey] = useState(history[history.length - 1].month);

  const index = Math.max(0, history.findIndex((m) => m.month === key));
  const month = history[index];
  const previous = history[index - 1];
  const start = Math.max(0, Math.min(index - 2, history.length - 6));
  const visible = history.slice(start, start + 6);
  const max = Math.max(1, ...visible.flatMap((m) => [m.income, m.expenses]));
  const isCurrent = index === history.length - 1;

  const signed = (n: number) => (n === 0 ? formatINR(0) : formatINRSigned(n));
  const rows = [
    { label: "Carried over", value: formatBalance(month.opening), color: "text-white" },
    { label: "Income", value: signed(month.income), color: "text-emerald-400" },
    { label: "Expenses", value: signed(-month.expenses), color: "text-rose-400" },
  ];
  const comparisons = previous
    ? [
        { label: "Spending", diff: month.expenses - previous.expenses, goodWhenUp: false },
        { label: "Balance", diff: month.closing - previous.closing, goodWhenUp: true },
      ]
    : [];

  return (
    <div className="space-y-4">
      <div className="lg:max-w-sm">
        <MonthSwitcher months={history.map((m) => m.month)} value={month.month} onChange={setKey} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2 lg:items-start">
        <div className="space-y-4 min-w-0">
          <section className="surface-card p-5 space-y-3">
            <dl className="space-y-2.5">
              {rows.map((r) => (
                <div key={r.label} className="flex items-center justify-between text-sm">
                  <dt className="text-zinc-400">{r.label}</dt>
                  <dd className={`font-semibold tabular-nums ${r.color}`}>{r.value}</dd>
                </div>
              ))}
            </dl>
            <div className="flex items-center justify-between pt-3 border-t border-zinc-800">
              <span className="text-sm font-bold text-white">
                {isCurrent ? "Total now" : "Total at month end"}
              </span>
              <span
                className={`text-xl font-extrabold tabular-nums ${
                  month.closing < 0 ? "text-red-400" : "text-white"
                }`}
              >
                {formatBalance(month.closing)}
              </span>
            </div>
            <p className="text-xs text-zinc-400 tabular-nums">
              {month.net >= 0
                ? `You kept ${formatINR(month.net)}${
                    month.income > 0
                      ? `, ${Math.round((month.net / month.income) * 100)}% of your income`
                      : ""
                  }.`
                : `You spent ${formatINR(month.net)} more than you earned.`}
            </p>
          </section>

          <section className="surface-card p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-white">Month by month</h2>
              <div className="flex items-center gap-3 text-xs text-zinc-400">
                {[
                  { label: "Income", color: INCOME },
                  { label: "Expenses", color: EXPENSES },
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
                const active = m.month === month.month;
                const text = `${monthLabel(m.month, true)}: income ${formatINR(m.income)}, expenses ${formatINR(m.expenses)}`;
                return (
                  <button
                    key={m.month}
                    onClick={() => setKey(m.month)}
                    aria-pressed={active}
                    aria-label={text}
                    title={text}
                    className="btn-tap flex-1 min-w-0"
                  >
                    <span
                      className={`h-32 flex items-end justify-center gap-0.5 border-b border-zinc-700 transition-opacity ${
                        active ? "" : "opacity-50"
                      }`}
                    >
                      {[
                        { value: m.income, color: INCOME },
                        { value: m.expenses, color: EXPENSES },
                      ].map((bar) => (
                        <span
                          key={bar.color}
                          className="w-4 rounded-t"
                          style={{
                            backgroundColor: bar.color,
                            height: `${(bar.value / max) * 100}%`,
                          }}
                        />
                      ))}
                    </span>
                    <span
                      className={`inline-block mt-2 px-2 py-0.5 rounded-full text-xs font-semibold ${
                        active ? "bg-zinc-800 text-white" : "text-zinc-400"
                      }`}
                    >
                      {monthLabel(m.month)}
                    </span>
                  </button>
                );
              })}
            </div>
            {previous && (
              <dl className="pt-3 border-t border-zinc-800 space-y-2">
                {comparisons.map(({ label, diff, goodWhenUp }) => (
                  <div key={label} className="flex items-center justify-between text-sm">
                    <dt className="text-zinc-400">
                      {label} vs {monthLabel(previous.month)}
                    </dt>
                    <dd
                      className={`font-semibold tabular-nums ${
                        diff === 0
                          ? "text-zinc-400"
                          : diff > 0 === goodWhenUp
                          ? "text-emerald-400"
                          : "text-rose-400"
                      }`}
                    >
                      {diff === 0 ? "Same" : formatINRSigned(diff)}
                    </dd>
                  </div>
                ))}
              </dl>
            )}
          </section>
        </div>

        <section className="surface-card p-5 space-y-5 min-w-0">
          <h2 className="text-sm font-bold text-white">Spending by category</h2>
          <CategoryBreakdown month={month} />
        </section>
      </div>
    </div>
  );
}
