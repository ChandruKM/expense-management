"use client";

import { BarChart3, CircleGauge, Home, PiggyBank, Plus, ReceiptText, Settings, Wallet } from "lucide-react";

export type Tab = "home" | "transactions" | "stats" | "budget" | "savings" | "settings";

export const TAB_TITLES: Record<Tab, string> = {
  home: "Home",
  transactions: "Transactions",
  stats: "Stats",
  budget: "Budget",
  savings: "Savings",
  settings: "Settings",
};

const ITEMS = [
  { id: "home", Icon: Home },
  { id: "transactions", Icon: ReceiptText },
  { id: "stats", Icon: BarChart3 },
  { id: "budget", Icon: CircleGauge },
] as const;

interface NavigationProps {
  activeTab: Tab;
  onTabChange: (tab: Tab) => void;
  onAdd: () => void;
}

export function Brand() {
  return (
    <div className="flex items-center gap-2.5 min-w-0">
      <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-emerald-400 to-teal-500 flex items-center justify-center flex-shrink-0">
        <Wallet size={16} className="text-zinc-950" strokeWidth={2.4} />
      </div>
      <span className="text-lg font-extrabold tracking-tight text-white truncate">
        Chandru&apos;s{" "}
        <span className="bg-gradient-to-r from-emerald-400 via-teal-300 to-cyan-300 bg-clip-text text-transparent">
          Wallet
        </span>
      </span>
    </div>
  );
}

/** Phone: bottom bar with Add in the middle. */
export function BottomNav({ activeTab, onTabChange, onAdd }: NavigationProps) {
  const item = ({ id, Icon }: (typeof ITEMS)[number]) => {
    const active = activeTab === id;
    return (
      <button
        key={id}
        onClick={() => onTabChange(id)}
        aria-current={active ? "page" : undefined}
        className={`btn-tap flex-1 flex flex-col items-center gap-1 py-2.5 ${
          active ? "text-emerald-400" : "text-zinc-400"
        }`}
      >
        <Icon size={20} strokeWidth={active ? 2.3 : 1.8} />
        <span className="text-[11px] font-medium">{TAB_TITLES[id]}</span>
      </button>
    );
  };

  return (
    <nav className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-zinc-950/95 backdrop-blur border-t border-zinc-800 pb-safe">
      <div className="max-w-xl mx-auto flex items-center px-2">
        {ITEMS.slice(0, 2).map(item)}
        <div className="flex-1 flex justify-center">
          <button
            onClick={onAdd}
            aria-label="Add transaction"
            className="btn-tap w-12 h-12 rounded-2xl btn-primary shadow-lg shadow-emerald-500/25 flex items-center justify-center"
          >
            <Plus size={24} strokeWidth={2.4} />
          </button>
        </div>
        {ITEMS.slice(2).map(item)}
      </div>
    </nav>
  );
}

/** Computer: fixed sidebar. */
export function Sidebar({ activeTab, onTabChange, onAdd }: NavigationProps) {
  const item = (id: Tab, Icon: typeof Home) => {
    const active = activeTab === id;
    return (
      <button
        key={id}
        onClick={() => onTabChange(id)}
        aria-current={active ? "page" : undefined}
        className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
          active ? "bg-zinc-800 text-white" : "text-zinc-400 hover:bg-zinc-900 hover:text-zinc-200"
        }`}
      >
        <Icon size={18} className={active ? "text-emerald-400" : ""} />
        {TAB_TITLES[id]}
      </button>
    );
  };

  return (
    <aside className="hidden lg:flex fixed inset-y-0 left-0 w-60 flex-col gap-1 border-r border-zinc-800 bg-zinc-950/80 p-4">
      <div className="px-1 pt-1 pb-5">
        <Brand />
      </div>
      <button
        onClick={onAdd}
        className="btn-tap mb-4 flex items-center justify-center gap-2 h-11 rounded-xl btn-primary text-sm"
      >
        <Plus size={18} strokeWidth={2.4} />
        Add transaction
      </button>
      {ITEMS.map(({ id, Icon }) => item(id, Icon))}
      {item("savings", PiggyBank)}
      <div className="mt-auto">{item("settings", Settings)}</div>
    </aside>
  );
}
