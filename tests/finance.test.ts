import test from "node:test";
import assert from "node:assert/strict";
import type { Transaction, WalletState } from "@/types";
import {
  applyExpense,
  applyIncome,
  applyVaultMove,
  clearTransactions,
  getBudget,
  getCategoryLimits,
  getDueDates,
  getFrequentExpenses,
  getCurrentMonth,
  getExpenseWarnings,
  getMonthlyHistory,
  getPlannedDays,
  setBudgetDays,
  removeTransaction,
  sumSpending,
  totalOf,
  updateTransaction,
} from "../src/utils/finance";
import { parseBackup } from "../src/utils/backup";
import { emptyWallet, migrateWallet } from "../src/utils/migrate";

function wallet(over: Partial<WalletState> = {}): WalletState {
  return { ...emptyWallet(), autoSavePercent: 20, ...over };
}

// An expense on a past date, which the app itself only creates through auto rules
function spendOn(s: WalletState, date: string, amount: number, category = "Food"): WalletState {
  const next = applyExpense(s, amount, category, category);
  const last = next.transactions[next.transactions.length - 1];
  return { ...next, transactions: [...next.transactions.slice(0, -1), { ...last, date }] };
}

const day = (y: number, m: number, d: number) => new Date(y, m - 1, d);

test("spec example: 3000 carried + 5000 income - 6000 spent = 2000", () => {
  let s = applyIncome(wallet(), 3000, "Salary", "", "2026-01-10");
  s = applyIncome(s, 5000, "Salary", "", "2026-02-02");
  s = spendOn(s, "2026-02-05", 6000); // more than February's income
  const feb = getCurrentMonth(s, day(2026, 2, 20));
  assert.deepEqual(
    [feb.opening, feb.income, feb.expenses, feb.closing, feb.net],
    [3000, 5000, 6000, 2000, -1000]
  );
  assert.equal(totalOf(s.buckets), 2000);
});

test("month change carries the balance forward, across a year end and empty months", () => {
  let s = applyIncome(wallet(), 4000, "Stipend", "", "2025-11-15");
  s = spendOn(s, "2025-11-20", 1500);
  s = applyIncome(s, 1000, "Stipend", "", "2026-02-01");
  const h = getMonthlyHistory(s, day(2026, 3, 1));
  assert.deepEqual(h.map((m) => m.month), ["2025-11", "2025-12", "2026-01", "2026-02", "2026-03"]);
  assert.deepEqual(h.map((m) => m.closing), [2500, 2500, 2500, 3500, 3500]);
  h.slice(1).forEach((m, i) => assert.equal(m.opening, h[i].closing));
  assert.equal(h[4].income, 0);
});

test("several incomes in a month add up and stay separate records", () => {
  let s = applyIncome(wallet(), 5000, "Salary", "", "2026-02-01");
  s = applyIncome(s, 2500, "Stipend", "", "2026-02-14");
  s = applyIncome(s, 333.33, "Freelance", "", "2026-02-20");
  const feb = getCurrentMonth(s, day(2026, 2, 28));
  assert.equal(feb.incomes.length, 3);
  assert.equal(feb.income, 7833.33);
  assert.equal(totalOf(s.buckets), 7833.33);
});

test("backdated income lands in its own month, counted once", () => {
  let s = applyIncome(wallet(), 1000, "Salary", "", "2026-02-01");
  s = applyIncome(s, 700, "Bonus", "", "2026-01-31");
  const feb = getCurrentMonth(s, day(2026, 2, 2));
  assert.deepEqual([feb.opening, feb.income, feb.closing], [700, 1000, 1700]);
});

test("vault moves change neither income, spending nor the total", () => {
  const start = wallet({ buckets: { spend: 1000, savings: 500 } });
  let s = applyVaultMove(start, 400, "deposit");
  assert.deepEqual(s.buckets, { spend: 600, savings: 900 });
  s = applyVaultMove(s, 250, "withdraw");
  assert.deepEqual(s.buckets, { spend: 850, savings: 650 });
  const m = getCurrentMonth(s);
  assert.deepEqual([m.income, m.expenses, m.opening, m.closing], [0, 0, 1500, 1500]);
});

test("a withdrawal cannot exceed the vault", () => {
  const s = wallet({ buckets: { spend: 0, savings: 300 } });
  assert.deepEqual(applyVaultMove(s, 1000, "withdraw").buckets, { spend: 300, savings: 0 });
  const empty = wallet();
  assert.equal(applyVaultMove(empty, 100, "withdraw"), empty);
});

test("vault transfers saved by the older version are not spending", () => {
  const old: Transaction = {
    id: "1",
    date: "2026-01-05",
    type: "expense",
    category: "Vault Transfer",
    note: "Moved to Vault",
    amount: -500,
    bucket: "spend",
  };
  assert.equal(sumSpending([old]), 0);
});

test("old self-tax entries aren't spending, and undo with their expense", () => {
  const s = wallet({
    buckets: { spend: 650, savings: 100 },
    transactions: [
      { id: "e", date: "2026-02-01", type: "expense", category: "Food", note: "", amount: -250, bucket: "spend" },
      { id: "t", linkedTo: "e", date: "2026-02-01", type: "self-tax", category: "Self-Tax Penalty", note: "", amount: -100, bucket: "spend" },
    ],
  });
  assert.equal(getCurrentMonth(s, day(2026, 2, 2)).expenses, 250);
  assert.deepEqual(removeTransaction(s, "e").buckets, { spend: 1000, savings: 0 });
});

test("a balance older than the first record shows as opening savings", () => {
  let s = wallet({ buckets: { spend: 300, savings: 300 } });
  s = applyIncome(s, 1000, "Salary", "", "2026-02-01");
  assert.equal(getCurrentMonth(s, day(2026, 2, 1)).opening, 600);
});

test("today's limit stays put as you spend, and tomorrow's adjusts", () => {
  const now = new Date();
  const left = getBudget(wallet(), now).remainingDays;
  let s = wallet({ buckets: { spend: 100 * left, savings: 200 } });
  assert.deepEqual([getBudget(s).dailyLimit, getBudget(s).spentToday], [100, 0]);
  s = applyExpense(s, 40, "Food", "");
  assert.deepEqual([getBudget(s).dailyLimit, getBudget(s).spentToday], [100, 40]);
  s = applyExpense(s, 100 * left, "Food", ""); // far past everything there is
  assert.equal(getBudget(s).dailyLimit, 100);
  s = applyIncome(s, 1000 * left, "Salary", "");
  assert.equal(getBudget(s).dailyLimit, 1100); // 100 a day at the start + 1000 a day of new income
  // seen from the next day of a longer month, yesterday's spending is simply gone
  const spent = spendOn(wallet({ buckets: { spend: 1000, savings: 0 } }), "2026-04-20", 100);
  assert.deepEqual([getBudget(spent, day(2026, 4, 21)).dailyLimit, getBudget(spent, day(2026, 4, 21)).spentToday], [90, 0]);
});

test("quick add offers only repeated, recent expenses", () => {
  let s = wallet();
  for (const [date, amount, note] of [
    ["2026-04-01", 20, "Tea"], ["2026-04-02", 20, "tea"], ["2026-04-03", 20, "Tea"],
    ["2026-04-01", 50, "Bus"], ["2026-04-09", 50, "Bus"],
    ["2026-04-05", 999, "Shoes"],
    ["2025-01-01", 10, "Old"], ["2025-01-02", 10, "Old"],
  ] as const) s = applyExpense(s, amount, "Food", note, date);
  s = applyVaultMove(applyVaultMove(applyIncome(s, 9000, "Salary", ""), 5, "deposit"), 5, "deposit");
  assert.deepEqual(getFrequentExpenses(s, 4, day(2026, 4, 10)), [
    { category: "Food", note: "Tea", amount: 20 },
    { category: "Food", note: "Bus", amount: 50 },
  ]);
});

test("a planned number of days sets the limit, across month end, and counts down", () => {
  const rent = { id: "r", name: "Rent", amount: 400, frequency: "monthly" as const, dayOfMonth: 5, bucket: "spend" as const, enabled: true };
  const s = wallet({ buckets: { spend: 1000, savings: 0 }, autoRules: [rent] });
  const now = day(2026, 4, 28); // 3 days left in April
  assert.deepEqual([getBudget(s, now).remainingDays, getBudget(s, now).billsDue], [3, 0]);
  const planned = setBudgetDays(s, 20, now); // reaches rent on 5 May
  const b = getBudget(planned, now);
  assert.deepEqual([planned.budgetUntil, b.remainingDays, b.billsDue, b.dailyLimit], ["2026-05-17", 20, 400, 30]);
  assert.equal(getPlannedDays(planned, day(2026, 4, 30)), 18);
  // ended or cleared: back to month end
  assert.equal(getPlannedDays(planned, day(2026, 5, 18)), null);
  assert.equal(getBudget(planned, day(2026, 5, 18)).remainingDays, 14);
  for (const none of [0, -4, NaN]) assert.equal(setBudgetDays(planned, none, now).budgetUntil, undefined);
});

test("late salary raises the limit for the planned days that are left", () => {
  const s = setBudgetDays(wallet({ buckets: { spend: 300, savings: 0 } }), 30);
  assert.equal(getBudget(s).dailyLimit, 10);
  assert.equal(getBudget(applyIncome(s, 3000, "Salary", "Nov salary")).dailyLimit, 110);
});

test("an overdrawn balance gives a zero budget, never a negative or invented one", () => {
  const over = getBudget(wallet({ buckets: { spend: -500, savings: 300 } }));
  assert.deepEqual([over.spendable, over.dailyLimit], [0, 0]);
});

test("bills still due this month are kept out of the daily limit", () => {
  const rule = { id: "r", name: "Rent", amount: 400, frequency: "monthly" as const, bucket: "spend" as const, enabled: true };
  const s = wallet({
    buckets: { spend: 1000, savings: 0 },
    autoRules: [
      { ...rule, dayOfMonth: 25 }, // still to come
      { ...rule, id: "past", dayOfMonth: 5 },
      { ...rule, id: "paused", dayOfMonth: 26, enabled: false },
    ],
  });
  const b = getBudget(s, day(2026, 4, 21));
  assert.deepEqual([b.billsDue, b.spendable, b.dailyLimit], [400, 600, 60]);
});

test("deleting any entry restores the wallet exactly", () => {
  const start = wallet({ buckets: { spend: 1100, savings: 300 } });
  const cases = [
    applyIncome(start, 333.33, "Salary", ""),
    applyExpense(start, 200, "Food", ""),
    applyVaultMove(start, 250, "deposit"),
    applyVaultMove(start, 250, "withdraw"),
  ];
  for (const s of cases) {
    const undone = removeTransaction(s, s.transactions[0].id);
    assert.deepEqual(undone.buckets, start.buckets);
    assert.equal(undone.transactions.length, 0);
  }
});

test("income never goes to savings on its own, even with an old auto-save share", () => {
  const s = applyIncome(wallet({ autoSavePercent: 20 }), 1000, "Salary", "");
  assert.deepEqual(s.buckets, { spend: 1000, savings: 0 });
  assert.deepEqual(removeTransaction(s, s.transactions[0].id).buckets, { spend: 0, savings: 0 });
});

test("an income auto-saved in the past keeps its split when edited or deleted", () => {
  const old = migrateWallet(OLD_WALLET); // income "1": 1000, of which 200 went to savings
  const edited = updateTransaction(old, "1", { amount: 2000, category: "Salary", note: "", date: "2026-01-02" });
  assert.deepEqual(edited.buckets, { spend: 14200.5, savings: 9200 });
  assert.deepEqual(removeTransaction(edited, "1").buckets, { spend: 12600.5, savings: 8800 });
});

test("editing an expense moves amount and month without double counting", () => {
  let s = applyIncome(wallet(), 1000, "Salary", "", "2026-01-01");
  s = applyExpense(s, 100, "Food", "", "2026-02-03");
  const id = s.transactions[1].id;
  s = updateTransaction(s, id, {
    amount: 150,
    category: "Bills",
    note: "",
    date: "2026-01-20",
  });
  assert.deepEqual(s.buckets, { spend: 850, savings: 0 });
  const [jan, feb] = getMonthlyHistory(s, day(2026, 2, 10));
  assert.deepEqual([jan.expenses, jan.closing, feb.expenses, feb.opening], [150, 850, 0, 850]);
});

test("editing an income changes only the balance", () => {
  let s = applyIncome(wallet({ buckets: { spend: 50, savings: 0 } }), 1000, "Salary", "");
  const tx = s.transactions[0];
  s = updateTransaction(s, tx.id, { ...tx, amount: 2000 });
  assert.deepEqual(s.buckets, { spend: 2050, savings: 0 });
});

test("backup round-trips, and bad files are refused", () => {
  const s = applyIncome(wallet(), 1000, "Salary", "");
  assert.deepEqual(parseBackup(JSON.stringify(s)), JSON.parse(JSON.stringify(s)));
  for (const bad of ["", "{}", "null", "[1]", '{"buckets":{"needs":1}}']) {
    assert.equal(parseBackup(bad), null);
  }
});

test("category limits count only this month's spending in that category", () => {
  let s = wallet({ buckets: { spend: 9000, savings: 0 }, categoryLimits: { Food: 1000 } });
  s = applyExpense(s, 700, "Food", "", "2026-01-31");
  s = applyExpense(s, 300, "Food", "", "2026-02-01");
  s = applyExpense(s, 900, "Bills", "", "2026-02-01");
  assert.deepEqual(getCategoryLimits(s, day(2026, 2, 2)), [{ category: "Food", limit: 1000, spent: 300 }]);
});

test("warns when an expense passes its category limit, unless it is for another month", () => {
  const s = wallet({ buckets: { spend: 90000, savings: 0 }, categoryLimits: { Food: 100 } });
  const fmt = (n: number) => String(Math.abs(n));
  assert.match(getExpenseWarnings(s, 150, "Food", fmt).join(), /50 over this category/);
  assert.deepEqual(getExpenseWarnings(s, 150, "Food", fmt, "2020-01-01"), []);
});

test("a day-31 bill is due on the last day of short months, once a month", () => {
  const rule = {
    id: "r", name: "Rent", amount: 1, frequency: "monthly" as const, dayOfMonth: 31,
    bucket: "spend" as const, enabled: true,
  };
  const dates = getDueDates(rule, 90, day(2026, 1, 31)).map((d) => `${d.getMonth() + 1}/${d.getDate()}`);
  assert.deepEqual(dates, ["2/28", "3/31", "4/30"]);
  assert.equal(getDueDates({ ...rule, enabled: false }, 90).length, 0);
});

const OLD_WALLET = {
  buckets: { needs: 14000.5, spend: -600, savings: 9000 },
  bucketSplit: { needs: 50, spend: 30, savings: 20 },
  transactions: [
    { id: "1", date: "2026-01-02", type: "income", category: "Salary", note: "Salary", amount: 1000, bucket: "spend", allocation: { needs: 500, spend: 300, savings: 200 } },
    { id: "2", date: "2026-01-05", type: "auto", category: "Rent", note: "Auto-deduct: Rent", amount: -800, bucket: "needs", isAuto: true },
    { id: "3", date: "2026-01-06", type: "expense", category: "Vault Transfer", note: "Moved to Vault", amount: -50, bucket: "spend" },
  ],
  autoRules: [{ id: "r", name: "Rent", amount: 800, frequency: "monthly", dayOfMonth: 5, bucket: "needs", enabled: true }],
  selfTaxRule: { enabled: true, triggerCategory: "Shopping", penaltyAmount: 100, targetBucket: "savings" },
  monthlyIncome: 1000,
  minSavingsTarget: 500,
  currency: "INR",
  lastCheckedDate: "2026-01-10",
};

test("moving an old wallet over keeps every rupee and every entry", () => {
  const s = migrateWallet(OLD_WALLET);
  assert.deepEqual(s.buckets, { spend: 13400.5, savings: 9000 });
  assert.deepEqual([s.transactions.length, s.autoSavePercent], [3, 20]);
  assert.deepEqual([s.transactions[1].category, s.transactions[1].note], ["Bills", "Rent"]);
  assert.equal(s.autoRules[0].bucket, "spend");
  assert.equal(s.lastCheckedDate, "2026-01-10");
  // deleting the old income takes back exactly what it added
  assert.deepEqual(removeTransaction(s, "1").buckets, { spend: 12600.5, savings: 8800 });
  assert.deepEqual(migrateWallet(JSON.parse(JSON.stringify(s))), JSON.parse(JSON.stringify(s)));
});

test("backups from the older version still restore", () => {
  assert.deepEqual(parseBackup(JSON.stringify(OLD_WALLET)), migrateWallet(OLD_WALLET));
});

test("a new wallet is completely empty", () => {
  const s = emptyWallet();
  assert.deepEqual([s.buckets, s.transactions, s.autoRules], [{ spend: 0, savings: 0 }, [], []]);
});

test("clearing transactions zeroes the money but keeps the setup", () => {
  const s = clearTransactions(applyIncome(migrateWallet(OLD_WALLET), 500, "Salary", ""));
  assert.deepEqual([totalOf(s.buckets), s.transactions.length], [0, 0]);
  assert.deepEqual(s.autoRules.length, 1);
});

test("deleting several entries at once leaves only the rest counted", () => {
  let s = applyIncome(wallet(), 1000, "Salary", "");
  for (const n of [10, 20, 30]) s = applyExpense(s, n, "Food", "");
  s = s.transactions.slice(1, 3).map((t) => t.id).reduce(removeTransaction, s);
  assert.equal(totalOf(s.buckets), 970);
});

test("putting money in savings keeps the total, and only the rest can be spent", () => {
  const before = wallet({ buckets: { spend: 1000, savings: 0 } });
  const s = applyVaultMove(before, 300, "deposit");
  assert.equal(getCurrentMonth(s).closing, 1000);
  assert.equal(getBudget(s).spendable, 700);
});

test("every expense past a limit warns, and is still added", () => {
  const fmt = (n: number) => String(Math.round(Math.abs(n)));
  let s = setBudgetDays(wallet({ buckets: { spend: 1000, savings: 100 } }), 10); // 100 a day
  assert.deepEqual(getExpenseWarnings(s, 100, "Food", fmt), []);
  s = applyExpense(s, 100, "Food", "");
  for (const over of [20, 40, 60]) {
    assert.deepEqual(getExpenseWarnings(s, 20, "Food", fmt), [`${over} over today's limit`]);
    s = applyExpense(s, 20, "Food", "");
  }
  assert.equal(s.buckets.spend, 840);
  assert.deepEqual(getExpenseWarnings(s, 20, "Food", fmt, "2020-01-01"), []); // not today
  assert.match(getExpenseWarnings(s, 900, "Food", fmt)[1], /60 has to come from your savings/);
  assert.match(getExpenseWarnings(s, 1000, "Food", fmt)[1], /60 more than you have/);
});
