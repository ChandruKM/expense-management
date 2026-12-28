"use client";

import { Transaction, WalletState } from "@/types";
import { getBudget, getCurrentMonth } from "@/utils/finance";
import { TransactionRow } from "@/components/transactions/TransactionRow";
import { BalanceCard } from "./BalanceCard";
import { BucketCards } from "./BucketCards";
import { BudgetPlanner } from "./BudgetPlanner";
import { MonthOverview } from "./MonthOverview";

interface HomeTabProps {
  state: WalletState;
  onSelect: (tx: Transaction) => void;
  onAddIncome: () => void;
  onOpenActivity: () => void;
  onOpenPlan: () => void;
}

export function HomeTab({
  state,
  onSelect,
  onAddIncome,
  onOpenActivity,
  onOpenPlan,
}: HomeTabProps) {
  const budget = getBudget(state);
  const month = getCurrentMonth(state);
  const recent = [...state.transactions]
    .reverse()
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 5);

  return (
    <div className="grid gap-4 lg:grid-cols-5 lg:items-start">
      <div className="space-y-4 min-w-0 lg:col-span-3">
        <BalanceCard balance={month.closing} budget={budget} />
        <BucketCards buckets={state.buckets} />

        <section className="surface-card overflow-hidden">
          <div className="flex items-center justify-between px-4 pt-4 pb-2">
            <h2 className="text-sm font-bold text-white">Recent activity</h2>
            {recent.length > 0 && (
              <button
                onClick={onOpenActivity}
                className="btn-tap text-xs font-semibold text-emerald-400"
              >
                See all
              </button>
            )}
          </div>
          {recent.length === 0 ? (
            <div className="px-4 pt-2 pb-5 space-y-3">
              <p className="text-sm text-zinc-400">
                Add the money you have now as your first income to get started.
              </p>
              <button
                onClick={onAddIncome}
                className="btn-tap h-11 px-4 rounded-xl bg-emerald-500 text-zinc-950 text-sm font-bold"
              >
                Add income
              </button>
            </div>
          ) : (
            <div className="divide-y divide-zinc-800/70">
              {recent.map((tx) => (
                <TransactionRow key={tx.id} tx={tx} onSelect={onSelect} showDate />
              ))}
            </div>
          )}
        </section>
      </div>

      <div className="space-y-4 min-w-0 lg:col-span-2">
        <MonthOverview month={month} budget={budget} onSetTarget={onOpenPlan} />
        <BudgetPlanner budget={budget} spendBalance={state.buckets.spend} />
      </div>
    </div>
  );
}
