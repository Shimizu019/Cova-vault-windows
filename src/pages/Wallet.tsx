import { useEffect, useMemo, useState } from "react";
import { ArrowDownLeft, ArrowUpRight, Pencil, Plus, Search, Star, Tag, Trash2, Wallet as WalletIcon } from "lucide-react";
import { Dialog } from "@/components/ui/Dialog";
import { EmptyState, PageHeading } from "@/components/ui/PageHeading";
import { useActivityStore, useUIStore, useWalletStore, type WalletTransaction } from "@/store";
import { formatPHP } from "@/lib/utils";
import { useSearchParams } from "react-router-dom";
import { transactionDate } from "./walletPeriods";

type TransactionForm = { description: string; amount: string; type: WalletTransaction["type"]; category: string };
const blankForm = (): TransactionForm => ({ description: "", amount: "", type: "expense", category: "Other" });
const expenseCategories = ["Housing", "Food", "Transport", "Utilities", "Subscriptions", "Health", "Shopping", "Travel", "Other"];
const incomeCategories = ["Salary", "Freelance", "Business", "Refund", "Other"];

export function Wallet() {
  const transactions = useWalletStore((state) => state.transactions);
  const globalSearch = useUIStore((state) => state.searchQuery);
  const record = useActivityStore((state) => state.record);
  const [query, setQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<TransactionForm>(blankForm);
  const [searchParams, setSearchParams] = useSearchParams();
  useEffect(() => {
    if (searchParams.get("new") === "1") {
      setEditingId(null);
      setForm(blankForm());
      setDialogOpen(true);
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);
  const search = (query || globalSearch).trim().toLowerCase();
  const filtered = useMemo(() => transactions.filter((item) => (!search || `${item.description} ${item.category ?? "Uncategorized"}`.toLowerCase().includes(search)) && (typeFilter === "all" || item.type === typeFilter)), [transactions, search, typeFilter]);
  const income = transactions.filter((item) => item.type === "income");
  const expenses = transactions.filter((item) => item.type === "expense");
  const incomeTotal = income.reduce((sum, item) => sum + item.amount, 0);
  const expenseTotal = expenses.reduce((sum, item) => sum + item.amount, 0);
  const balance = Math.round((incomeTotal - expenseTotal) * 100) / 100;
  const openCreate = () => { setEditingId(null); setForm(blankForm()); setDialogOpen(true); };
  const openEdit = (item: WalletTransaction) => { setEditingId(item.id); setForm({ description: item.description, amount: String(item.amount), type: item.type, category: item.category ?? "Uncategorized" }); setDialogOpen(true); };
  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const amount = Number(form.amount);
    if (!form.description.trim() || !Number.isFinite(amount) || amount <= 0) return;
    if (editingId) {
      useWalletStore.setState((state) => ({ transactions: state.transactions.map((item) => item.id === editingId ? { ...item, description: form.description.trim(), amount, type: form.type, category: form.category } : item) }));
      record("wallet", "Transaction updated", form.description.trim());
    } else {
      useWalletStore.setState((state) => ({ transactions: [{ id: crypto.randomUUID(), description: form.description.trim(), amount, type: form.type, category: form.category, date: new Date().toISOString() }, ...state.transactions] }));
      record("wallet", "Transaction added", `${form.type}: ${form.description.trim()}`);
    }
    setDialogOpen(false);
  };
  const remove = (item: WalletTransaction) => { useWalletStore.setState((state) => ({ transactions: state.transactions.filter((transaction) => transaction.id !== item.id) })); record("wallet", "Transaction deleted", item.description); };
  const toggleFavorite = (item: WalletTransaction) => useWalletStore.setState((state) => ({ transactions: state.transactions.map((transaction) => transaction.id === item.id ? { ...transaction, favorite: !transaction.favorite } : transaction) }));
  const categories = form.type === "income" ? incomeCategories : expenseCategories;

  return <section className="mx-auto max-w-7xl space-y-5 p-4 sm:p-5 lg:p-6">
    <PageHeading icon={WalletIcon} title="Wallet" description="Review income, expenses, and the balance from your saved transactions." count={transactions.length} action={<button className="btn-primary" onClick={openCreate}><Plus size={16}/> New transaction</button>}/>
    <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,11rem),1fr))] gap-3"><div className="relative overflow-hidden rounded-2xl border border-cova-primary/30 bg-gradient-to-br from-cova-primary/15 via-cova-surface to-cova-surface p-4 xl:p-5"><div className="absolute -right-5 -top-7 h-24 w-24 rounded-full bg-cova-primary/10 blur-2xl"/><p className="relative flex items-center gap-2 text-xs font-medium text-cova-textSecondary"><span className="grid h-7 w-7 place-items-center rounded-lg bg-cova-primary/15 text-cova-primaryHover"><WalletIcon size={15}/></span>Current balance</p><p className="relative mt-3 text-[clamp(1.125rem,2.2vw,1.625rem)] font-semibold tracking-tight tabular-nums [overflow-wrap:anywhere] text-cova-text">{formatPHP(balance)}</p><p className="relative mt-2 text-xs text-cova-textSecondary">All transactions</p></div><div className="rounded-2xl border border-cova-border bg-cova-surface/75 p-4 xl:p-5"><p className="flex items-center gap-2 text-xs font-medium text-cova-textSecondary"><span className="grid h-7 w-7 place-items-center rounded-lg bg-cova-success/10 text-cova-success"><ArrowUpRight size={15}/></span> Total income</p><p className="mt-3 text-[clamp(1.125rem,2.2vw,1.625rem)] font-semibold tracking-tight tabular-nums [overflow-wrap:anywhere] text-cova-success">{formatPHP(incomeTotal)}</p><p className="mt-2 text-xs text-cova-textSecondary">{income.length} {income.length === 1 ? "transaction" : "transactions"}</p></div><div className="rounded-2xl border border-cova-border bg-cova-surface/75 p-4 xl:p-5"><p className="flex items-center gap-2 text-xs font-medium text-cova-textSecondary"><span className="grid h-7 w-7 place-items-center rounded-lg bg-cova-danger/10 text-cova-danger"><ArrowDownLeft size={15}/></span> Total expenses</p><p className="mt-3 text-[clamp(1.125rem,2.2vw,1.625rem)] font-semibold tracking-tight tabular-nums [overflow-wrap:anywhere] text-cova-danger">{formatPHP(expenseTotal)}</p><p className="mt-2 text-xs text-cova-textSecondary">{expenses.length} {expenses.length === 1 ? "transaction" : "transactions"}</p></div></div>
    <div className="flex flex-col gap-3 rounded-2xl border border-cova-border bg-cova-surface/45 p-3 sm:flex-row sm:items-center"><label className="relative min-w-0 flex-1"><Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-cova-textMuted"/><input className="input h-11 border-transparent bg-cova-bg/70 pl-9 focus:border-cova-primary" type="search" aria-label="Search transactions" placeholder="Search transactions..." value={query} onChange={(event) => setQuery(event.target.value)}/></label><select className="input h-11 border-transparent bg-cova-bg/70 sm:w-48" value={typeFilter} onChange={(event) => setTypeFilter(event.target.value)} aria-label="Filter transactions"><option value="all">All transactions</option><option value="income">Income</option><option value="expense">Expenses</option></select></div>
    {filtered.length ? <div className="overflow-hidden rounded-2xl border border-cova-border bg-cova-surface/45"><div className="grid grid-cols-[minmax(0,1fr)_auto_93px] gap-3 border-b border-cova-border bg-cova-surface/60 px-5 py-3 text-[11px] font-semibold uppercase tracking-[0.15em] text-cova-textMuted"><span>Transaction</span><span>Amount</span><span className="text-center">Actions</span></div>{filtered.map((item) => <div key={item.id} className="grid grid-cols-[minmax(0,1fr)_auto_93px] items-center gap-3 border-b border-cova-border/60 px-5 py-4 transition-colors last:border-0 hover:bg-cova-surfaceHover/50"><div className="flex min-w-0 items-center gap-3"><span className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl ${item.type === "income" ? "bg-cova-success/10 text-cova-success" : "bg-cova-danger/10 text-cova-danger"}`}>{item.type === "income" ? <ArrowUpRight size={17}/> : <ArrowDownLeft size={17}/>}</span><div className="min-w-0"><p className="truncate text-sm font-semibold" title={item.description}>{item.description}</p><p className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-cova-textSecondary"><span>{transactionDate(item.date).toLocaleDateString()}</span><span className="text-cova-borderStrong">·</span><Tag size={11}/><span className="truncate">{item.category ?? "Uncategorized"}</span></p></div></div><span className={`text-sm font-semibold tabular-nums ${item.type === "income" ? "text-cova-success" : "text-cova-text"}`}>{item.type === "income" ? "+" : "-"}{formatPHP(item.amount)}</span><div className="flex"><button className={`btn-ghost p-2 ${item.favorite ? "text-amber-400" : ""}`} onClick={() => toggleFavorite(item)} aria-label={item.favorite ? "Remove transaction from favorites" : "Add transaction to favorites"}><Star size={15} fill={item.favorite ? "currentColor" : "none"}/></button><button className="btn-ghost p-2" onClick={() => openEdit(item)} aria-label="Edit transaction"><Pencil size={15}/></button><button className="btn-ghost p-2 text-cova-danger" onClick={() => remove(item)} aria-label="Delete transaction"><Trash2 size={15}/></button></div></div>)}</div> : <EmptyState icon={WalletIcon} title={transactions.length ? "No matching transactions" : "No transactions yet"} description={transactions.length ? "Try another search or transaction type." : "Record a transaction to see your balance and activity here."} action={!transactions.length && <button className="btn-primary" onClick={openCreate}><Plus size={16}/> Record first transaction</button>}/>}
    <Dialog open={dialogOpen} title={editingId ? "Edit transaction" : "Record a transaction"} description="Transactions are stored in your encrypted vault." onClose={() => setDialogOpen(false)}><form onSubmit={submit} className="space-y-3"><label className="block space-y-1 text-xs text-cova-textMuted">Description<input autoFocus className="input mt-1" required pattern=".*\S.*" title="Enter a description" value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })}/></label><div className="grid gap-3 sm:grid-cols-2"><label className="block space-y-1 text-xs text-cova-textMuted">Amount<input className="input mt-1" type="number" min="0.01" step="0.01" required value={form.amount} onChange={(event) => setForm({ ...form, amount: event.target.value })}/></label><label className="block space-y-1 text-xs text-cova-textMuted">Type<select className="input mt-1" value={form.type} onChange={(event) => setForm({ ...form, type: event.target.value as WalletTransaction["type"], category: "Other" })}><option value="expense">Expense</option><option value="income">Income</option></select></label></div><label className="block space-y-1 text-xs text-cova-textMuted">Category<select className="input mt-1" value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })}>{!categories.includes(form.category) && <option value={form.category}>{form.category}</option>}{categories.map((category) => <option key={category} value={category}>{category}</option>)}</select></label><div className="flex justify-end gap-2 pt-2"><button type="button" className="btn-secondary" onClick={() => setDialogOpen(false)}>Cancel</button><button className="btn-primary">{editingId ? "Save changes" : "Add transaction"}</button></div></form></Dialog>
  </section>;
}
