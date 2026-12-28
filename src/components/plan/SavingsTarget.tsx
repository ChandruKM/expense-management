"use client";

import { useState } from "react";
import { formatINR } from "@/utils/currency";
import { Budget } from "@/utils/finance";

interface SavingsTargetProps {
  budget: Budget;
  onUpdate: (amount: number) => void;
}

export function SavingsTarget({ budget, onUpdate }: SavingsTargetProps) {
  const [input, setInput] = useState("");
  const value = parseFloat(input);

  return (
    <section className="surface-card p-5 space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-bold text-white">Minimum savings target</h2>
        <span className="text-sm font-semibold text-white tabular-nums">
          {budget.target > 0 ? formatINR(budget.target) : "Not set"}
        </span>
      </div>
      <p className="text-xs text-zinc-400 tabular-nums">
        {budget.target > 0
          ? `${formatINR(budget.protectedAmount)} protected${
              budget.held > 0 ? `, including ${formatINR(budget.held)} held back from Spend` : ""
            }.`
          : "The app keeps this much out of your daily limit and warns you before you spend it."}
      </p>
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (!(value >= 0)) return;
          onUpdate(value);
          setInput("");
        }}
      >
        <input
          type="number"
          inputMode="decimal"
          step="any"
          min={0}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="₹ Amount"
          aria-label="Savings target amount"
          className="field tabular-nums"
        />
        <button
          type="submit"
          disabled={!(value >= 0)}
          className="btn-tap px-5 rounded-xl bg-emerald-500 disabled:opacity-40 text-zinc-950 text-sm font-bold"
        >
          Save
        </button>
      </form>
      {budget.target > 0 && (
        <button
          onClick={() => onUpdate(0)}
          className="btn-tap text-xs font-semibold text-red-400"
        >
          Remove target
        </button>
      )}
    </section>
  );
}
