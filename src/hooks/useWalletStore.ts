"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import {
  WalletState,
  Transaction,
  AutoRule,
  Buckets,
  BucketSplit,
  BucketKey,
} from "@/types";
import { isoDateString, getDaysBetween, parseISODate } from "@/utils/currency";
import {
  TransactionChanges,
  applyExpense,
  applyIncome,
  applyVaultMove,
  isRuleDue,
  removeTransaction,
  updateTransaction,
} from "@/utils/finance";
import { parseBackup } from "@/utils/backup";
import { exportWalletPDF } from "@/utils/pdfExport";

const STORAGE_KEY = "flowwallet_v1";

function generateId(): string {
  return `${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

const EMPTY_STATE: WalletState = {
  buckets: {
    needs: 0,
    spend: 0,
    savings: 0,
  },
  bucketSplit: {
    needs: 50,
    spend: 30,
    savings: 20,
  },
  transactions: [],
  autoRules: [],
  selfTaxRule: {
    enabled: false,
    triggerCategory: "Food Delivery / Junk",
    penaltyAmount: 100,
    targetBucket: "savings",
  },
  monthlyIncome: 0,
  minSavingsTarget: 0,
  currency: "INR",
  lastCheckedDate: isoDateString(new Date()),
};

function loadState(): WalletState {
  if (typeof window === "undefined") return EMPTY_STATE;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return EMPTY_STATE;
    const parsed = JSON.parse(raw);
    // Merge to pick up any new default fields
    return { ...EMPTY_STATE, ...parsed };
  } catch {
    return EMPTY_STATE;
  }
}

function saveState(state: WalletState): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // quota exceeded
  }
}

export interface AutoDeductSummary {
  ruleId: string;
  ruleName: string;
  amount: number;
  days: number;
  total: number;
  bucket: BucketKey;
}

export function useWalletStore() {
  const [state, setStateRaw] = useState<WalletState>(EMPTY_STATE);
  const [loaded, setLoaded] = useState(false);
  const [autoDeductSummaries, setAutoDeductSummaries] = useState<AutoDeductSummary[]>([]);
  const [today, setToday] = useState(() => isoDateString(new Date()));
  const initialized = useRef(false);

  // Load from localStorage on mount
  useEffect(() => {
    if (initialized.current) return;
    initialized.current = true;
    const loaded = loadState();
    setStateRaw(loaded);
    setLoaded(true);
  }, []);

  const setState = useCallback((updater: (prev: WalletState) => WalletState) => {
    setStateRaw((prev) => {
      const next = updater(prev);
      saveState(next);
      return next;
    });
  }, []);

  // Notice a new day (or month) even if the installed app was never closed
  useEffect(() => {
    const check = () => setToday(isoDateString(new Date()));
    check();
    const timer = setInterval(check, 60000);
    document.addEventListener("visibilitychange", check);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
    };
  }, []);

  // Process auto-deductions on load and whenever the day changes
  useEffect(() => {
    if (!loaded) return;
    if (state.lastCheckedDate === today) return;

    const missedDates = getDaysBetween(state.lastCheckedDate, today);
    if (missedDates.length === 0) return;

    const summaryMap: Record<string, AutoDeductSummary> = {};
    const newTransactions: Transaction[] = [];
    const newBuckets: Buckets = { ...state.buckets };

    for (const dateStr of missedDates) {
      const date = parseISODate(dateStr);

      for (const rule of state.autoRules) {
        if (isRuleDue(rule, date)) {
          newTransactions.push({
            id: generateId(),
            date: dateStr,
            type: "auto",
            category: rule.name,
            note: `Auto-deduct: ${rule.name}`,
            amount: -rule.amount,
            bucket: rule.bucket,
            isAuto: true,
            ruleId: rule.id,
          });
          newBuckets[rule.bucket] = newBuckets[rule.bucket] - rule.amount;

          if (!summaryMap[rule.id]) {
            summaryMap[rule.id] = {
              ruleId: rule.id,
              ruleName: rule.name,
              amount: rule.amount,
              days: 0,
              total: 0,
              bucket: rule.bucket,
            };
          }
          summaryMap[rule.id].days += 1;
          summaryMap[rule.id].total += rule.amount;
        }
      }
    }

    if (newTransactions.length > 0) {
      setState((prev) => ({
        ...prev,
        buckets: newBuckets,
        transactions: [...prev.transactions, ...newTransactions],
        lastCheckedDate: today,
      }));
      setAutoDeductSummaries(Object.values(summaryMap));
    } else {
      setState((prev) => ({ ...prev, lastCheckedDate: today }));
    }
  }, [loaded, today]); // eslint-disable-line react-hooks/exhaustive-deps

  // --- ACTIONS ---

  const addIncome = useCallback(
    (amount: number, category: string, note: string, date?: string) => {
      setState((prev) => applyIncome(prev, amount, category, note, date));
    },
    [setState]
  );

  const addExpense = useCallback(
    (amount: number, category: string, note: string, bucket?: BucketKey, date?: string) => {
      setState((prev) => applyExpense(prev, amount, category, note, bucket, date));
    },
    [setState]
  );

  const editTransaction = useCallback(
    (id: string, changes: TransactionChanges) =>
      setState((prev) => updateTransaction(prev, id, changes)),
    [setState]
  );

  const deleteTransaction = useCallback(
    (id: string) => setState((prev) => removeTransaction(prev, id)),
    [setState]
  );

  const addAutoRule = useCallback(
    (rule: Omit<AutoRule, "id">) => {
      setState((prev) => ({
        ...prev,
        autoRules: [...prev.autoRules, { ...rule, id: generateId() }],
      }));
    },
    [setState]
  );

  const updateAutoRule = useCallback(
    (id: string, updates: Partial<AutoRule>) => {
      setState((prev) => ({
        ...prev,
        autoRules: prev.autoRules.map((r) => (r.id === id ? { ...r, ...updates } : r)),
      }));
    },
    [setState]
  );

  const deleteAutoRule = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        autoRules: prev.autoRules.filter((r) => r.id !== id),
      }));
    },
    [setState]
  );

  const updateBucketSplit = useCallback(
    (split: BucketSplit) => {
      setState((prev) => ({ ...prev, bucketSplit: split }));
    },
    [setState]
  );

  const rebalanceBuckets = useCallback(
    (split: BucketSplit) => {
      setState((prev) => {
        const total = prev.buckets.needs + prev.buckets.spend + prev.buckets.savings;
        if (total <= 0) {
          return { ...prev, bucketSplit: split };
        }
        const needsAmt = Math.round((total * split.needs) / 100);
        const spendAmt = Math.round((total * split.spend) / 100);
        const savingsAmt = total - needsAmt - spendAmt;
        return {
          ...prev,
          bucketSplit: split,
          buckets: {
            needs: needsAmt,
            spend: spendAmt,
            savings: savingsAmt,
          },
        };
      });
    },
    [setState]
  );

  /** A limit of 0 removes it. */
  const setCategoryLimit = useCallback(
    (category: string, limit: number) => {
      setState((prev) => {
        const categoryLimits = { ...prev.categoryLimits };
        if (limit > 0) categoryLimits[category] = limit;
        else delete categoryLimits[category];
        return { ...prev, categoryLimits };
      });
    },
    [setState]
  );

  const exportBackup = useCallback(() => {
    const json = JSON.stringify(state, null, 2);
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `flowwallet-backup-${isoDateString(new Date())}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setState((prev) => ({ ...prev, lastBackupDate: isoDateString(new Date()) }));
  }, [state, setState]);

  const exportPDF = useCallback(() => {
    exportWalletPDF(state);
  }, [state]);

  const transferToVault = useCallback(
    (amount: number) => setState((prev) => applyVaultMove(prev, amount, "deposit")),
    [setState]
  );

  const withdrawFromVault = useCallback(
    (amount: number) => setState((prev) => applyVaultMove(prev, amount, "withdraw")),
    [setState]
  );

  const updateMinSavingsTarget = useCallback(
    (amount: number) => {
      setState((prev) => ({ ...prev, minSavingsTarget: Math.max(0, amount) }));
    },
    [setState]
  );

  /** Replaces everything with the backup. Returns false, changing nothing, if it isn't one. */
  const importBackup = useCallback(
    (json: string): boolean => {
      const backup = parseBackup(json);
      if (!backup) return false;
      setAutoDeductSummaries([]);
      setState(() => ({ ...EMPTY_STATE, ...backup }));
      return true;
    },
    [setState]
  );

  const resetToDefaults = useCallback(() => {
    setAutoDeductSummaries([]);
    setState(() => ({
      ...EMPTY_STATE,
      lastCheckedDate: isoDateString(new Date()),
    }));
  }, [setState]);

  const dismissAutoDeductSummaries = useCallback(() => {
    setAutoDeductSummaries([]);
  }, []);

  return {
    state,
    loaded,
    autoDeductSummaries,
    dismissAutoDeductSummaries,
    addIncome,
    addExpense,
    editTransaction,
    deleteTransaction,
    addAutoRule,
    updateAutoRule,
    deleteAutoRule,
    updateBucketSplit,
    rebalanceBuckets,
    setCategoryLimit,
    exportBackup,
    exportPDF,
    transferToVault,
    withdrawFromVault,
    updateMinSavingsTarget,
    importBackup,
    resetToDefaults,
  };
}
