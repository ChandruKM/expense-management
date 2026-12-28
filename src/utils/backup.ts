import type { WalletState } from "@/types";

const BUCKETS = ["needs", "spend", "savings"];

function hasBuckets(value: unknown): boolean {
  return (
    typeof value === "object" &&
    value !== null &&
    BUCKETS.every((k) => Number.isFinite((value as Record<string, unknown>)[k]))
  );
}

/** Reads a backup file, or returns null if it isn't a usable wallet backup. */
export function parseBackup(json: string): Partial<WalletState> | null {
  try {
    const data = JSON.parse(json);
    const valid =
      hasBuckets(data?.buckets) &&
      hasBuckets(data.bucketSplit) &&
      Array.isArray(data.autoRules) &&
      Array.isArray(data.transactions) &&
      /^\d{4}-\d{2}-\d{2}$/.test(data.lastCheckedDate) &&
      data.transactions.every(
        (t: Record<string, unknown>) =>
          t &&
          typeof t.id === "string" &&
          typeof t.category === "string" &&
          typeof t.note === "string" &&
          BUCKETS.includes(t.bucket as string) &&
          Number.isFinite(t.amount) &&
          /^\d{4}-\d{2}-\d{2}$/.test(String(t.date))
      );
    return valid ? data : null;
  } catch {
    return null;
  }
}
