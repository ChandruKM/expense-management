import test from "node:test";
import assert from "node:assert/strict";
import type { Transaction, WalletState } from "@/types";
import {
  applyExpense,
  applyIncome,
  applyVaultMove,
  clearTransactions,
  getBudget,
  getBudgetForDays,
  getCategoryLimits,
  getDueDates,
  getFrequentExpenses,
  getCurrentMonth,
  getExpenseWarnings,
  getMonthlyHistory,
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
  s = applyIncome(s, 1000 * left, "Salary", ""); // 20% is auto-saved
  assert.equal(getBudget(s).dailyLimit, 900);
  // seen from the next day of a longer month, yesterday's spending is simply gone
  const spent = spendOn(wallet({ buckets: { spend: 1000, savings: 0 } }), "2026-04-20", 100);
  assert.deepEqual([getBudget(spent, day(2026, 4, 21)).dailyLimit, getBudget(spent, day(2026, 4, 21)).spentToday], [90, 0]);
});

test("spending today past the target shows up as a shortfall", () => {
  const s = wallet({ buckets: { spend: 1000, savings: 0 }, minSavingsTarget: 400 });
  const b = getBudget(applyExpense(s, 700, "Food", ""));
  assert.deepEqual([b.protectedAmount, b.shortfall, b.status], [300, 100, "short"]);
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

test("budget for N days never promises more than is spendable", () => {
  const b = getBudget(wallet({ buckets: { spend: 1000, savings: 0 } }), day(2026, 4, 21));
  assert.deepEqual([1, 2, 5, 10, 15].map((d) => Math.round(getBudgetForDays(b, d).total)), [
    100, 200, 500, 1000, 1000,
  ]);
  assert.equal(Math.round(getBudgetForDays(b, 20).perDay), 50);
});

test("the target uses the vault first, then holds back Spend", () => {
  const now = day(2026, 4, 21);
  const buckets = { spend: 1000, savings: 600 };
  const covered = getBudget(wallet({ buckets, minSavingsTarget: 500 }), now);
  assert.deepEqual([covered.held, covered.spendable, covered.status], [0, 1000, "safe"]);
  const held = getBudget(wallet({ buckets, minSavingsTarget: 900 }), now);
  assert.deepEqual([held.held, held.protectedAmount, held.dailyLimit], [300, 900, 70]);
  const short = getBudget(wallet({ buckets, minSavingsTarget: 2000 }), now);
  assert.deepEqual([short.shortfall, short.spendable, short.status], [400, 0, "short"]);
});

test("withdrawing below the target does not free that money for spending", () => {
  const before = wallet({ buckets: { spend: 100, savings: 500 }, minSavingsTarget: 500 });
  const after = applyVaultMove(before, 300, "withdraw");
  assert.equal(getBudget(after).spendable, getBudget(before).spendable);
});

test("an overdrawn balance gives a zero budget, never a negative or invented one", () => {
  const over = getBudget(wallet({ buckets: { spend: -500, savings: 300 } }));
  assert.deepEqual([over.spendable, over.dailyLimit, over.protectedAmount], [0, 0, 0]);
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

test("warns before an expense breaks the target or overdraws", () => {
  const fmt = (n: number) => String(Math.abs(n));
  const s = wallet({ buckets: { spend: 1000, savings: 0 }, minSavingsTarget: 400 });
  assert.match(getExpenseWarnings(s, 700, "Food", fmt)[0].text, /100 below your 400/);
  assert.match(getExpenseWarnings(s, 1500, "Food", fmt)[1].text, /500 more than you have/);
  assert.deepEqual(getExpenseWarnings(s, 1, "Food", fmt), []);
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

test("income is reversed with the share it was added with, not today's", () => {
  const s = { ...applyIncome(wallet(), 1000, "Salary", ""), autoSavePercent: 0 };
  assert.deepEqual(removeTransaction(s, s.transactions[0].id).buckets, { spend: 0, savings: 0 });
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
  assert.deepEqual(s.buckets, { spend: 650, savings: 200 });
  const [jan, feb] = getMonthlyHistory(s, day(2026, 2, 10));
  assert.deepEqual([jan.expenses, jan.closing, feb.expenses, feb.opening], [150, 850, 0, 850]);
});

test("editing an income re-splits only the income", () => {
  let s = applyIncome(wallet({ buckets: { spend: 50, savings: 0 } }), 1000, "Salary", "");
  const tx = s.transactions[0];
  s = updateTransaction(s, tx.id, { ...tx, amount: 2000 });
  assert.deepEqual(s.buckets, { spend: 1650, savings: 400 });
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
  assert.match(getExpenseWarnings(s, 150, "Food", fmt)[0].text, /50 over/);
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
  assert.deepEqual([s.transactions.length, s.autoSavePercent, s.minSavingsTarget], [3, 20, 500]);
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
  assert.deepEqual([s.autoRules.length, s.minSavingsTarget], [1, 500]);
});

test("deleting several entries at once leaves only the rest counted", () => {
  let s = applyIncome(wallet(), 1000, "Salary", "");
  for (const n of [10, 20, 30]) s = applyExpense(s, n, "Food", "");
  s = s.transactions.slice(1, 3).map((t) => t.id).reduce(removeTransaction, s);
  assert.equal(totalOf(s.buckets), 970);
});
