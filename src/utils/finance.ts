// Pure money logic: no React, no storage. All balances derive from the wallet
// itself, so nothing is stored twice and nothing has to be "reset" or "rolled over"
// when a month changes.

import type { AutoRule, BucketKey, Buckets, Transaction, WalletState } from "@/types";
import { getDaysInMonth, getRemainingDaysInMonth, isoDateString } from "./currency";

// Stored names, kept so older entries still match
export const VAULT_DEPOSIT = "Vault Transfer";
export const VAULT_WITHDRAWAL = "Vault Withdrawal";

function generateId(): string {
  return `${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100 || 0;
}

export function totalOf(buckets: Buckets): number {
  return round2(buckets.spend + buckets.savings);
}

/** Money moved between balance and savings. It never left the wallet, so it is not spending. */
export function isInternalTransfer(tx: Transaction): boolean {
  return (
    tx.type === "transfer" ||
    tx.type === "self-tax" ||
    // Vault moves saved before the "transfer" type existed
    (tx.type === "expense" && tx.category === VAULT_DEPOSIT)
  );
}

export function isSpending(tx: Transaction): boolean {
  return tx.amount < 0 && !isInternalTransfer(tx);
}

export function sumSpending(transactions: Transaction[]): number {
  return round2(
    transactions.filter(isSpending).reduce((s, t) => s + Math.abs(t.amount), 0)
  );
}

// ---------------------------------------------------------------- state changes

function allocate(amount: number, savingsShare: number): Buckets {
  const savings = Math.round(amount * savingsShare);
  return { spend: round2(amount - savings), savings };
}

function addBuckets(a: Buckets, b: Buckets, sign: 1 | -1): Buckets {
  return {
    spend: round2(a.spend + sign * b.spend),
    savings: round2(a.savings + sign * b.savings),
  };
}

export function applyIncome(
  state: WalletState,
  amount: number,
  category: string,
  note: string,
  date: string = isoDateString(new Date())
): WalletState {
  if (!(amount > 0)) return state;
  const allocation = allocate(amount, state.autoSavePercent / 100);
  return {
    ...state,
    buckets: addBuckets(state.buckets, allocation, 1),
    transactions: [
      ...state.transactions,
      {
        id: generateId(),
        date,
        type: "income",
        category,
        note: note || category,
        amount,
        bucket: "spend",
        allocation,
      },
    ],
  };
}

export function applyExpense(
  state: WalletState,
  amount: number,
  category: string,
  note: string,
  date: string = isoDateString(new Date())
): WalletState {
  if (!(amount > 0)) return state;
  const transactions: Transaction[] = [
    ...state.transactions,
    { id: generateId(), date, type: "expense", category, note, amount: -amount, bucket: "spend" },
  ];
  const buckets = { ...state.buckets, spend: round2(state.buckets.spend - amount) };
  return { ...state, buckets, transactions };
}

/** Moves money between balance and savings, never more than the source holds. */
export function applyVaultMove(
  state: WalletState,
  amount: number,
  direction: "deposit" | "withdraw"
): WalletState {
  const from: BucketKey = direction === "deposit" ? "spend" : "savings";
  const to: BucketKey = direction === "deposit" ? "savings" : "spend";
  const moved = round2(Math.min(amount, Math.max(0, state.buckets[from])));
  if (!(moved > 0)) return state;
  return {
    ...state,
    buckets: {
      ...state.buckets,
      [from]: round2(state.buckets[from] - moved),
      [to]: round2(state.buckets[to] + moved),
    },
    transactions: [
      ...state.transactions,
      {
        id: generateId(),
        date: isoDateString(new Date()),
        type: "transfer",
        category: direction === "deposit" ? VAULT_DEPOSIT : VAULT_WITHDRAWAL,
        note: direction === "deposit" ? "To savings" : "From savings",
        amount: -moved,
        bucket: from,
      },
    ],
  };
}

/** Entries saved before allocations were recorded fall back to today's auto-save share. */
function allocationOf(state: WalletState, tx: Transaction): Buckets {
  return tx.allocation ?? allocate(tx.amount, state.autoSavePercent / 100);
}

/** Deletes an entry and puts its money back where it came from. */
export function removeTransaction(state: WalletState, id: string): WalletState {
  const tx = state.transactions.find((t) => t.id === id);
  if (!tx) return state;
  const amount = Math.abs(tx.amount);
  let buckets = { ...state.buckets };

  if (tx.amount > 0) {
    buckets = addBuckets(buckets, allocationOf(state, tx), -1);
  } else {
    buckets[tx.bucket] = round2(buckets[tx.bucket] + amount);
    if (isInternalTransfer(tx)) {
      const to: BucketKey = tx.category === VAULT_WITHDRAWAL ? "spend" : "savings";
      buckets[to] = round2(buckets[to] - amount);
    }
  }

  const next = { ...state, buckets, transactions: state.transactions.filter((t) => t.id !== id) };
  // A self-tax goes together with the expense that caused it
  return next.transactions
    .filter((t) => t.linkedTo === id)
    .reduce((s, t) => removeTransaction(s, t.id), next);
}

/** Starts the money over from zero, keeping bills, budgets and other settings. */
export function clearTransactions(state: WalletState): WalletState {
  return { ...state, buckets: { spend: 0, savings: 0 }, transactions: [] };
}

export interface TransactionChanges {
  amount: number; // always positive
  category: string;
  note: string;
  date: string;
}

/** Edits an income or expense in place. Transfers can only be deleted. */
export function updateTransaction(
  state: WalletState,
  id: string,
  changes: TransactionChanges
): WalletState {
  const tx = state.transactions.find((t) => t.id === id);
  if (!tx || isInternalTransfer(tx) || !(changes.amount > 0)) return state;
  const { amount, category, date } = changes;
  const note = changes.note || category;
  let buckets = { ...state.buckets };
  let updated: Transaction;

  if (tx.amount > 0) {
    const old = allocationOf(state, tx);
    const allocation = amount === tx.amount ? old : allocate(amount, old.savings / tx.amount);
    buckets = addBuckets(addBuckets(buckets, old, -1), allocation, 1);
    updated = { ...tx, amount, category, note, date, allocation };
  } else {
    buckets[tx.bucket] = round2(buckets[tx.bucket] + Math.abs(tx.amount) - amount);
    updated = { ...tx, amount: -amount, category, note, date };
  }
  return {
    ...state,
    buckets,
    transactions: state.transactions.map((t) =>
      t.id === id ? updated : t.linkedTo === id ? { ...t, date } : t
    ),
  };
}

// --------------------------------------------------------------- monthly history

export interface MonthSummary {
  month: string; // YYYY-MM
  opening: number; // money carried in from the previous month
  income: number;
  expenses: number;
  closing: number; // opening + income - expenses
  net: number; // income - expenses
  incomes: Transaction[];
  categories: { category: string; amount: number }[];
}

export function monthKey(date: Date): string {
  return isoDateString(date).slice(0, 7);
}

function nextMonth(key: string): string {
  const [y, m] = key.split("-").map(Number);
  return monthKey(new Date(y, m, 1));
}

/**
 * Oldest month first, always ending at the current month, with no gaps.
 * Walks backwards from the real wallet balance, so each month's closing is exactly
 * the next month's opening. Any balance older than the first record shows up as that
 * first month's opening.
 */
export function getMonthlyHistory(state: WalletState, now: Date = new Date()): MonthSummary[] {
  const byMonth = new Map<string, Transaction[]>();
  const current = monthKey(now);
  let first = current;
  let last = current;
  for (const tx of state.transactions) {
    const key = tx.date.slice(0, 7);
    const list = byMonth.get(key);
    if (list) list.push(tx);
    else byMonth.set(key, [tx]);
    if (key < first) first = key;
    if (key > last) last = key;
  }

  const months: string[] = [];
  for (let key = first; key <= last; key = nextMonth(key)) months.push(key);

  const result: MonthSummary[] = [];
  let closing = totalOf(state.buckets);
  for (const month of months.reverse()) {
    const txns = byMonth.get(month) ?? [];
    const incomes = txns.filter((t) => t.amount > 0 && !isInternalTransfer(t));
    const income = round2(incomes.reduce((s, t) => s + t.amount, 0));
    const expenses = sumSpending(txns);
    const totals = new Map<string, number>();
    for (const t of txns.filter(isSpending)) {
      totals.set(t.category, (totals.get(t.category) ?? 0) + Math.abs(t.amount));
    }
    const opening = round2(closing - income + expenses);
    result.push({
      month,
      opening,
      income,
      expenses,
      closing,
      net: round2(income - expenses),
      incomes: [...incomes].sort((a, b) => b.date.localeCompare(a.date)),
      categories: Array.from(totals, ([category, amount]) => ({
        category,
        amount: round2(amount),
      })).sort((a, b) => b.amount - a.amount),
    });
    closing = opening;
  }
  return result.reverse();
}

export function getCurrentMonth(state: WalletState, now: Date = new Date()): MonthSummary {
  const key = monthKey(now);
  return getMonthlyHistory(state, now).find((m) => m.month === key)!;
}

// ------------------------------------------------------ daily budget and target

export interface Budget {
  target: number;
  protectedAmount: number; // savings, plus whatever the balance must hold back for the target
  held: number; // the part of protectedAmount held back from the balance
  shortfall: number; // how far below the target savings are
  billsDue: number; // bills still to come this month
  spentToday: number; // by hand; automatic bills are planned, so they don't count
  spendable: number; // for today onwards, before today's spending
  remainingDays: number; // in this month, including today
  dailyLimit: number;
  status: "none" | "safe" | "tight" | "short";
}

/**
 * Savings are never offered for spending. The balance first keeps enough for this
 * month's remaining bills, then for any gap between savings and the target; the rest
 * is spread over the days left. It is worked out from the balance the day started with,
 * so today's limit stays put while today's spending counts up towards it.
 */
export function getBudget(state: WalletState, now: Date = new Date()): Budget {
  const { spend, savings } = state.buckets;
  const target = Math.max(0, state.minSavingsTarget || 0);
  const remainingDays = getRemainingDaysInMonth(now);
  const billsDue = round2(
    state.autoRules
      .filter((r) => r.bucket === "spend")
      .reduce((sum, r) => sum + r.amount * getDueDates(r, remainingDays - 1, now).length, 0)
  );
  const today = isoDateString(now);
  const spentToday = sumSpending(
    state.transactions.filter((t) => t.date === today && t.type === "expense" && t.bucket === "spend")
  );
  const free = Math.max(0, spend + spentToday - billsDue);
  const held = round2(Math.min(free, Math.max(0, target - savings)));
  const spendable = round2(free - held);
  // What the balance really still holds for the target after today's spending
  const keeping = Math.min(held, Math.max(0, spend - billsDue));
  const protectedAmount = round2(
    Math.max(0, Math.min(savings + keeping, totalOf(state.buckets)))
  );
  const shortfall = round2(Math.max(0, target - protectedAmount));
  return {
    target,
    protectedAmount,
    held,
    shortfall,
    billsDue,
    spentToday,
    spendable,
    remainingDays,
    dailyLimit: spendable / remainingDays,
    status:
      target === 0
        ? "none"
        : shortfall > 0
        ? "short"
        : spendable - spentToday < target * 0.1
        ? "tight"
        : "safe",
  };
}

/**
 * What can be spent over `days` days, today included. Within this month that is the daily
 * limit times the days; past month end the same money is stretched further, so the
 * total never exceeds what is actually spendable.
 */
export function getBudgetForDays(budget: Budget, days: number): { total: number; perDay: number } {
  const n = Math.max(1, Math.floor(days) || 1);
  const perDay = budget.spendable / Math.max(n, budget.remainingDays);
  return { total: perDay * n, perDay };
}

/** Warnings to show before an expense is confirmed. */
export function getExpenseWarnings(
  state: WalletState,
  amount: number,
  category: string,
  format: (n: number) => string,
  date: string = isoDateString(new Date())
): { level: "danger" | "caution"; text: string }[] {
  if (!(amount > 0)) return [];
  const after = applyExpense(state, amount, category, "");
  const before = getBudget(state);
  const next = getBudget(after);
  const warnings: { level: "danger" | "caution"; text: string }[] = [];

  if (next.shortfall > before.shortfall) {
    warnings.push({
      level: "danger",
      text: `Leaves savings ${format(next.shortfall)} below your ${format(next.target)} target`,
    });
  }
  const balance = totalOf(after.buckets);
  if (balance < 0) {
    warnings.push({ level: "danger", text: `Spends ${format(balance)} more than you have` });
  } else if (after.buckets.spend < 0) {
    warnings.push({
      level: "caution",
      text: `${format(after.buckets.spend)} more than your balance. Withdraw it from savings`,
    });
  }
  const limit = getCategoryLimits(state).find((l) => l.category === category);
  if (limit && date.startsWith(monthKey(new Date())) && limit.spent + amount > limit.limit) {
    warnings.push({
      level: "caution",
      text: `Goes ${format(limit.spent + amount - limit.limit)} over this category's budget`,
    });
  }
  const overToday = before.spentToday + amount - before.dailyLimit;
  if (warnings.length === 0 && date === isoDateString(new Date()) && overToday >= 1) {
    warnings.push({ level: "caution", text: `Goes ${format(overToday)} over today's limit` });
  }
  return warnings;
}

// ------------------------------------------------------ category limits and bills

export interface CategoryLimit {
  category: string;
  limit: number;
  spent: number; // this month
}

/** Closest to (or furthest over) its limit first. */
export function getCategoryLimits(state: WalletState, now: Date = new Date()): CategoryLimit[] {
  const { categories } = getCurrentMonth(state, now);
  return Object.entries(state.categoryLimits)
    .map(([category, limit]) => ({
      category,
      limit,
      spent: categories.find((c) => c.category === category)?.amount ?? 0,
    }))
    .sort((a, b) => b.spent / b.limit - a.spent / a.limit);
}

/** A bill on day 29-31 falls on the last day of shorter months instead of being skipped. */
export function isRuleDue(rule: AutoRule, date: Date): boolean {
  if (!rule.enabled) return false;
  if (rule.frequency === "daily") return true;
  const lastDay = getDaysInMonth(date.getFullYear(), date.getMonth());
  return date.getDate() === Math.min(rule.dayOfMonth ?? 1, lastDay);
}

/** Dates a rule is due in the next `days` days. Today's bills are already deducted. */
export function getDueDates(rule: AutoRule, days: number, now: Date = new Date()): Date[] {
  const dates: Date[] = [];
  for (let i = 1; i <= days; i++) {
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
    if (isRuleDue(rule, date)) dates.push(date);
  }
  return dates;
}

export function dueLabel(rule: AutoRule, now: Date = new Date()): string {
  if (!rule.enabled) return "Paused";
  if (rule.frequency === "daily") return "Every day";
  const next = getDueDates(rule, 31, now)[0];
  if (!next) return "Monthly";
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const days = Math.round((next.getTime() - today.getTime()) / 86400000);
  const date = next.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
  return days === 1 ? `Due tomorrow, ${date}` : `Due in ${days} days, ${date}`;
}

export interface FrequentExpense {
  category: string;
  note: string;
  amount: number;
}

/** Expenses entered at least twice in the last 60 days, most repeated first. */
export function getFrequentExpenses(
  state: WalletState,
  max: number,
  now: Date = new Date()
): FrequentExpense[] {
  const since = isoDateString(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 60));
  const groups = new Map<string, FrequentExpense & { count: number; last: string }>();
  for (const t of state.transactions) {
    if (t.type !== "expense" || !isSpending(t) || t.date < since) continue;
    const amount = Math.abs(t.amount);
    const key = `${t.category}|${t.note.toLowerCase()}|${amount}`;
    const group = groups.get(key);
    if (group) {
      group.count += 1;
      if (t.date > group.last) group.last = t.date;
    } else {
      groups.set(key, { category: t.category, note: t.note, amount, count: 1, last: t.date });
    }
  }
  return Array.from(groups.values())
    .filter((g) => g.count > 1)
    .sort((a, b) => b.count - a.count || b.last.localeCompare(a.last))
    .slice(0, max)
    .map(({ category, note, amount }) => ({ category, note, amount }));
}
