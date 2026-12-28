"use client";

import { AutoRule, WalletState } from "@/types";
import { getBudget } from "@/utils/finance";
import { Bills } from "./Bills";
import { CategoryLimits } from "./CategoryLimits";
import { DailyBudget } from "./DailyBudget";

interface BudgetTabProps {
  state: WalletState;
  onSetLimit: (category: string, limit: number) => void;
  onAddRule: (rule: Omit<AutoRule, "id">) => void;
  onUpdateRule: (id: string, updates: Partial<AutoRule>) => void;
  onDeleteRule: (id: string) => void;
}

export function BudgetTab({
  state,
  onSetLimit,
  onAddRule,
  onUpdateRule,
  onDeleteRule,
}: BudgetTabProps) {
  return (
    <div className="grid gap-4 lg:grid-cols-2 lg:items-start">
      <div className="space-y-4 min-w-0">
        <DailyBudget budget={getBudget(state)} balance={state.buckets.spend} />
        <CategoryLimits state={state} onSetLimit={onSetLimit} />
      </div>
      <div className="min-w-0">
        <Bills
          rules={state.autoRules}
          balance={state.buckets.spend}
          onAdd={onAddRule}
          onUpdate={onUpdateRule}
          onDelete={onDeleteRule}
        />
      </div>
    </div>
  );
}
