"use client";

import { useState } from "react";
import { ChevronRight } from "lucide-react";
import { AutoRule, BucketSplit, WalletState } from "@/types";
import { getBudget, totalOf } from "@/utils/finance";
import { Sheet } from "@/components/ui/Sheet";
import { Bills } from "./Bills";
import { CategoryLimits } from "./CategoryLimits";
import { SavingsTarget } from "./SavingsTarget";
import { SplitRatio } from "./SplitRatio";

interface PlanTabProps {
  state: WalletState;
  onUpdateTarget: (amount: number) => void;
  onSetLimit: (category: string, limit: number) => void;
  onUpdateSplit: (split: BucketSplit) => void;
  onRebalance: (split: BucketSplit) => void;
  onAddRule: (rule: Omit<AutoRule, "id">) => void;
  onUpdateRule: (id: string, updates: Partial<AutoRule>) => void;
  onDeleteRule: (id: string) => void;
}

export function PlanTab({
  state,
  onUpdateTarget,
  onSetLimit,
  onUpdateSplit,
  onRebalance,
  onAddRule,
  onUpdateRule,
  onDeleteRule,
}: PlanTabProps) {
  const [splitOpen, setSplitOpen] = useState(false);
  const { needs, spend, savings } = state.bucketSplit;

  return (
    <div className="grid gap-4 lg:grid-cols-2 lg:items-start">
      <div className="space-y-4 min-w-0">
        <CategoryLimits state={state} onSetLimit={onSetLimit} />
        <SavingsTarget budget={getBudget(state)} onUpdate={onUpdateTarget} />
      </div>
      <div className="space-y-4 min-w-0">
        <Bills
          rules={state.autoRules}
          needsBalance={state.buckets.needs}
          onAdd={onAddRule}
          onUpdate={onUpdateRule}
          onDelete={onDeleteRule}
        />
        <button
          onClick={() => setSplitOpen(true)}
          className="surface-card w-full px-5 py-4 flex items-center justify-between gap-3 text-left transition-colors hover:bg-zinc-800/60"
        >
          <span>
            <span className="block text-sm font-bold text-white">Income split</span>
            <span className="block text-xs text-zinc-400 tabular-nums mt-1">
              Needs {needs}%, Spend {spend}%, Vault {savings}%
            </span>
          </span>
          <ChevronRight size={16} className="text-zinc-400 flex-shrink-0" />
        </button>
      </div>

      <Sheet open={splitOpen} title="Income split" onClose={() => setSplitOpen(false)}>
        <SplitRatio
          split={state.bucketSplit}
          balance={totalOf(state.buckets)}
          onUpdate={onUpdateSplit}
          onRebalance={onRebalance}
        />
      </Sheet>
    </div>
  );
}
