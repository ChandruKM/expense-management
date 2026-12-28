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
            className={`btn-tap min-w-0 flex flex-col items-center gap-1.5 px-0.5 py-2.5 rounded-2xl border transition-colors ${
              active ? "border-brand bg-brand/10" : "border-line"
            }`}
          >
            <span
              className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0"
              style={{ backgroundColor: `${color}22`, color }}
            >
              <Icon size={16} />
            </span>
            <span
              className={`max-w-full truncate text-[11px] tracking-tight font-medium ${
                active ? "text-ink" : "text-muted"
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
