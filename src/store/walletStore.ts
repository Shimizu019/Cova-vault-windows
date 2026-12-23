import { create } from "zustand";
export type WalletTransaction = { id: string; amount: number; type: "income" | "expense"; description: string; category?: string; date: string; favorite?: boolean };
type State = { transactions: WalletTransaction[]; getBalance: () => number };
export const useWalletStore = create<State>((_, get) => ({ transactions: [], getBalance: () => get().transactions.reduce((balance, transaction) => balance + (transaction.type === "income" ? transaction.amount : -transaction.amount), 0) }));
