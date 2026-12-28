"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { monthLabel } from "@/utils/currency";

interface MonthSwitcherProps {
  months: string[]; // YYYY-MM, oldest first
  value: string;
  onChange: (month: string) => void;
}

export function MonthSwitcher({ months, value, onChange }: MonthSwitcherProps) {
  const index = months.indexOf(value);
  const arrow = (step: number, label: string, Icon: typeof ChevronLeft) => (
    <button
      onClick={() => onChange(months[index + step])}
      disabled={!months[index + step]}
      aria-label={label}
      className="btn-tap w-11 h-11 flex items-center justify-center text-zinc-300 disabled:opacity-25"
    >
      <Icon size={20} />
    </button>
  );
  return (
    <div className="surface-card flex items-center justify-between">
      {arrow(-1, "Previous month", ChevronLeft)}
      <span aria-live="polite" className="text-sm font-bold text-white">
        {monthLabel(value, true)}
      </span>
      {arrow(1, "Next month", ChevronRight)}
    </div>
  );
}
