import type { AutoRule, Buckets, Transaction, WalletState } from "@/types";
import { isoDateString } from "./currency";

export function emptyWallet(): WalletState {
  return {
    version: 2,
    buckets: { spend: 0, savings: 0 },
    autoSavePercent: 0,
    transactions: [],
    autoRules: [],
    categoryLimits: {},
    minSavingsTarget: 0,
    currency: "INR",
    lastCheckedDate: isoDateString(new Date()),
  };
}

type OldBuckets = Buckets & { needs?: number };
const AUTO_PREFIX = "Auto-deduct: ";

function mergeNeeds(b: OldBuckets): Buckets {
  return {
    spend: Math.round((b.spend + (b.needs ?? 0)) * 100) / 100,
    savings: b.savings,
  };
}

/**
 * Version 1 kept three pockets: needs, spend and savings. Needs and spend are now one
 * balance, so the total never changes. Safe to run on data that is already version 2.
 */
export function migrateWallet(data: Record<string, unknown>): WalletState {
  if (data.version === 2) return { ...emptyWallet(), ...data } as WalletState;

  const old = data as {
    buckets: OldBuckets;
    bucketSplit?: { savings: number };
    transactions?: Transaction[];
    autoRules?: AutoRule[];
    categoryLimits?: Record<string, number>;
    minSavingsTarget?: number;
    lastCheckedDate?: string;
    lastBackupDate?: string;
  };
  const bucketOf = (b: string) => (b === "savings" ? "savings" : "spend");
  const empty = emptyWallet();

  return {
    ...empty,
    buckets: mergeNeeds(old.buckets),
    autoSavePercent: Math.min(100, Math.max(0, old.bucketSplit?.savings ?? 0)),
    transactions: (old.transactions ?? []).map((t) => {
      const tx: Transaction = { ...t, bucket: bucketOf(t.bucket) };
      if (t.allocation) tx.allocation = mergeNeeds(t.allocation);
      // Bills used to be filed under their own name instead of a category
      if (t.type === "auto" && t.note.startsWith(AUTO_PREFIX)) {
        tx.note = t.note.slice(AUTO_PREFIX.length);
        tx.category = "Bills";
      }
      return tx;
    }),
    autoRules: (old.autoRules ?? []).map((r) => ({ ...r, bucket: bucketOf(r.bucket) })),
    categoryLimits: old.categoryLimits ?? {},
    minSavingsTarget: old.minSavingsTarget ?? 0,
    lastCheckedDate: old.lastCheckedDate ?? empty.lastCheckedDate,
    lastBackupDate: old.lastBackupDate,
  };
}
