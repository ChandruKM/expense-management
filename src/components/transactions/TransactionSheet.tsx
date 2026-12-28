"use client";

import { useState } from "react";
import { AlertTriangle, Trash2 } from "lucide-react";
import { BucketKey, Transaction, WalletState } from "@/types";
import { dayLabel, formatINR, isoDateString } from "@/utils/currency";
import {
  TransactionChanges,
  getExpenseWarnings,
  isInternalTransfer,
  removeTransaction,
} from "@/utils/finance";
import { Segmented } from "@/components/ui/Segmented";
import { Sheet } from "@/components/ui/Sheet";
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES, shortCategory } from "./categories";
import { VoiceButton } from "./VoiceButton";

export type EntryKind = "expense" | "income" | "transfer";
export type SheetRequest = { kind: EntryKind } | { edit: Transaction };

export interface TransactionActions {
  onAddExpense: (a: number, category: string, note: string, bucket: BucketKey, date: string) => void;
  onAddIncome: (a: number, category: string, note: string, date: string) => void;
  onDeposit: (amount: number) => void;
  onWithdraw: (amount: number) => void;
  onEdit: (id: string, changes: TransactionChanges) => void;
  onDelete: (id: string) => void;
}

interface TransactionSheetProps extends TransactionActions {
  state: WalletState;
  request: SheetRequest | null;
  onClose: () => void;
}

const KINDS = [
  { id: "expense", label: "Expense" },
  { id: "income", label: "Income" },
  { id: "transfer", label: "Vault" },
] as const;

const POCKETS = [
  { id: "spend", label: "Spend" },
  { id: "needs", label: "Needs" },
  { id: "savings", label: "Vault" },
] as const;

const DIRECTIONS = [
  { id: "deposit", label: "Deposit" },
  { id: "withdraw", label: "Withdraw" },
] as const;

export function TransactionSheet({ request, onClose, ...rest }: TransactionSheetProps) {
  const editing = request && "edit" in request ? request.edit : null;
  const title = !editing
    ? "Add transaction"
    : isInternalTransfer(editing)
    ? "Transfer"
    : editing.amount > 0
    ? "Edit income"
    : "Edit expense";

  return (
    <Sheet open={request !== null} title={title} onClose={onClose}>
      {request &&
        (editing && isInternalTransfer(editing) ? (
          <TransferDetails tx={editing} onDelete={rest.onDelete} onClose={onClose} />
        ) : (
          <EntryForm
            {...rest}
            editing={editing}
            initialKind={
              "kind" in request ? request.kind : request.edit.amount > 0 ? "income" : "expense"
            }
            onClose={onClose}
          />
        ))}
    </Sheet>
  );
}

function DeleteButton({ onDelete }: { onDelete: () => void }) {
  const [confirming, setConfirming] = useState(false);
  return (
    <button
      type="button"
      onClick={() => (confirming ? onDelete() : setConfirming(true))}
      className={`btn-tap w-full h-11 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 ${
        confirming ? "bg-red-500 text-white" : "text-red-400"
      }`}
    >
      <Trash2 size={15} />
      {confirming ? "Tap again to delete" : "Delete"}
    </button>
  );
}

function TransferDetails({
  tx,
  onDelete,
  onClose,
}: {
  tx: Transaction;
  onDelete: (id: string) => void;
  onClose: () => void;
}) {
  return (
    <>
      <div>
        <div className="text-3xl font-bold text-white tabular-nums">{formatINR(tx.amount)}</div>
        <div className="text-sm text-zinc-400 mt-1">
          {tx.note} · {dayLabel(tx.date)}
        </div>
      </div>
      <p className="text-xs text-zinc-400">
        Transfers move money between your pockets and don&apos;t count as spending. Deleting this one
        moves the money back.
      </p>
      <DeleteButton
        onDelete={() => {
          onDelete(tx.id);
          onClose();
        }}
      />
    </>
  );
}

interface EntryFormProps extends TransactionActions {
  state: WalletState;
  editing: Transaction | null;
  initialKind: EntryKind;
  onClose: () => void;
}

function EntryForm({
  state,
  editing,
  initialKind,
  onClose,
  onAddExpense,
  onAddIncome,
  onDeposit,
  onWithdraw,
  onEdit,
  onDelete,
}: EntryFormProps) {
  const today = isoDateString(new Date());
  const [kind, setKind] = useState<EntryKind>(initialKind);
  const [amount, setAmount] = useState(editing ? String(Math.abs(editing.amount)) : "");
  const [expenseCategory, setExpenseCategory] = useState(
    editing && initialKind === "expense" ? editing.category : "Food"
  );
  const [incomeCategory, setIncomeCategory] = useState(
    editing && initialKind === "income" ? editing.category : "Salary"
  );
  const [note, setNote] = useState(editing && editing.note !== editing.category ? editing.note : "");
  const [date, setDate] = useState(editing?.date ?? today);
  const [bucket, setBucket] = useState<BucketKey>(editing?.bucket ?? "spend");
  const [direction, setDirection] = useState<"deposit" | "withdraw">("deposit");

  const value = Math.round((parseFloat(amount) || 0) * 100) / 100;
  const income = kind === "income";
  const category = income ? incomeCategory : expenseCategory;
  const setCategory = income ? setIncomeCategory : setExpenseCategory;
  const known = income ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
  const categories = known.includes(category) ? known : [category, ...known];

  const source = Math.max(0, direction === "deposit" ? state.buckets.spend : state.buckets.savings);
  const tooMuch = kind === "transfer" && value > source;

  // When editing, judge the new amount against the wallet without the old entry
  const base = editing ? removeTransaction(state, editing.id) : state;
  const warnings =
    kind === "expense" ? getExpenseWarnings(base, value, category, bucket, formatINR, date) : [];

  const submit = () => {
    if (value <= 0 || tooMuch) return;
    // The picker's max can be bypassed by typing; future money isn't in the wallet yet
    const when = date && date <= today ? date : today;
    const text = note.trim() || category;
    if (editing) onEdit(editing.id, { amount: value, category, note: text, date: when, bucket });
    else if (kind === "expense") onAddExpense(value, category, text, bucket, when);
    else if (kind === "income") onAddIncome(value, category, text, when);
    else if (direction === "deposit") onDeposit(value);
    else onWithdraw(value);
    onClose();
  };

  const verb = kind === "transfer" ? (direction === "deposit" ? "Deposit" : "Withdraw") : "Add";

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      {!editing && <Segmented label="Type" options={KINDS} value={kind} onChange={setKind} />}

      <label className="flex items-center gap-2 border-b border-zinc-700 focus-within:border-emerald-500 pb-2">
        <span className="text-2xl text-zinc-400">₹</span>
        <input
          type="number"
          inputMode="decimal"
          step="any"
          min={0}
          autoFocus={!editing}
          aria-label="Amount"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          placeholder="0"
          className="w-full min-w-0 bg-transparent text-4xl font-bold text-white outline-none placeholder:text-zinc-600 tabular-nums"
        />
        {kind === "expense" && !editing && (
          <VoiceButton
            onResult={(spoken, spokenCategory, text) => {
              setAmount(String(spoken));
              setExpenseCategory(spokenCategory);
              setNote(text);
            }}
          />
        )}
      </label>

      {kind === "transfer" ? (
        <>
          <Segmented label="Direction" options={DIRECTIONS} value={direction} onChange={setDirection} />
          <p className={`text-xs tabular-nums ${tooMuch ? "text-amber-300" : "text-zinc-400"}`}>
            {direction === "deposit" ? "Moves money from Spend into the Vault." : "Moves money from the Vault into Spend."}{" "}
            {formatINR(source)} available.
          </p>
        </>
      ) : (
        <>
          <div className="flex flex-wrap gap-2">
            {categories.map((c) => (
              <button
                key={c}
                type="button"
                aria-pressed={category === c}
                onClick={() => setCategory(c)}
                className={`btn-tap px-3 py-2 rounded-xl text-xs font-medium border transition-colors ${
                  category === c
                    ? "bg-emerald-500/15 border-emerald-500/50 text-emerald-300"
                    : "border-zinc-800 text-zinc-300"
                }`}
              >
                {shortCategory(c)}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <label className="space-y-1.5 min-w-0">
              <span className="text-xs text-zinc-400">{income ? "Received on" : "Date"}</span>
              <input
                type="date"
                max={today}
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="field"
              />
            </label>
            <label className="space-y-1.5 min-w-0">
              <span className="text-xs text-zinc-400">Note</span>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Optional"
                className="field"
              />
            </label>
          </div>

          {income ? (
            !editing && (
              <p className="text-xs text-zinc-400">
                Split {state.bucketSplit.needs}% Needs, {state.bucketSplit.spend}% Spend,{" "}
                {state.bucketSplit.savings}% Vault.
              </p>
            )
          ) : (
            <div className="space-y-1.5">
              <span className="text-xs text-zinc-400">Pay from</span>
              <Segmented label="Pay from" options={POCKETS} value={bucket} onChange={setBucket} />
            </div>
          )}
        </>
      )}

      {warnings.map((w) => (
        <div
          key={w.text}
          role="alert"
          className={`flex items-center gap-2 px-3 py-2.5 rounded-xl text-xs font-medium ${
            w.level === "danger" ? "bg-red-500/10 text-red-300" : "bg-amber-500/10 text-amber-300"
          }`}
        >
          <AlertTriangle size={14} className="flex-shrink-0" />
          <span>{w.text}</span>
        </div>
      ))}

      <button
        type="submit"
        disabled={value <= 0 || tooMuch}
        className="btn-tap w-full h-12 rounded-xl bg-emerald-500 disabled:opacity-40 text-zinc-950 font-bold text-sm"
      >
        {editing ? "Save changes" : value > 0 ? `${verb} ${formatINR(value)}` : "Enter an amount"}
      </button>

      {editing && (
        <DeleteButton
          onDelete={() => {
            onDelete(editing.id);
            onClose();
          }}
        />
      )}
    </form>
  );
}
