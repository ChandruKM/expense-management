import type { WalletState } from "@/types";
import { migrateWallet } from "./migrate";

const DATE = /^\d{4}-\d{2}-\d{2}$/;

/** Reads a backup file from this or the older version, or returns null if it isn't one. */
export function parseBackup(json: string): WalletState | null {
  try {
    const data = JSON.parse(json);
    const { spend, savings, needs = 0 } = data.buckets;
    const valid =
      [spend, savings, needs].every(Number.isFinite) &&
      Array.isArray(data.autoRules) &&
      data.autoRules.every(
        (r: Record<string, unknown>) => typeof r.name === "string" && Number.isFinite(r.amount)
      ) &&
      Array.isArray(data.transactions) &&
      DATE.test(data.lastCheckedDate) &&
      data.transactions.every(
        (t: Record<string, unknown>) =>
          typeof t.id === "string" &&
          typeof t.category === "string" &&
          typeof t.note === "string" &&
          ["needs", "spend", "savings"].includes(t.bucket as string) &&
          Number.isFinite(t.amount) &&
          DATE.test(String(t.date))
      );
    return valid ? migrateWallet(data) : null;
  } catch {
    return null;
  }
}
