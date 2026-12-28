"use client";

interface SegmentedProps<T extends string> {
  options: readonly { id: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  label: string;
}

export function Segmented<T extends string>({ options, value, onChange, label }: SegmentedProps<T>) {
  return (
    <div
      role="group"
      aria-label={label}
      className="flex gap-1 bg-app p-1 rounded-xl border border-line"
    >
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          aria-pressed={value === o.id}
          onClick={() => onChange(o.id)}
          className={`btn-tap flex-1 px-3 py-2 rounded-lg text-xs font-semibold transition-colors ${
            value === o.id ? "bg-brand text-onbrand" : "text-muted"
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
