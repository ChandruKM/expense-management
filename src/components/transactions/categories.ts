import {
  ArrowDownLeft,
  ArrowUpRight,
  Bike,
  Clapperboard,
  Coffee,
  Fuel,
  HeartPulse,
  Lock,
  Receipt,
  Shield,
  ShoppingBag,
  ShoppingCart,
  Utensils,
  Zap,
} from "lucide-react";
import { Transaction } from "@/types";
import { isInternalTransfer } from "@/utils/finance";

export const JUNK_FOOD = "Food Delivery / Junk"; // name used in saved data

export const EXPENSE_CATEGORIES = [
  "Food",
  "Tea/Coffee",
  "Transport",
  "Groceries",
  JUNK_FOOD,
  "Bills",
  "Shopping",
  "Entertainment",
  "Healthcare",
  "Other",
];

export const INCOME_CATEGORIES = ["Salary", "Stipend", "Freelance", "Bonus", "Other"];

const ICONS: Record<string, typeof Coffee> = {
  Food: Utensils,
  "Tea/Coffee": Coffee,
  Transport: Fuel,
  Groceries: ShoppingCart,
  [JUNK_FOOD]: Bike,
  Bills: Receipt,
  Shopping: ShoppingBag,
  Entertainment: Clapperboard,
  Healthcare: HeartPulse,
};

export function shortCategory(category: string): string {
  if (category === JUNK_FOOD) return "Junk food";
  if (category === "Self-Tax Penalty") return "Self-tax";
  return category;
}

export function transactionIcon(tx: Transaction): typeof Coffee {
  if (tx.type === "self-tax") return Shield;
  if (isInternalTransfer(tx)) return Lock;
  if (tx.amount > 0) return ArrowDownLeft;
  if (tx.type === "auto") return Zap;
  return ICONS[tx.category] ?? ArrowUpRight;
}
