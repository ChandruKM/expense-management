import { ChevronRight } from "lucide-react";
import { formatINR } from "@/utils/currency";
import { Budget } from "@/utils/finance";

interface TodayCardProps {
  budget: Budget;
  onOpen: () => void;
}

export function TodayCard({ budget, onOpen }: TodayCardProps) {
  const { dailyLimit, spentToday } = budget;
  const over = spentToday - dailyLimit;
  const ratio = dailyLimit > 0 ? spentToday / dailyLimit : spentToday > 0 ? 1 : 0;
  const color = over > 0 ? "bg-danger" : ratio >= 0.8 ? "bg-amber-500" : "bg-brand";

  return (
    <button
      onClick={onOpen}
      className="surface-card w-full p-4 text-left space-y-3 transition-colors hover:bg-raised/60"
    >
      <span className="flex items-center justify-between text-sm font-bold text-ink">
        Today
        <ChevronRight size={16} className="text-muted" />
      </span>
      <span className="flex items-end justify-between gap-3 tabular-nums">
        <span>
          <span className="block text-xs text-muted">Spent</span>
          <span className="block text-3xl font-extrabold tracking-tight text-ink">
            {formatINR(spentToday)}
          </span>
        </span>
        <span className="text-right">
          <span className="block text-xs text-muted">Limit</span>
          <span className="block text-lg font-bold text-soft">{formatINR(dailyLimit)}</span>
        </span>
      </span>
      <span className="block h-2.5 rounded-full bg-raised overflow-hidden">
        <span
          className={`bar-grow block h-full rounded-full transition-all duration-300 ${color}`}
          style={{ width: `${Math.min(100, ratio * 100)}%` }}
        />
      </span>
      {Math.round(over) > 0 && (
        <span className="block text-xs font-medium text-bad tabular-nums">
          {formatINR(over)} over today&apos;s limit
        </span>
      )}
    </button>
  );
}
