// Core data types

/** "spend" is the everyday balance, "savings" is money set aside. */
export type BucketKey = "spend" | "savings";
export type Buckets = Record<BucketKey, number>;

export type TransactionType = "income" | "expense" | "auto" | "self-tax" | "transfer";

export interface Transaction {
  id: string;
  date: string; // YYYY-MM-DD
  type: TransactionType;
  category: string;
  note: string;
  amount: number; // positive = income, negative = expense
  bucket: BucketKey;
  isAuto?: boolean;
  ruleId?: string;
  allocation?: Buckets; // how an income was split between balance and savings
  linkedTo?: string; // old self-tax rows: the expense that triggered them
}

export type AutoRuleFrequency = "monthly" | "daily";

export interface AutoRule {
  id: string;
  name: string;
  amount: number;
  frequency: AutoRuleFrequency;
  dayOfMonth?: number; // 1-31 for monthly
  bucket: BucketKey;
  enabled: boolean;
}

export interface WalletState {
  version: 2;
  buckets: Buckets;
  autoSavePercent: number; // from the old auto-save: only used for incomes saved without an allocation
  transactions: Transaction[];
  autoRules: AutoRule[];
  categoryLimits: Record<string, number>; // monthly spending limit per category
  budgetUntil?: string; // YYYY-MM-DD the balance has to last to; month end if unset or past
  currency: string; // "INR"
  lastCheckedDate: string; // YYYY-MM-DD
  lastBackupDate?: string; // YYYY-MM-DD
}
