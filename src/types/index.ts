// Core data types for FlowWallet

export type BucketKey = "needs" | "spend" | "savings";

export interface Buckets {
  needs: number;    // Fixed Bills / Needs
  spend: number;    // Daily Safe-to-Spend
  savings: number;  // Locked Savings Vault
}

export interface BucketSplit {
  needs: number;    // percentage 0-100
  spend: number;    // percentage 0-100
  savings: number;  // percentage 0-100
}

export type TransactionType = "income" | "expense" | "auto" | "self-tax" | "transfer";

export interface Transaction {
  id: string;
  date: string; // ISO date string
  type: TransactionType;
  category: string;
  note: string;
  amount: number; // positive = income, negative = expense
  bucket: BucketKey;
  isAuto?: boolean;
  ruleId?: string;
  allocation?: Buckets; // how an income was split across pockets
  linkedTo?: string; // self-tax rows: the expense that triggered them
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
  lastProcessed?: string; // ISO date string
}

export interface SelfTaxRule {
  enabled: boolean;
  triggerCategory: string;
  penaltyAmount: number;
  targetBucket: BucketKey;
}

export interface WalletState {
  // Core balances
  buckets: Buckets;
  bucketSplit: BucketSplit;

  // Transactions history
  transactions: Transaction[];

  // Auto-deduct rules
  autoRules: AutoRule[];

  // Retired feature: only used to undo self-tax entries already in the history
  selfTaxRule: SelfTaxRule;

  // Settings
  monthlyIncome: number;
  categoryLimits?: Record<string, number>; // monthly spending limit per category
  lastBackupDate?: string; // YYYY-MM-DD
  minSavingsTarget: number; // 0 = no target set
  currency: string; // "INR"
  lastCheckedDate: string; // ISO date string YYYY-MM-DD
}

export const BUCKET_LABELS: Record<BucketKey, string> = {
  needs: "Fixed Bills / Needs",
  spend: "Daily Safe-to-Spend",
  savings: "Locked Savings Vault",
};
