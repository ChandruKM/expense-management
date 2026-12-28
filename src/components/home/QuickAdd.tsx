import { formatINR } from "@/utils/currency";
import { FrequentExpense } from "@/utils/finance";
import { categoryStyle, shortCategory } from "@/components/transactions/categories";

interface QuickAddProps {
  items: FrequentExpense[];
  onAdd: (item: FrequentExpense) => void;
}

/** The user's own repeated expenses, added for today with one tap. */
export function QuickAdd({ items, onAdd }: QuickAddProps) {
  if (items.length === 0) return null;
  return (
    <section className="space-y-2">
      <h2 className="text-sm font-bold text-white px-1">Quick add</h2>
      <div className="grid grid-cols-2 gap-2">
        {items.map((item) => {
          const { Icon, color } = categoryStyle(item.category);
          const name = shortCategory(item.note || item.category);
          return (
            <button
              key={`${item.category}|${item.note}|${item.amount}`}
              onClick={() => onAdd(item)}
              aria-label={`Add ${name} ${formatINR(item.amount)}`}
              className="btn-tap surface-card min-w-0 h-12 px-3 flex items-center gap-2 transition-colors hover:bg-zinc-800/60"
            >
              <Icon size={16} style={{ color }} className="flex-shrink-0" />
              <span className="flex-1 min-w-0 truncate text-left text-sm font-medium text-white">
                {name}
              </span>
              <span className="text-sm font-bold text-white tabular-nums">
                {formatINR(item.amount)}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
