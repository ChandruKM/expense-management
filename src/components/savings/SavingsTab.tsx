"use client";

import { Transaction, WalletState } from "@/types";
import { formatBalance } from "@/utils/currency";
import { getBudget, isInternalTransfer } from "@/utils/finance";
import { Segmented } from "@/components/ui/Segmented";
import { Direction } from "@/components/transactions/TransactionSheet";
import { TransactionRow } from "@/components/transactions/TransactionRow";
import { SavingsTarget } from "./SavingsTarget";

interface SavingsTabProps {
  state: WalletState;
  onMove: (direction: Direction) => void;
  onUpdateTarget: (amount: number) => void;
  onUpdateAutoSave: (percent: number) => void;
  onSelect: (tx: Transaction) => void;
}

export function SavingsTab({
  state,
  onMove,
  onUpdateTarget,
  onUpdateAutoSave,
  onSelect,
}: SavingsTabProps) {
  const { autoSavePercent } = state;
  const percents = Array.from(new Set([0, 10, 20, 30, autoSavePercent])).sort((a, b) => a - b);
  const transfers = state.transactions
    .filter(isInternalTransfer)
    .reverse()
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 10);

  return (
    <div className="grid gap-4 lg:grid-cols-2 lg:items-start">
      <div className="space-y-4 min-w-0">
        <section className="surface-card p-5">
          <h2 className="text-sm text-zinc-400">In savings</h2>
          <div className="text-4xl font-extrabold tracking-tight text-white tabular-nums mt-1">
            {formatBalance(state.buckets.savings)}
          </div>
          <div className="grid grid-cols-2 gap-3 mt-5">
            <button
              onClick={() => onMove("deposit")}
              className="btn-tap h-12 rounded-xl btn-primary text-sm"
            >
              Deposit
            </button>
            <button
              onClick={() => onMove("withdraw")}
              className="btn-tap h-12 rounded-xl bg-zinc-800 text-white text-sm font-bold"
            >
              Withdraw
            </button>
          </div>
        </section>

        <section className="surface-card p-5 space-y-3">
          <div>
            <h2 className="text-sm font-bold text-white">Auto-save</h2>
            <p className="text-xs text-zinc-400 mt-1">
              Share of each new income that goes straight to savings.
            </p>
          </div>
          <Segmented
            label="Auto-save share"
            options={percents.map((p) => ({ id: String(p), label: p === 0 ? "Off" : `${p}%` }))}
            value={String(autoSavePercent)}
            onChange={(p) => onUpdateAutoSave(Number(p))}
          />
        </section>
      </div>

      <div className="space-y-4 min-w-0">
        <SavingsTarget budget={getBudget(state)} onUpdate={onUpdateTarget} />
        {transfers.length > 0 && (
          <section className="surface-card overflow-hidden">
            <h2 className="text-sm font-bold text-white px-4 pt-4 pb-2">Savings history</h2>
            <div className="divide-y divide-zinc-800/70">
              {transfers.map((tx) => (
                <TransactionRow key={tx.id} tx={tx} onSelect={onSelect} showDate />
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
