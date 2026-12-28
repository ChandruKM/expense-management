"use client";

import { useEffect, useState } from "react";
import { BucketKey, BucketSplit } from "@/types";
import { formatINR } from "@/utils/currency";

interface SplitRatioProps {
  split: BucketSplit;
  balance: number;
  onUpdate: (split: BucketSplit) => void;
  onRebalance: (split: BucketSplit) => void;
}

const POCKETS: { id: BucketKey; label: string; hint: string; hex: string }[] = [
  { id: "needs", label: "Needs", hint: "Bills and rent", hex: "#3b82f6" },
  { id: "spend", label: "Spend", hint: "Sets your daily limit", hex: "#10b981" },
  { id: "savings", label: "Vault", hint: "Locked savings", hex: "#8b5cf6" },
];

const PRESETS: { name: string; split: BucketSplit }[] = [
  { name: "Balanced", split: { needs: 50, spend: 30, savings: 20 } },
  { name: "Saver", split: { needs: 60, spend: 20, savings: 20 } },
  { name: "Flexible", split: { needs: 40, spend: 40, savings: 20 } },
];

export function SplitRatio({ split, balance, onUpdate, onRebalance }: SplitRatioProps) {
  const [draft, setDraft] = useState(split);
  const [confirming, setConfirming] = useState(false);
  useEffect(() => setDraft(split), [split]);

  const total = draft.needs + draft.spend + draft.savings;
  const same = (a: BucketSplit, b: BucketSplit) => POCKETS.every(({ id }) => a[id] === b[id]);
  const dirty = !same(draft, split);

  return (
    <div className="space-y-4">
      <p className="text-xs text-zinc-400">
        How each new income is divided between your pockets.
      </p>

      <div className="grid grid-cols-3 gap-2">
        {PRESETS.map((p) => (
          <button
            key={p.name}
            aria-pressed={same(p.split, draft)}
            onClick={() => onUpdate(p.split)}
            className={`btn-tap rounded-xl px-2 py-2.5 border transition-colors ${
              same(p.split, draft)
                ? "bg-emerald-500/15 border-emerald-500/50 text-emerald-300"
                : "border-zinc-800 text-zinc-300"
            }`}
          >
            <span className="block text-xs font-semibold">{p.name}</span>
            <span className="block text-[11px] text-zinc-400 tabular-nums mt-0.5">
              {p.split.needs}/{p.split.spend}/{p.split.savings}
            </span>
          </button>
        ))}
      </div>

      {POCKETS.map(({ id, label, hint, hex }) => (
        <label key={id} className="block">
          <span className="flex items-center justify-between text-sm mb-2">
            <span className="text-zinc-200">
              {label} <span className="text-xs text-zinc-400">{hint}</span>
            </span>
            <span className="font-semibold text-white tabular-nums">{draft[id]}%</span>
          </span>
          <input
            type="range"
            min={0}
            max={100}
            value={draft[id]}
            onChange={(e) => setDraft({ ...draft, [id]: parseInt(e.target.value) })}
            className="w-full ios-slider cursor-pointer"
            style={{
              background: `linear-gradient(to right, ${hex} ${draft[id]}%, #27272a ${draft[id]}%)`,
            }}
          />
        </label>
      ))}

      {dirty ? (
        <button
          onClick={() => onUpdate(draft)}
          disabled={total !== 100}
          className={`btn-tap w-full h-11 rounded-xl text-sm font-bold ${
            total === 100 ? "bg-emerald-500 text-zinc-950" : "bg-zinc-800 text-amber-300"
          }`}
        >
          {total === 100 ? "Save split" : `Total is ${total}%, needs to be 100%`}
        </button>
      ) : (
        balance > 0 && (
          <button
            onClick={() => {
              if (confirming) onRebalance(split);
              setConfirming(!confirming);
            }}
            className="btn-tap w-full h-11 rounded-xl bg-zinc-800 text-zinc-100 text-sm font-semibold tabular-nums"
          >
            {confirming
              ? `Tap again to re-split all ${formatINR(balance)}`
              : "Re-split current balance"}
          </button>
        )
      )}
    </div>
  );
}
