"use client";

import { categoryStyle, shortCategory } from "./categories";

interface CategoryPickerProps {
  categories: string[];
  value: string;
  onChange: (category: string) => void;
}

export function CategoryPicker({ categories, value, onChange }: CategoryPickerProps) {
  return (
    <div className="grid grid-cols-4 gap-2" role="group" aria-label="Category">
      {categories.map((c) => {
        const { Icon, color } = categoryStyle(c);
        const active = c === value;
        return (
          <button
            key={c}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(c)}
            className={`btn-tap min-w-0 flex flex-col items-center gap-1.5 px-0.5 py-2.5 rounded-xl border transition-colors ${
              active ? "border-emerald-400 bg-emerald-400/10" : "border-zinc-800"
            }`}
          >
            <Icon size={18} style={{ color }} />
            <span
              className={`max-w-full truncate text-[11px] tracking-tight font-medium ${
                active ? "text-white" : "text-zinc-400"
              }`}
            >
              {shortCategory(c)}
            </span>
          </button>
        );
      })}
    </div>
  );
}
