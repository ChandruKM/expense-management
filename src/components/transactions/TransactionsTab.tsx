"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { Transaction, WalletState } from "@/types";
import { dayLabel, formatINR, formatINRSigned, parseISODate } from "@/utils/currency";
import { getMonthlyHistory, isInternalTransfer, isSpending, sumSpending } from "@/utils/finance";
import { MonthSwitcher } from "@/components/ui/MonthSwitcher";
import { Segmented } from "@/components/ui/Segmented";
import { TransactionRow } from "./TransactionRow";
import { shortCategory, transactionTitle } from "./categories";

interface TransactionsTabProps {
  state: WalletState;
  onSelect: (tx: Transaction) => void;
  onDelete: (ids: string[]) => void;
}

type TypeFilter = "all" | "expense" | "income" | "transfer";

const TYPES = [
  { id: "all", label: "All" },
  { id: "expense", label: "Expenses" },
  { id: "income", label: "Income" },
  { id: "transfer", label: "Savings" },
] as const;

export function TransactionsTab({ state, onSelect, onDelete }: TransactionsTabProps) {
  const { transactions } = state;
  const months = useMemo(() => getMonthlyHistory(state).map((m) => m.month), [state]);
  const [month, setMonth] = useState(months[months.length - 1]);
  const [type, setType] = useState<TypeFilter>("all");
  const [query, setQuery] = useState("");
  const [picked, setPicked] = useState<string[] | null>(null); // null = not selecting
  const q = query.trim().toLowerCase();

  const filtered = useMemo(
    () =>
      [...transactions]
        .reverse() // newest entry first within a day
        .filter((t) => {
          if (type === "expense" && !isSpending(t)) return false;
          if (type === "transfer" && !isInternalTransfer(t)) return false;
          if (type === "income" && !(t.amount > 0)) return false;
          // Searching looks through every month
          if (!q) return t.date.startsWith(month);
          return `${transactionTitle(t)} ${shortCategory(t.category)}`.toLowerCase().includes(q);
        })
        .sort((a, b) => b.date.localeCompare(a.date)),
    [transactions, month, type, q]
  );

  const income = filtered.filter((t) => t.amount > 0).reduce((s, t) => s + t.amount, 0);
  const spent = sumSpending(filtered);
  const totals = [
    { label: "Income", value: formatINR(income), color: "text-emerald-400" },
    { label: "Expenses", value: formatINR(spent), color: "text-white" },
    {
      label: "Difference",
      value: income === spent ? formatINR(0) : formatINRSigned(income - spent),
      color: income < spent ? "text-rose-400" : "text-white",
    },
  ];

  // Only what is on screen can be deleted
  const chosen = picked && filtered.map((t) => t.id).filter((id) => picked.includes(id));
  const toggle = (tx: Transaction) =>
    setPicked((p) => (p!.includes(tx.id) ? p!.filter((id) => id !== tx.id) : [...p!, tx.id]));

  const groups: { date: string; items: Transaction[] }[] = [];
  for (const tx of filtered) {
    const last = groups[groups.length - 1];
    if (last?.date === tx.date) last.items.push(tx);
    else groups.push({ date: tx.date, items: [tx] });
  }

  return (
    <div className="space-y-4 max-w-2xl">
      <label className="relative block">
        <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search all months"
          aria-label="Search all months"
          className="field"
          style={{ paddingLeft: 40 }}
        />
      </label>
      {!q && <MonthSwitcher months={months} value={month} onChange={setMonth} />}
      <Segmented label="Type" options={TYPES} value={type} onChange={setType} />

      <dl className="surface-card grid grid-cols-3 divide-x divide-zinc-800 text-center">
        {totals.map((t) => (
          <div key={t.label} className="px-2 py-3 min-w-0">
            <dt className="text-xs text-zinc-400">{t.label}</dt>
            <dd className={`text-sm font-bold tabular-nums mt-0.5 ${t.color}`}>{t.value}</dd>
          </div>
        ))}
      </dl>

      {filtered.length > 0 &&
        (chosen ? (
          <div className="sticky top-14 lg:top-0 z-20 surface-card flex items-center gap-1 p-1.5 pl-4 bg-zinc-900">
            <span className="flex-1 text-sm font-semibold text-white tabular-nums">
              {chosen.length} selected
            </span>
            <button
              onClick={() =>
                setPicked(chosen.length === filtered.length ? [] : filtered.map((t) => t.id))
              }
              className="btn-tap h-10 px-2 text-sm font-semibold whitespace-nowrap text-emerald-400"
            >
              {chosen.length === filtered.length ? "Clear" : "Select all"}
            </button>
            <button
              onClick={() => setPicked(null)}
              className="btn-tap h-10 px-2 text-sm font-semibold whitespace-nowrap text-zinc-300"
            >
              Cancel
            </button>
            <button
              disabled={chosen.length === 0}
              onClick={() => {
                onDelete(chosen);
                setPicked(null);
              }}
              className="btn-tap h-10 px-4 rounded-xl bg-red-500 disabled:opacity-40 text-white text-sm font-bold"
            >
              Delete
            </button>
          </div>
        ) : (
          <div className="flex justify-end">
            <button
              onClick={() => setPicked([])}
              className="btn-tap h-9 px-2 text-sm font-semibold text-emerald-400"
            >
              Select
            </button>
          </div>
        ))}

      {groups.length === 0 ? (
        <p className="text-center py-12 text-sm text-zinc-400">
          {q ? "Nothing matches your search" : "No transactions here yet"}
        </p>
      ) : (
        groups.map((g) => {
          const daySpent = sumSpending(g.items);
          const year = parseISODate(g.date).getFullYear();
          return (
            <section key={g.date} className="space-y-1.5">
              <div className="flex items-center justify-between px-1 text-xs font-medium text-zinc-400">
                <h2>
                  {dayLabel(g.date)}
                  {year !== new Date().getFullYear() && ` ${year}`}
                </h2>
                {daySpent > 0 && <span className="tabular-nums">-{formatINR(daySpent)}</span>}
              </div>
              <div className="surface-card divide-y divide-zinc-800/70 overflow-hidden">
                {g.items.map((tx) => (
                  <TransactionRow
                    key={tx.id}
                    tx={tx}
                    onSelect={chosen ? toggle : onSelect}
                    checked={chosen?.includes(tx.id)}
                  />
                ))}
              </div>
            </section>
          );
        })
      )}
    </div>
  );
}
