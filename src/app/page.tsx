"use client";

import { useCallback, useState } from "react";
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
import { SettingsTab } from "@/components/settings/SettingsTab";
import { Transaction } from "@/types";
import { applyTheme } from "@/utils/theme";

export default function Page() {
  const [tab, setTab] = useState<Tab>("home");
  const [sheet, setSheet] = useState<SheetRequest | null>(null);
  const [showSplash, setShowSplash] = useState(true);
  const wallet = useWalletStore();
  const { state } = wallet;

  const hideSplash = useCallback(() => setShowSplash(false), []);

  const openTab = (next: Tab) => {
    setTab(next);
    window.scrollTo(0, 0);
  };
  /** Everything goes, and the app opens again from its first screen. */
  const reset = () => {
    wallet.resetToDefaults();
    applyTheme("light");
    setSheet(null);
    openTab("home");
    setShowSplash(true);
  };
  const edit = (tx: Transaction) => setSheet({ edit: tx });
  const add = () => setSheet({ kind: "expense" });

  if (!wallet.loaded) {
    return (
      <div className="fixed inset-0 bg-hero" />
    );
  }

  return (
    <div className="min-h-screen bg-page lg:pl-60">
      {showSplash && <SplashScreen onDone={hideSplash} />}
      <AutoDeductToast
        summaries={showSplash ? [] : wallet.autoDeductSummaries}
        onDismiss={wallet.dismissAutoDeductSummaries}
      />

      <Sidebar activeTab={tab} onTabChange={openTab} onAdd={add} />

      <header className="lg:hidden pt-safe sticky top-0 z-30 bg-page/90 backdrop-blur-xl">
        <div className="max-w-xl mx-auto h-14 px-4 flex items-center justify-between gap-2">
          {tab === "home" ? (
            <Brand />
          ) : (
            <div className="flex items-center gap-1 min-w-0">
              {tab === "settings" && (
                <button
                  onClick={() => openTab("home")}
                  aria-label="Back to Home"
                  className="btn-tap w-10 h-10 -ml-2.5 flex items-center justify-center text-soft"
                >
                  <ArrowLeft size={20} />
                </button>
              )}
              <h1 className="text-2xl font-extrabold tracking-tight text-ink">
                {TAB_TITLES[tab]}
              </h1>
            </div>
          )}
          <button
            onClick={() => openTab("settings")}
            aria-label="Settings"
            className={`btn-tap w-10 h-10 -mr-2 rounded-xl flex items-center justify-center ${
              tab === "settings" ? "text-brand" : "text-muted"
            }`}
          >
            <Settings size={20} />
          </button>
        </div>
      </header>

      <main key={tab} className="page-in max-w-xl lg:max-w-5xl mx-auto px-4 lg:px-8 pt-4 lg:pt-8 pb-28 lg:pb-10">
        <h1 className="hidden lg:block text-3xl font-extrabold tracking-tight text-ink mb-6">{TAB_TITLES[tab]}</h1>
        {tab === "home" && (
          <HomeTab
            state={state}
            onSelect={edit}
            onSavings={() => setSheet({ kind: "transfer" })}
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
            onSetDays={wallet.updateBudgetDays}
            onSetLimit={wallet.setCategoryLimit}
            onAddRule={wallet.addAutoRule}
            onUpdateRule={wallet.updateAutoRule}
            onDeleteRule={wallet.deleteAutoRule}
          />
        )}
        {tab === "settings" && (
          <SettingsTab
            lastBackupDate={state.lastBackupDate}
            onExportPDF={wallet.exportPDF}
            onExportBackup={wallet.exportBackup}
            onImportBackup={wallet.importBackup}
            onClear={wallet.deleteAllTransactions}
            onReset={reset}
          />
        )}
      </main>

      <BottomNav activeTab={tab} onTabChange={openTab} onAdd={add} />

      <UndoBar notice={showSplash ? null : wallet.undoNotice} onUndo={wallet.undo} onDismiss={wallet.dismissUndo} />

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
