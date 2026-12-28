"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { Transaction } from "@/types";
import { dayLabel, formatINR, isoDateString, monthLabel } from "@/utils/currency";
import { isInternalTransfer, isSpending, sumSpending } from "@/utils/finance";
import { Segmented } from "@/components/ui/Segmented";
import { TransactionRow } from "./TransactionRow";
import { shortCategory } from "./categories";

interface ActivityTabProps {
  transactions: Transaction[];
  onSelect: (tx: Transaction) => void;
}

type TypeFilter = "all" | "expense" | "income" | "transfer";

const TYPES = [
  { id: "all", label: "All" },
  { id: "expense", label: "Expenses" },
  { id: "income", label: "Income" },
  { id: "transfer", label: "Vault" },
] as const;

export function ActivityTab({ transactions, onSelect }: ActivityTabProps) {
  const currentMonth = isoDateString(new Date()).slice(0, 7);
  const [month, setMonth] = useState(currentMonth);
  const [type, setType] = useState<TypeFilter>("all");
  const [category, setCategory] = useState("all");
  const [query, setQuery] = useState("");

  const months = useMemo(
    () =>
      Array.from(new Set([currentMonth, ...transactions.map((t) => t.date.slice(0, 7))]))
        .sort()
        .reverse(),
    [transactions, currentMonth]
  );
  const categories = useMemo(
    () => Array.from(new Set(transactions.map((t) => t.category))).sort(),
    [transactions]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return [...transactions]
      .reverse() // newest entry first within a day
      .filter((t) => {
        if (month !== "all" && !t.date.startsWith(month)) return false;
        if (type === "expense" && !isSpending(t)) return false;
        if (type === "transfer" && !isInternalTransfer(t)) return false;
        if (type === "income" && !(t.amount > 0)) return false;
        if (category !== "all" && t.category !== category) return false;
        return !q || `${t.note} ${shortCategory(t.category)}`.toLowerCase().includes(q);
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [transactions, month, type, category, query]);

  const received = filtered.filter((t) => t.amount > 0).reduce((s, t) => s + t.amount, 0);
  const spent = sumSpending(filtered);

  const groups: { date: string; items: Transaction[] }[] = [];
  for (const tx of filtered) {
    const last = groups[groups.length - 1];
    if (last?.date === tx.date) last.items.push(tx);
    else groups.push({ date: tx.date, items: [tx] });
  }

  return (
    <div className="space-y-4 max-w-2xl">
      <div className="space-y-2.5">
        <label className="relative block">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search transactions"
            aria-label="Search transactions"
            className="field"
            style={{ paddingLeft: 38 }}
          />
        </label>
        <div className="grid grid-cols-2 gap-2.5">
          <select
            aria-label="Month"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            className="field"
          >
            {months.map((m) => (
              <option key={m} value={m}>
                {monthLabel(m, true)}
              </option>
            ))}
            <option value="all">All time</option>
          </select>
          <select
            aria-label="Category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="field"
          >
            <option value="all">All categories</option>
            {categories.map((c) => (
              <option key={c} value={c}>
                {shortCategory(c)}
              </option>
            ))}
          </select>
        </div>
        <Segmented label="Type" options={TYPES} value={type} onChange={setType} />
      </div>

      <div className="flex items-center justify-between px-1 text-sm tabular-nums">
        <span className="text-zinc-400">
          Received <strong className="font-semibold text-emerald-400">{formatINR(received)}</strong>
        </span>
        <span className="text-zinc-400">
          Spent <strong className="font-semibold text-white">{formatINR(spent)}</strong>
        </span>
      </div>

      {groups.length === 0 ? (
        <div className="surface-card text-center px-4 py-10 text-sm text-zinc-400">
          No transactions match
        </div>
      ) : (
        groups.map((g) => {
          const daySpent = sumSpending(g.items);
          return (
            <section key={g.date} className="space-y-1.5">
              <div className="flex items-center justify-between px-1 text-xs font-medium text-zinc-400">
                <h2>{dayLabel(g.date)}</h2>
                {daySpent > 0 && <span className="tabular-nums">-{formatINR(daySpent)}</span>}
              </div>
              <div className="surface-card divide-y divide-zinc-800/70 overflow-hidden">
                {g.items.map((tx) => (
                  <TransactionRow key={tx.id} tx={tx} onSelect={onSelect} />
                ))}
              </div>
            </section>
          );
        })
      )}
    </div>
  );
}
