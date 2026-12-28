"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import {
  WalletState,
  Transaction,
  AutoRule,
  Buckets,
} from "@/types";
import { formatINR, isoDateString, getDaysBetween, parseISODate } from "@/utils/currency";
import {
  TransactionChanges,
  applyExpense,
  applyIncome,
  applyVaultMove,
  clearTransactions,
  getExpenseWarnings,
  setBudgetDays,
  isRuleDue,
  removeTransaction,
  updateTransaction,
} from "@/utils/finance";
import { parseBackup } from "@/utils/backup";
import { emptyWallet, migrateWallet } from "@/utils/migrate";
import { exportWalletPDF } from "@/utils/pdfExport";

const STORAGE_KEY = "flowwallet_v1";
// Untouched copy of the data as it was before the move to version 2
const OLD_COPY_KEY = "flowwallet_v1_original";

function generateId(): string {
  return `${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

const EMPTY_STATE = emptyWallet();

function loadState(): WalletState {
  if (typeof window === "undefined") return EMPTY_STATE;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return EMPTY_STATE;
    const data = JSON.parse(raw);
    if (data.version !== 2 && !localStorage.getItem(OLD_COPY_KEY)) {
      localStorage.setItem(OLD_COPY_KEY, raw);
    }
    return migrateWallet(data);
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
}

export interface UndoNotice {
  text: string;
  warnings: string[]; // limits this change crossed
  before: WalletState;
}

export function useWalletStore() {
  const [state, setStateRaw] = useState<WalletState>(EMPTY_STATE);
  const [loaded, setLoaded] = useState(false);
  const [autoDeductSummaries, setAutoDeductSummaries] = useState<AutoDeductSummary[]>([]);
  const [today, setToday] = useState(() => isoDateString(new Date()));
  const [undoNotice, setUndoNotice] = useState<UndoNotice | null>(null);
  const initialized = useRef(false);
  const latest = useRef(state);
  latest.current = state;

  // Load from localStorage on mount
  useEffect(() => {
    if (initialized.current) return;
    initialized.current = true;
    const loaded = loadState();
    setStateRaw(loaded);
    setLoaded(true);
  }, []);

  const setState = useCallback((updater: (prev: WalletState) => WalletState) => {
    setUndoNotice(null); // undoing past a later change would lose that change
    setStateRaw((prev) => {
      const next = updater(prev);
      saveState(next);
      return next;
    });
  }, []);

  const setStateWithUndo = useCallback(
    (
      text: string,
      updater: (prev: WalletState) => WalletState,
      warnings: string[] = []
    ) => {
      const before = latest.current;
      setState(updater);
      setUndoNotice({ text, warnings, before });
    },
    [setState]
  );

  const undo = useCallback(() => {
    if (undoNotice) setState(() => undoNotice.before);
  }, [undoNotice, setState]);

  const dismissUndo = useCallback(() => setUndoNotice(null), []);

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
            category: "Bills",
            note: rule.name,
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
      setStateWithUndo(`Added ${note || category}, ${formatINR(amount)}`, (prev) =>
        applyIncome(prev, amount, category, note, date)
      );
    },
    [setStateWithUndo]
  );

  const addExpense = useCallback(
    (amount: number, category: string, note: string, date?: string) => {
      setStateWithUndo(
        `Added ${note || category}, ${formatINR(amount)}`,
        (prev) => applyExpense(prev, amount, category, note, date),
        getExpenseWarnings(latest.current, amount, category, formatINR, date)
      );
    },
    [setStateWithUndo]
  );

  const editTransaction = useCallback(
    (id: string, changes: TransactionChanges) => {
      const { amount, category, date } = changes;
      const isExpense = latest.current.transactions.some((t) => t.id === id && t.amount < 0);
      const without = removeTransaction(latest.current, id);
      setStateWithUndo(
        "Changes saved",
        (prev) => updateTransaction(prev, id, changes),
        isExpense ? getExpenseWarnings(without, amount, category, formatINR, date) : []
      );
    },
    [setStateWithUndo]
  );

  const deleteTransactions = useCallback(
    (ids: string[]) =>
      setStateWithUndo(
        ids.length === 1 ? "Transaction deleted" : `${ids.length} transactions deleted`,
        (prev) => ids.reduce(removeTransaction, prev)
      ),
    [setStateWithUndo]
  );

  const deleteAllTransactions = useCallback(
    () => setStateWithUndo("All transactions deleted", clearTransactions),
    [setStateWithUndo]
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
    a.download = `wallet-backup-${isoDateString(new Date())}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setState((prev) => ({ ...prev, lastBackupDate: isoDateString(new Date()) }));
  }, [state, setState]);

  const exportPDF = useCallback(() => {
    exportWalletPDF(state);
  }, [state]);

  const transferToVault = useCallback(
    (amount: number) =>
      setStateWithUndo(`Moved ${formatINR(amount)} to savings`, (prev) =>
        applyVaultMove(prev, amount, "deposit")
      ),
    [setStateWithUndo]
  );

  const withdrawFromVault = useCallback(
    (amount: number) =>
      setStateWithUndo(`Moved ${formatINR(amount)} from savings`, (prev) =>
        applyVaultMove(prev, amount, "withdraw")
      ),
    [setStateWithUndo]
  );

  const updateBudgetDays = useCallback(
    (days: number) => setState((prev) => setBudgetDays(prev, days)),
    [setState]
  );

  /** Replaces everything with the backup. Returns false, changing nothing, if it isn't one. */
  const importBackup = useCallback(
    (json: string): boolean => {
      const backup = parseBackup(json);
      if (!backup) return false;
      setAutoDeductSummaries([]);
      setState(() => backup);
      return true;
    },
    [setState]
  );

  const resetToDefaults = useCallback(() => {
    setAutoDeductSummaries([]);
    localStorage.removeItem(OLD_COPY_KEY);
    setStateWithUndo("App reset", emptyWallet);
  }, [setStateWithUndo]);

  const dismissAutoDeductSummaries = useCallback(() => {
    setAutoDeductSummaries([]);
  }, []);

  return {
    state,
    loaded,
    undoNotice,
    undo,
    dismissUndo,
    autoDeductSummaries,
    dismissAutoDeductSummaries,
    addIncome,
    addExpense,
    editTransaction,
    deleteTransactions,
    deleteAllTransactions,
    addAutoRule,
    updateAutoRule,
    deleteAutoRule,
    setCategoryLimit,
    exportBackup,
    exportPDF,
    transferToVault,
    withdrawFromVault,
    updateBudgetDays,
    importBackup,
    resetToDefaults,
  };
}
