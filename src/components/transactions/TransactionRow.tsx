"use client";

import { Check } from "lucide-react";
import { Transaction } from "@/types";
import { dayLabel, formatINR } from "@/utils/currency";
import { isInternalTransfer } from "@/utils/finance";
import { CategoryIcon } from "./CategoryIcon";
import { shortCategory, transactionStyle, transactionTitle } from "./categories";

interface TransactionRowProps {
  tx: Transaction;
  onSelect: (tx: Transaction) => void;
  showDate?: boolean;
  checked?: boolean; // set while picking several to delete
}

export function TransactionRow({ tx, onSelect, showDate = false, checked }: TransactionRowProps) {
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
      role={checked === undefined ? undefined : "checkbox"}
      aria-checked={checked}
      className="w-full px-4 py-3 flex items-center gap-3 text-left transition-colors hover:bg-zinc-800/40 active:bg-zinc-800/60"
    >
      {checked !== undefined && (
        <span
          className={`w-5 h-5 rounded-md border flex items-center justify-center flex-shrink-0 ${
            checked ? "bg-emerald-400 border-emerald-400 text-zinc-950" : "border-zinc-600"
          }`}
        >
          {checked && <Check size={14} strokeWidth={3} />}
        </span>
      )}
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
