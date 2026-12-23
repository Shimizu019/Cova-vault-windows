import { useMemo, useState } from "react";
import { ArrowRight, CreditCard, FileText, Folder, Goal, KeyRound, Plus, ShieldCheck, Star } from "lucide-react";
import { Link } from "react-router-dom";
import { Dialog } from "@/components/ui/Dialog";
import { useCredentialStore, useFolderStore, useNoteStore, useSavingsStore, useWalletStore } from "@/store";
import { transactionDate } from "./walletPeriods";
import { formatPHP } from "@/lib/utils";

type Category = "Credentials" | "Wallets" | "Notes" | "Folders" | "Savings";
type FavoriteCard = { id: string; category: Category; title: string; subtitle: string; detail: string; to: string; icon: typeof KeyRound; unpin: () => void; progress?: number };
type PinOption = { id: string; category: Category; title: string; pin: () => void };
const categories: Category[] = ["Credentials", "Wallets", "Notes", "Folders", "Savings"];
const categoryIcon = { Credentials: KeyRound, Wallets: CreditCard, Notes: FileText, Folders: Folder, Savings: Goal };

export function Favorites() {
  const credentials = useCredentialStore((state) => state.credentials);
  const updateCredential = useCredentialStore((state) => state.updateCredential);
  const notes = useNoteStore((state) => state.notes);
  const updateNote = useNoteStore((state) => state.updateNote);
  const transactions = useWalletStore((state) => state.transactions);
  const folders = useFolderStore((state) => state.folders);
  const setFolderFavorite = useFolderStore((state) => state.setFavorite);
  const goals = useSavingsStore((state) => state.goals);
  const entries = useSavingsStore((state) => state.entries);
  const updateGoal = useSavingsStore((state) => state.updateGoal);
  const [category, setCategory] = useState<Category | "All">("All");
  const [pinDialog, setPinDialog] = useState(false);

  const favoriteCards = useMemo<FavoriteCard[]>(() => [
    ...credentials.filter((item) => item.favorite).map((item) => ({ id: item.id, category: "Credentials" as const, title: item.name, subtitle: item.username || item.website || "Saved sign-in", detail: item.website || "Encrypted credential", to: "/credentials", icon: KeyRound, unpin: () => updateCredential(item.id, { favorite: false }) })),
    ...transactions.filter((item) => item.favorite).map((item) => ({ id: item.id, category: "Wallets" as const, title: item.description, subtitle: item.type === "income" ? "Income transaction" : "Expense transaction", detail: `${transactionDate(item.date).toLocaleDateString()} · ${item.type === "income" ? "+" : "−"}${formatPHP(item.amount)}`, to: "/wallet", icon: CreditCard, unpin: () => useWalletStore.setState((state) => ({ transactions: state.transactions.map((transaction) => transaction.id === item.id ? { ...transaction, favorite: false } : transaction) })) })),
    ...notes.filter((item) => item.favorite).map((item) => ({ id: item.id, category: "Notes" as const, title: item.title, subtitle: item.content.trim().replace(/\s+/g, " ").slice(0, 72) || "Private note", detail: `Updated ${new Date(item.updatedAt).toLocaleDateString()}`, to: "/notes", icon: FileText, unpin: () => updateNote(item.id, { favorite: false }) })),
    ...folders.filter((item) => item.favorite).map((item) => {
      const credentialsInFolder = credentials.filter((credential) => credential.folderId === item.id).length;
      const notesInFolder = notes.filter((note) => note.folderId === item.id).length;
      return { id: item.id, category: "Folders" as const, title: item.name, subtitle: `${credentialsInFolder} ${credentialsInFolder === 1 ? "credential" : "credentials"}`, detail: `${notesInFolder} ${notesInFolder === 1 ? "note" : "notes"} · Folder`, to: "/folders", icon: Folder, unpin: () => setFolderFavorite(item.id, false) };
    }),
    ...goals.filter((item) => item.favorite).map((item) => {
      const saved = entries.filter((entry) => entry.goalId === item.id).reduce((sum, entry) => sum + entry.amount, 0);
      const progress = item.target > 0 ? Math.min(100, saved / item.target * 100) : 0;
      return { id: item.id, category: "Savings" as const, title: item.name, subtitle: `${formatPHP(saved)} saved of ${formatPHP(item.target)}`, detail: `${Math.round(progress)}% of goal`, progress, to: "/savings", icon: Goal, unpin: () => updateGoal(item.id, { favorite: false }) };
    }),
  ], [credentials, entries, folders, goals, notes, setFolderFavorite, transactions, updateCredential, updateGoal, updateNote]);
  const pinOptions: PinOption[] = [
    ...credentials.filter((item) => !item.favorite).map((item) => ({ id: item.id, category: "Credentials" as const, title: item.name, pin: () => updateCredential(item.id, { favorite: true }) })),
    ...transactions.filter((item) => !item.favorite).map((item) => ({ id: item.id, category: "Wallets" as const, title: item.description, pin: () => useWalletStore.setState((state) => ({ transactions: state.transactions.map((transaction) => transaction.id === item.id ? { ...transaction, favorite: true } : transaction) })) })),
    ...notes.filter((item) => !item.favorite).map((item) => ({ id: item.id, category: "Notes" as const, title: item.title, pin: () => updateNote(item.id, { favorite: true }) })),
    ...folders.filter((item) => !item.favorite).map((item) => ({ id: item.id, category: "Folders" as const, title: item.name, pin: () => setFolderFavorite(item.id, true) })),
    ...goals.filter((item) => !item.favorite).map((item) => ({ id: item.id, category: "Savings" as const, title: item.name, pin: () => updateGoal(item.id, { favorite: true }) })),
  ];
  const visibleCards = useMemo(() => favoriteCards.filter((item) => category === "All" || item.category === category), [favoriteCards, category]);
  const categoryCounts = categories.map((item) => ({ category: item, count: favoriteCards.filter((favorite) => favorite.category === item).length }));

  return <section className="mx-auto max-w-7xl space-y-5 p-4 sm:p-5 lg:p-6">
    <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"><div className="flex items-center gap-3"><h1 className="text-2xl font-semibold tracking-tight text-cova-text">Favorites</h1><span className="rounded-full border border-cova-border bg-cova-surface px-3 py-1.5 text-xs font-medium text-cova-textSecondary">{favoriteCards.length} Pinned</span></div><button className="btn-primary self-start sm:self-auto" onClick={() => setPinDialog(true)}><Plus size={16}/> Pin Item</button></header>
    <nav className="flex flex-wrap gap-2" aria-label="Filter pinned items"><button onClick={() => setCategory("All")} className={`rounded-xl border px-3.5 py-2 text-xs font-medium transition-colors ${category === "All" ? "border-cova-primary bg-cova-primary text-white" : "border-cova-border bg-cova-surface text-cova-textSecondary hover:text-cova-text"}`}>All <span className="ml-1 opacity-75">{favoriteCards.length}</span></button>{categoryCounts.map(({ category: item, count }) => <button key={item} onClick={() => setCategory(item)} className={`rounded-xl border px-3.5 py-2 text-xs font-medium transition-colors ${category === item ? "border-cova-primary bg-cova-primary text-white" : "border-cova-border bg-cova-surface text-cova-textSecondary hover:text-cova-text"}`}>{item}<span className="ml-1 opacity-75">{count}</span></button>)}</nav>
    {visibleCards.length ? <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{visibleCards.map((item) => { const Icon = item.icon; return <article key={`${item.category}-${item.id}`} className="flex min-h-[220px] flex-col rounded-2xl border border-cova-border bg-gradient-to-br from-cova-surface to-cova-bg p-4 transition-all hover:-translate-y-0.5 hover:border-cova-borderStrong hover:shadow-lg hover:shadow-black/10 sm:p-5"><div className="flex items-center justify-between"><span className="rounded-full border border-cova-primary/25 bg-cova-primary/10 px-2.5 py-1 text-[10px] font-semibold text-cova-primary">{item.category}</span><button className="btn-ghost h-8 w-8 p-0 text-amber-400" onClick={item.unpin} aria-label={`Unpin ${item.title}`} title="Unpin item"><Star size={17} fill="currentColor"/></button></div><span className="mt-3 grid h-10 w-10 place-items-center rounded-xl border border-cova-border bg-cova-bg text-cova-textSecondary"><Icon size={19}/></span><h2 className="mt-3 truncate text-base font-semibold text-cova-text" title={item.title}>{item.title}</h2><p className="mt-1 line-clamp-2 text-sm text-cova-textSecondary">{item.subtitle}</p>{item.progress !== undefined && <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-cova-bg"><div className="h-full rounded-full bg-cova-success" style={{ width: `${item.progress}%` }}/></div>}<div className="mt-auto flex items-end justify-between gap-2 pt-3"><p className="truncate text-xs text-cova-textMuted">{item.detail}</p><Link to={item.to} state={{ selectedId: item.id }} className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-cova-primary hover:text-cova-primaryHover">Open <ArrowRight size={13}/></Link></div></article>; })}</div> : <div className="rounded-2xl border border-dashed border-cova-border bg-cova-surface/35 px-6 py-12 text-center"><span className="mx-auto grid h-12 w-12 place-items-center rounded-xl border border-cova-primary/20 bg-cova-primary/10 text-cova-primary"><ShieldCheck size={22}/></span><h2 className="mt-4 text-lg font-semibold text-cova-text">{favoriteCards.length ? `No pinned ${category === "All" ? "items" : category.toLowerCase()}` : "No favorites yet"}</h2><p className="mx-auto mt-1 max-w-md text-sm text-cova-textMuted">{favoriteCards.length ? "Choose another category or pin an item from your vault." : "Pin credentials, wallet transactions, notes, folders, or savings goals to keep them close."}</p><button className="btn-primary mt-4" onClick={() => setPinDialog(true)}><Plus size={15}/> Pin an item</button></div>}
    <Dialog open={pinDialog} title="Pin an item" description="Choose a real item from your vault to add it to Favorites." onClose={() => setPinDialog(false)}>{pinOptions.length ? <div className="max-h-[55vh] space-y-1 overflow-y-auto">{pinOptions.map((item) => { const Icon = categoryIcon[item.category]; return <button key={`${item.category}-${item.id}`} onClick={() => { item.pin(); }} className="flex w-full items-center gap-3 rounded-xl border border-cova-border/60 px-3 py-2.5 text-left hover:bg-cova-surfaceHover"><span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-cova-bg text-cova-textSecondary"><Icon size={16}/></span><span className="min-w-0 flex-1"><span className="block truncate text-sm font-medium text-cova-text">{item.title}</span><span className="mt-0.5 block text-[11px] text-cova-textMuted">{item.category}</span></span><Plus size={15} className="text-cova-primary"/></button>; })}</div> : <div className="py-8 text-center"><Star size={24} className="mx-auto text-cova-textMuted"/><p className="mt-3 text-sm font-medium text-cova-text">Everything is already pinned</p><p className="mt-1 text-xs text-cova-textMuted">Unpin an item or add something new to your vault.</p></div>}</Dialog>
  </section>;
}
