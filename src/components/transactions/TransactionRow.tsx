"use client";

import { Transaction } from "@/types";
import { dayLabel, formatINR } from "@/utils/currency";
import { isInternalTransfer } from "@/utils/finance";
import { CategoryIcon } from "./CategoryIcon";
import { shortCategory, transactionStyle, transactionTitle } from "./categories";

interface TransactionRowProps {
  tx: Transaction;
  onSelect: (tx: Transaction) => void;
  showDate?: boolean;
}

export function TransactionRow({ tx, onSelect, showDate = false }: TransactionRowProps) {
  const transfer = isInternalTransfer(tx);
  const income = tx.amount > 0;
  const title = transactionTitle(tx);
  const category = shortCategory(tx.category);
  const detail = [
    !transfer && title !== category && category,
    tx.isAuto && "Automatic",
    showDate && dayLabel(tx.date),
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <button
      onClick={() => onSelect(tx)}
      className="w-full px-4 py-3 flex items-center gap-3 text-left transition-colors hover:bg-zinc-800/40 active:bg-zinc-800/60"
    >
      <CategoryIcon style={transactionStyle(tx)} />
      <span className="flex-1 min-w-0">
        <span className="block text-sm font-semibold text-white truncate">{title}</span>
        {detail && <span className="block text-xs text-zinc-400 mt-0.5 truncate">{detail}</span>}
      </span>
      <span
        className={`text-sm font-bold tabular-nums flex-shrink-0 ${
          transfer ? "text-zinc-400" : income ? "text-emerald-400" : "text-white"
        }`}
      >
        {transfer ? "" : income ? "+" : "-"}
        {formatINR(tx.amount)}
      </span>
    </button>
  );
}
