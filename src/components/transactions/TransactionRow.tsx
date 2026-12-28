"use client";

import { Transaction } from "@/types";
import { dayLabel, formatINR } from "@/utils/currency";
import { isInternalTransfer } from "@/utils/finance";
import { shortCategory, transactionIcon } from "./categories";

interface TransactionRowProps {
  tx: Transaction;
  onSelect: (tx: Transaction) => void;
  showDate?: boolean;
}

export function TransactionRow({ tx, onSelect, showDate = false }: TransactionRowProps) {
  const Icon = transactionIcon(tx);
  const transfer = isInternalTransfer(tx);
  const income = tx.amount > 0;
  const category = shortCategory(tx.category);
  const title = tx.type === "auto" ? category : tx.note || category;
  const detail = [
    showDate && dayLabel(tx.date),
    tx.type === "auto" ? "Automatic" : title !== category && category,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <button
      onClick={() => onSelect(tx)}
      className="w-full px-4 py-3 flex items-center gap-3 text-left transition-colors hover:bg-zinc-800/40 active:bg-zinc-800/60"
    >
      <span
        className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 ${
          transfer
            ? "bg-violet-500/15 text-violet-400"
            : income
            ? "bg-emerald-500/15 text-emerald-400"
            : "bg-zinc-800 text-zinc-300"
        }`}
      >
        <Icon size={16} />
      </span>
      <span className="flex-1 min-w-0">
        <span className="block text-sm font-medium text-white truncate">{title}</span>
        {detail && <span className="block text-xs text-zinc-400 mt-0.5 truncate">{detail}</span>}
      </span>
      <span
        className={`text-sm font-semibold tabular-nums flex-shrink-0 ${
          transfer ? "text-violet-300" : income ? "text-emerald-400" : "text-white"
        }`}
      >
        {transfer ? "" : income ? "+" : "-"}
        {formatINR(tx.amount)}
      </span>
    </button>
  );
}
