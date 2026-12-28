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
  const color = over > 0 ? "bg-red-500" : ratio >= 0.8 ? "bg-amber-500" : "bg-emerald-400";

  return (
    <button
      onClick={onOpen}
      className="surface-card w-full p-4 text-left space-y-3 transition-colors hover:bg-zinc-800/60"
    >
      <span className="flex items-center justify-between text-sm font-bold text-white">
        Today
        <ChevronRight size={16} className="text-zinc-400" />
      </span>
      <span className="flex items-end justify-between gap-3 tabular-nums">
        <span>
          <span className="block text-xs text-zinc-400">Spent</span>
          <span className="block text-2xl font-extrabold tracking-tight text-white">
            {formatINR(spentToday)}
          </span>
        </span>
        <span className="text-right">
          <span className="block text-xs text-zinc-400">Limit</span>
          <span className="block text-lg font-bold text-zinc-300">{formatINR(dailyLimit)}</span>
        </span>
      </span>
      <span className="block h-2 rounded-full bg-zinc-800 overflow-hidden">
        <span
          className={`block h-full rounded-full transition-all duration-300 ${color}`}
          style={{ width: `${Math.min(100, ratio * 100)}%` }}
        />
      </span>
      {Math.round(over) > 0 && (
        <span className="block text-xs font-medium text-red-300 tabular-nums">
          {formatINR(over)} over today&apos;s limit
        </span>
      )}
    </button>
  );
}
