import {
  ArrowDownLeft,
  Bike,
  CircleEllipsis,
  Clapperboard,
  Coffee,
  Fuel,
  HeartPulse,
  PiggyBank,
  Receipt,
  ShoppingBag,
  ShoppingCart,
  Utensils,
} from "lucide-react";
import { Transaction } from "@/types";
import { VAULT_WITHDRAWAL, isInternalTransfer } from "@/utils/finance";

export const JUNK_FOOD = "Food Delivery / Junk"; // name used in saved data

// A category keeps its colour everywhere, whatever its rank
const CATEGORIES: Record<string, { Icon: typeof Coffee; color: string }> = {
  Food: { Icon: Utensils, color: "#e76624" },
  "Tea/Coffee": { Icon: Coffee, color: "#00a888" },
  Transport: { Icon: Fuel, color: "#338ced" },
  Groceries: { Icon: ShoppingCart, color: "#0aac23" },
  [JUNK_FOOD]: { Icon: Bike, color: "#eb6263" },
  Bills: { Icon: Receipt, color: "#d28e05" },
  Shopping: { Icon: ShoppingBag, color: "#e24d8b" },
  Entertainment: { Icon: Clapperboard, color: "#9887ef" },
  Healthcare: { Icon: HeartPulse, color: "#a1785c" },
  Other: { Icon: CircleEllipsis, color: "#8490ab" },
};

export const EXPENSE_CATEGORIES = Object.keys(CATEGORIES);
export const INCOME_CATEGORIES = ["Salary", "Stipend", "Freelance", "Bonus", "Other"];

const INCOME = { Icon: ArrowDownLeft, color: "#0f9f63" };
const SAVINGS = { Icon: PiggyBank, color: "#0f9488" };

export function categoryStyle(category: string) {
  return CATEGORIES[category] ?? CATEGORIES.Other;
}

export function transactionStyle(tx: Transaction) {
  if (isInternalTransfer(tx)) return SAVINGS;
  return tx.amount > 0 ? INCOME : categoryStyle(tx.category);
}

export function shortCategory(category: string): string {
  return category === JUNK_FOOD ? "Junk food" : category;
}

export function transactionTitle(tx: Transaction): string {
  if (tx.type === "self-tax") return "Self-tax to savings";
  if (isInternalTransfer(tx)) {
    return tx.category === VAULT_WITHDRAWAL ? "From savings" : "To savings";
  }
  return shortCategory(tx.note || tx.category);
}
