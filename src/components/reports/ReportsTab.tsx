"use client";

import { useState } from "react";
import { WalletState } from "@/types";
import { Segmented } from "@/components/ui/Segmented";
import { ForecastReport } from "./ForecastReport";
import { MonthlyReport } from "./MonthlyReport";

const VIEWS = [
  { id: "monthly", label: "Monthly" },
  { id: "forecast", label: "Forecast" },
] as const;

export function ReportsTab({ state }: { state: WalletState }) {
  const [view, setView] = useState<"monthly" | "forecast">("monthly");
  return (
    <div className="space-y-4">
      <div className="lg:max-w-xs">
        <Segmented label="Report" options={VIEWS} value={view} onChange={setView} />
      </div>
      {view === "monthly" ? (
        <MonthlyReport state={state} />
      ) : (
        <div className="lg:max-w-2xl">
          <ForecastReport buckets={state.buckets} autoRules={state.autoRules} />
        </div>
      )}
    </div>
  );
}
