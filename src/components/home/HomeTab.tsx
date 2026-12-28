"use client";

import { ReactNode } from "react";
import { ArrowDownLeft, ArrowUpRight, PiggyBank } from "lucide-react";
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
  onSavings: () => void;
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
        <h2 className="text-sm font-bold text-ink">{title}</h2>
        <button onClick={onMore} className="btn-tap text-xs font-semibold text-brand">
          See all
        </button>
      </div>
      {children}
    </section>
  );
}

export function HomeTab({ state, onSelect, onSavings, onAddIncome, onQuickAdd, onOpen }: HomeTabProps) {
  const history = getMonthlyHistory(state);
  const month = history[history.length - 1];
  const previous = history[history.length - 2];
  const balance = formatBalance(month.closing);
  const budget = getBudget(state);
  const { savings } = state.buckets;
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
        <section id="balance-card" className="rounded-3xl p-5 hero-glow text-white">
          <h2 className="text-sm font-semibold">Total balance</h2>
          <div
            className={`font-extrabold tracking-tight tabular-nums mt-2 ${
              balance.length > 10 ? "text-3xl" : "text-4xl"
            }`}
          >
            {balance}
          </div>
          <p className="text-xs font-medium mt-1.5 tabular-nums">
            {previous
              ? `${formatBalance(month.opening)} carried over from ${monthLabel(previous.month)}`
              : monthLabel(month.month, true)}
          </p>
          {hasData && (
            <button
              onClick={onSavings}
              className="btn-tap mt-3 inline-flex items-center gap-1.5 h-8 px-3 rounded-full bg-black/20 text-xs font-semibold tabular-nums"
            >
              <PiggyBank size={14} className="text-peach" />
              {savings > 0 ? `${formatINR(savings)} of this is in savings` : "Put some in savings"}
            </button>
          )}
          <div className="grid grid-cols-2 gap-3 mt-4">
            {[
              { label: "Income", value: month.income, Icon: ArrowDownLeft },
              { label: "Expenses", value: month.expenses, Icon: ArrowUpRight },
            ].map(({ label, value, Icon }) => (
              <div key={label} className="rounded-2xl bg-black/20 px-3.5 py-3 min-w-0">
                <div className="flex items-center gap-1 text-xs font-semibold">
                  <Icon size={14} strokeWidth={2.4} className="text-peach" />
                  {label}
                </div>
                <div className="text-lg font-bold tabular-nums mt-0.5">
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
            <h2 className="text-sm font-bold text-ink">Start with what you have</h2>
            <p className="text-sm text-muted">
              Add the money you have now as income, then record each expense as you spend.
            </p>
            <button onClick={onAddIncome} className="btn-tap h-11 px-5 rounded-xl btn-primary text-sm">
              Add income
            </button>
          </section>
        ) : (
          <Section title="Recent transactions" onMore={() => onOpen("transactions")}>
            <div className="divide-y divide-line">
              {recent.map((tx) => (
                <TransactionRow key={tx.id} tx={tx} onSelect={onSelect} showDate />
              ))}
            </div>
          </Section>
        )}
      </div>

      <div className="space-y-4 min-w-0 lg:col-span-2">
        {month.categories.length > 0 && (
          <Section title="Top spending" onMore={() => onOpen("stats")}>
            <div className="px-4 pt-2 pb-5">
              <CategoryBreakdown month={month} limit={4} />
            </div>
          </Section>
        )}
        {bills.length > 0 && (
          <Section title="Upcoming bills" onMore={() => onOpen("budget")}>
            <ul className="divide-y divide-line">
              {bills.map(({ rule }) => (
                <li key={rule.id} className="px-4 py-3 flex items-center gap-3">
                  <CategoryIcon category="Bills" />
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-semibold text-ink truncate">{rule.name}</div>
                    <div className="text-xs text-muted mt-0.5">{dueLabel(rule)}</div>
                  </div>
                  <span className="text-sm font-bold text-ink tabular-nums">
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
