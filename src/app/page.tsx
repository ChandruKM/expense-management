"use client";

import { useEffect, useState } from "react";
import { AnimatePresence } from "framer-motion";
import { ArrowLeft, Settings } from "lucide-react";
import { useWalletStore } from "@/hooks/useWalletStore";
import { BottomNav, Brand, Sidebar, Tab, TAB_TITLES } from "@/components/layout/Navigation";
import { AutoDeductToast } from "@/components/ui/AutoDeductToast";
import { UndoBar } from "@/components/ui/UndoBar";
import { SplashScreen } from "@/components/ui/SplashScreen";
import { HomeTab } from "@/components/home/HomeTab";
import { TransactionsTab } from "@/components/transactions/TransactionsTab";
import { SheetRequest, TransactionSheet } from "@/components/transactions/TransactionSheet";
import { StatsTab } from "@/components/stats/StatsTab";
import { BudgetTab } from "@/components/budget/BudgetTab";
import { SavingsTab } from "@/components/savings/SavingsTab";
import { SettingsTab } from "@/components/settings/SettingsTab";
import { Transaction } from "@/types";

export default function Page() {
  const [tab, setTab] = useState<Tab>("home");
  const [sheet, setSheet] = useState<SheetRequest | null>(null);
  const [showSplash, setShowSplash] = useState(true);
  const wallet = useWalletStore();
  const { state } = wallet;

  useEffect(() => {
    const timer = setTimeout(() => setShowSplash(false), 2000);
    return () => clearTimeout(timer);
  }, []);

  const openTab = (next: Tab) => {
    setTab(next);
    window.scrollTo(0, 0);
  };
  const edit = (tx: Transaction) => setSheet({ edit: tx });
  const add = () => setSheet({ kind: "expense" });

  if (!wallet.loaded) {
    return (
      <div className="min-h-screen bg-zinc-950 flex items-center justify-center">
        <div className="w-7 h-7 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="app-glow min-h-screen lg:pl-60">
      <AnimatePresence>{showSplash && <SplashScreen />}</AnimatePresence>
      <AutoDeductToast
        summaries={showSplash ? [] : wallet.autoDeductSummaries}
        onDismiss={wallet.dismissAutoDeductSummaries}
      />

      <Sidebar activeTab={tab} onTabChange={openTab} onAdd={add} />

      <header className="lg:hidden pt-safe sticky top-0 z-30 bg-zinc-950/70 backdrop-blur-xl">
        <div className="max-w-xl mx-auto h-14 px-4 flex items-center justify-between gap-2">
          {tab === "home" ? (
            <Brand />
          ) : (
            <div className="flex items-center gap-1 min-w-0">
              {(tab === "savings" || tab === "settings") && (
                <button
                  onClick={() => openTab("home")}
                  aria-label="Back to Home"
                  className="btn-tap w-10 h-10 -ml-2.5 flex items-center justify-center text-zinc-300"
                >
                  <ArrowLeft size={20} />
                </button>
              )}
              <h1 className="text-xl font-extrabold tracking-tight text-white">
                {TAB_TITLES[tab]}
              </h1>
            </div>
          )}
          <button
            onClick={() => openTab("settings")}
            aria-label="Settings"
            className={`btn-tap w-10 h-10 -mr-2 rounded-xl flex items-center justify-center ${
              tab === "settings" ? "text-emerald-400" : "text-zinc-400"
            }`}
          >
            <Settings size={20} />
          </button>
        </div>
      </header>

      <main className="max-w-xl lg:max-w-5xl mx-auto px-4 lg:px-8 pt-4 lg:pt-8 pb-28 lg:pb-10">
        <h1 className="hidden lg:block text-2xl font-extrabold tracking-tight text-white mb-6">{TAB_TITLES[tab]}</h1>
        {tab === "home" && (
          <HomeTab
            state={state}
            onSelect={edit}
            onAddIncome={() => setSheet({ kind: "income" })}
            onQuickAdd={(e) => wallet.addExpense(e.amount, e.category, e.note)}
            onOpen={openTab}
          />
        )}
        {tab === "transactions" && (
          <TransactionsTab state={state} onSelect={edit} onDelete={wallet.deleteTransactions} />
        )}
        {tab === "stats" && <StatsTab state={state} />}
        {tab === "budget" && (
          <BudgetTab
            state={state}
            onSetLimit={wallet.setCategoryLimit}
            onAddRule={wallet.addAutoRule}
            onUpdateRule={wallet.updateAutoRule}
            onDeleteRule={wallet.deleteAutoRule}
          />
        )}
        {tab === "savings" && (
          <SavingsTab
            state={state}
            onMove={(direction) => setSheet({ kind: "transfer", direction })}
            onUpdateTarget={wallet.updateMinSavingsTarget}
            onUpdateAutoSave={wallet.updateAutoSave}
            onSelect={edit}
          />
        )}
        {tab === "settings" && (
          <SettingsTab
            lastBackupDate={state.lastBackupDate}
            onExportPDF={wallet.exportPDF}
            onExportBackup={wallet.exportBackup}
            onImportBackup={wallet.importBackup}
            onClear={wallet.deleteAllTransactions}
            onReset={wallet.resetToDefaults}
          />
        )}
      </main>

      <BottomNav activeTab={tab} onTabChange={openTab} onAdd={add} />

      <UndoBar notice={wallet.undoNotice} onUndo={wallet.undo} onDismiss={wallet.dismissUndo} />

      <TransactionSheet
        state={state}
        request={sheet}
        onClose={() => setSheet(null)}
        onAddExpense={wallet.addExpense}
        onAddIncome={wallet.addIncome}
        onDeposit={wallet.transferToVault}
        onWithdraw={wallet.withdrawFromVault}
        onEdit={wallet.editTransaction}
        onDelete={(id) => wallet.deleteTransactions([id])}
      />
    </div>
  );
}
