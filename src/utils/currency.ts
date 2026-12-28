// Currency and formatting utilities

export function formatINR(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Math.abs(amount));
}

/** Like formatINR, but keeps the minus sign on negative balances. */
export function formatBalance(amount: number): string {
  return `${Math.round(amount) < 0 ? "-" : ""}${formatINR(amount)}`;
}

export function formatINRSigned(amount: number): string {
  const sign = amount < 0 ? "-" : "+";
  return `${sign}${formatINR(amount)}`;
}

export function getDaysInMonth(year: number, month: number): number {
  return new Date(year, month + 1, 0).getDate();
}

export function getRemainingDaysInMonth(now: Date = new Date()): number {
  const daysInMonth = getDaysInMonth(now.getFullYear(), now.getMonth());
  return daysInMonth - now.getDate() + 1;
}

export function isoDateString(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function parseISODate(str: string): Date {
  const [y, m, d] = str.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function getDaysBetween(from: string, to: string): string[] {
  const dates: string[] = [];
  const start = parseISODate(from);
  const end = parseISODate(to);
  const cur = new Date(start);
  cur.setDate(cur.getDate() + 1);
  while (cur <= end) {
    dates.push(isoDateString(cur));
    cur.setDate(cur.getDate() + 1);
  }
  return dates;
}

export function monthLabel(key: string, long = false): string {
  return parseISODate(`${key}-01`).toLocaleDateString(
    "en-IN",
    long ? { month: "long", year: "numeric" } : { month: "short" }
  );
}

export function dayLabel(iso: string): string {
  const today = new Date();
  if (iso === isoDateString(today)) return "Today";
  today.setDate(today.getDate() - 1);
  if (iso === isoDateString(today)) return "Yesterday";
  return parseISODate(iso).toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
}
