"use client";

import { BarChart3, CircleGauge, Home, Plus, ReceiptText, Settings, Wallet } from "lucide-react";

export type Tab = "home" | "transactions" | "stats" | "budget" | "settings";

export const TAB_TITLES: Record<Tab, string> = {
  home: "Home",
  transactions: "Transactions",
  stats: "Stats",
  budget: "Budget",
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
      <div className="w-9 h-9 rounded-xl bg-hero flex items-center justify-center flex-shrink-0">
        <Wallet size={16} className="text-peach" strokeWidth={2.4} />
      </div>
      <span className="text-lg font-extrabold tracking-tight text-ink truncate">
        Chandru&apos;s Wallet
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
        className={`btn-tap flex-1 flex flex-col items-center gap-0.5 py-2 ${
          active ? "text-brand" : "text-muted"
        }`}
      >
        <span
          className={`px-3.5 py-1 rounded-full transition-colors ${
            active ? "bg-brand/10" : ""
          }`}
        >
          <Icon size={19} strokeWidth={active ? 2.4 : 1.9} />
        </span>
        <span className={`text-[11px] ${active ? "font-bold" : "font-medium"}`}>{TAB_TITLES[id]}</span>
      </button>
    );
  };

  return (
    <nav className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-card border-t border-line pb-safe">
      <div className="max-w-xl mx-auto flex items-center px-2">
        {ITEMS.slice(0, 2).map(item)}
        <div className="flex-1 flex justify-center">
          <button
            onClick={onAdd}
            aria-label="Add transaction"
            className="btn-tap w-14 h-14 -mt-6 rounded-full btn-peach shadow-lg shadow-[#e8784a]/30 flex items-center justify-center"
          >
            <Plus size={26} strokeWidth={2.4} />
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
          active
            ? "bg-brand/10 text-brand font-bold"
            : "text-muted hover:bg-raised/60 hover:text-soft"
        }`}
      >
        <Icon size={18} />
        {TAB_TITLES[id]}
      </button>
    );
  };

  return (
    <aside className="hidden lg:flex fixed inset-y-0 left-0 w-60 flex-col gap-1 border-r border-line bg-card p-4">
      <div className="px-1 pt-1 pb-5">
        <Brand />
      </div>
      <button
        onClick={onAdd}
        className="btn-tap mb-4 flex items-center justify-center gap-2 h-11 rounded-xl btn-peach text-sm"
      >
        <Plus size={18} strokeWidth={2.4} />
        Add transaction
      </button>
      {ITEMS.map(({ id, Icon }) => item(id, Icon))}
      <div className="mt-auto">{item("settings", Settings)}</div>
    </aside>
  );
}
