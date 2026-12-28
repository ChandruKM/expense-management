"use client";

import { ReactNode } from "react";
import { AlertTriangle, ArrowDownLeft, ArrowUpRight, ChevronRight } from "lucide-react";
import { Transaction, WalletState } from "@/types";
import { formatBalance, formatINR, monthLabel } from "@/utils/currency";
import {
  FrequentExpense,
  dueLabel,
  getBudget,
  getDueDates,
  getFrequentExpenses,
  getMonthlyHistory,
} from "@/utils/finance";
import { Tab } from "@/components/layout/Navigation";
import { CategoryBreakdown } from "@/components/stats/CategoryBreakdown";
import { CategoryIcon } from "@/components/transactions/CategoryIcon";
import { TransactionRow } from "@/components/transactions/TransactionRow";
import { QuickAdd } from "./QuickAdd";
import { TodayCard } from "./TodayCard";

interface HomeTabProps {
  state: WalletState;
  onSelect: (tx: Transaction) => void;
  onAddIncome: () => void;
  onQuickAdd: (item: FrequentExpense) => void;
  onOpen: (tab: Tab) => void;
}

function Section({
  title,
  onMore,
  children,
}: {
  title: string;
  onMore: () => void;
  children: ReactNode;
}) {
  return (
    <section className="surface-card overflow-hidden">
      <div className="flex items-center justify-between px-4 pt-4 pb-2">
        <h2 className="text-sm font-bold text-white">{title}</h2>
        <button onClick={onMore} className="btn-tap text-xs font-semibold text-emerald-400">
          See all
        </button>
      </div>
      {children}
    </section>
  );
}

export function HomeTab({ state, onSelect, onAddIncome, onQuickAdd, onOpen }: HomeTabProps) {
  const history = getMonthlyHistory(state);
  const month = history[history.length - 1];
  const previous = history[history.length - 2];
  const budget = getBudget(state);
  const { target, protectedAmount, status, shortfall } = budget;
  const hasData = state.transactions.length > 0 || month.closing !== 0;
  const recent = [...state.transactions]
    .reverse()
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 5);
  const bills = state.autoRules
    .filter((r) => r.frequency === "monthly" && r.enabled)
    .map((rule) => ({ rule, next: getDueDates(rule, 31)[0] }))
    .filter((b) => b.next)
    .sort((a, b) => a.next.getTime() - b.next.getTime())
    .slice(0, 3);

  return (
    <div className="grid gap-4 lg:grid-cols-5 lg:items-start">
      <div className="space-y-4 min-w-0 lg:col-span-3">
        <section className="rounded-3xl p-5 bg-gradient-to-br from-emerald-400 to-teal-500 text-zinc-950 shadow-2xl shadow-emerald-500/20">
          <h2 className="text-sm font-semibold">Total balance</h2>
          <div className="text-4xl font-extrabold tracking-tight tabular-nums mt-1">
            {formatBalance(month.closing)}
          </div>
          <p className="text-xs font-medium mt-1.5 tabular-nums">
            {previous
              ? `${formatBalance(month.opening)} carried over from ${monthLabel(previous.month)}`
              : monthLabel(month.month, true)}
          </p>
          <div className="grid grid-cols-2 gap-3 mt-5">
            {[
              { label: "Income", value: month.income, Icon: ArrowDownLeft, color: "text-emerald-400" },
              { label: "Expenses", value: month.expenses, Icon: ArrowUpRight, color: "text-rose-400" },
            ].map(({ label, value, Icon, color }) => (
              <div key={label} className="rounded-2xl bg-zinc-950/90 px-3.5 py-3 min-w-0">
                <div className="flex items-center gap-1 text-xs text-zinc-300">
                  <Icon size={14} className={color} />
                  {label}
                </div>
                <div className="text-base font-bold text-white tabular-nums mt-1">
                  {formatINR(value)}
                </div>
              </div>
            ))}
          </div>
        </section>

        {hasData && <TodayCard budget={budget} onOpen={() => onOpen("budget")} />}
        <QuickAdd items={getFrequentExpenses(state, 4)} onAdd={onQuickAdd} />

        {recent.length === 0 ? (
          <section className="surface-card p-5 space-y-3">
            <h2 className="text-sm font-bold text-white">Start with what you have</h2>
            <p className="text-sm text-zinc-400">
              Add the money you have now as income, then record each expense as you spend.
            </p>
            <button onClick={onAddIncome} className="btn-tap h-11 px-5 rounded-xl btn-primary text-sm">
              Add income
            </button>
          </section>
        ) : (
          <Section title="Recent transactions" onMore={() => onOpen("transactions")}>
            <div className="divide-y divide-zinc-800/70">
              {recent.map((tx) => (
                <TransactionRow key={tx.id} tx={tx} onSelect={onSelect} showDate />
              ))}
            </div>
          </Section>
        )}
      </div>

      <div className="space-y-4 min-w-0 lg:col-span-2">
        {hasData && (
          <button
            onClick={() => onOpen("savings")}
            className="surface-card w-full p-4 text-left space-y-3 transition-colors hover:bg-zinc-800/60"
          >
            <span className="flex items-center justify-between text-sm font-bold text-white">
              Savings
              <ChevronRight size={16} className="text-zinc-400" />
            </span>
            <span className="block text-2xl font-extrabold tracking-tight text-white tabular-nums">
              {formatBalance(state.buckets.savings)}
            </span>
            {target > 0 && (
              <>
                <span className="block h-2 rounded-full bg-zinc-800 overflow-hidden">
                  <span
                    className="block h-full rounded-full bg-emerald-400"
                    style={{ width: `${Math.min(100, (protectedAmount / target) * 100)}%` }}
                  />
                </span>
                <span
                  className={`flex items-center gap-1.5 text-xs tabular-nums ${
                    status === "short"
                      ? "font-medium text-red-300"
                      : status === "tight"
                      ? "font-medium text-amber-300"
                      : "text-zinc-400"
                  }`}
                >
                  {(status === "short" || status === "tight") && (
                    <AlertTriangle size={14} className="flex-shrink-0" />
                  )}
                  {status === "short"
                    ? `${formatINR(shortfall)} below your ${formatINR(target)} target`
                    : status === "tight"
                    ? `Close to breaking your ${formatINR(target)} target`
                    : `${formatINR(target)} target is safe`}
                </span>
              </>
            )}
          </button>
        )}
        {month.categories.length > 0 && (
          <Section title="Top spending" onMore={() => onOpen("stats")}>
            <div className="px-4 pt-2 pb-5">
              <CategoryBreakdown month={month} limit={4} />
            </div>
          </Section>
        )}
        {bills.length > 0 && (
          <Section title="Upcoming bills" onMore={() => onOpen("budget")}>
            <ul className="divide-y divide-zinc-800/70">
              {bills.map(({ rule }) => (
                <li key={rule.id} className="px-4 py-3 flex items-center gap-3">
                  <CategoryIcon category="Bills" />
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-semibold text-white truncate">{rule.name}</div>
                    <div className="text-xs text-zinc-400 mt-0.5">{dueLabel(rule)}</div>
                  </div>
                  <span className="text-sm font-bold text-white tabular-nums">
                    {formatINR(rule.amount)}
                  </span>
                </li>
              ))}
            </ul>
          </Section>
        )}
      </div>
    </div>
  );
}
