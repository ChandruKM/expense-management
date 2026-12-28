import { formatINR } from "@/utils/currency";
import { MonthSummary } from "@/utils/finance";
import { CategoryIcon } from "@/components/transactions/CategoryIcon";
import { categoryStyle, shortCategory } from "@/components/transactions/categories";

interface CategoryBreakdownProps {
  month: MonthSummary;
  limit?: number;
}

export function CategoryBreakdown({ month, limit }: CategoryBreakdownProps) {
  const { categories, expenses } = month;
  if (categories.length === 0) {
    return <p className="text-sm text-muted">No spending this month</p>;
  }
  const max = categories[0].amount;
  return (
    <ul className="space-y-4">
      {categories.slice(0, limit).map(({ category, amount }) => (
        <li key={category} className="flex items-center gap-3">
          <CategoryIcon category={category} />
          <div className="flex-1 min-w-0">
            <div className="flex items-baseline justify-between gap-2 text-sm">
              <span className="font-medium text-ink truncate">{shortCategory(category)}</span>
              <span className="tabular-nums flex-shrink-0">
                <strong className="font-bold text-ink">{formatINR(amount)}</strong>
                <span className="inline-block w-10 text-right text-xs text-muted">
                  {amount / expenses < 0.01 ? "<1" : Math.round((amount / expenses) * 100)}%
                </span>
              </span>
            </div>
            <div
              className="bar-grow h-2 rounded-full mt-2"
              style={{
                backgroundColor: categoryStyle(category).color,
                width: `${(amount / max) * 100}%`,
              }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}
