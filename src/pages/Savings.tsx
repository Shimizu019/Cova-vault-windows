import { useLocation } from "react-router-dom";
import { useMemo, useState } from "react";
import { Check, Goal, LockKeyhole, Pencil, Plus, Star, Trash2, Wallet } from "lucide-react";
import { Dialog } from "@/components/ui/Dialog";
import { EmptyState } from "@/components/ui/PageHeading";
import { useActivityStore, useSavingsStore, type SavingsEntry } from "@/store";
import { formatPHP } from "@/lib/utils";

function formatDate(value: string) {
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? date.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" }) : "Date unavailable";
}

export function Savings() {
  const location = useLocation();
  const { goals, entries, addGoal, updateGoal, removeGoal, addEntry, updateEntry, removeEntry } = useSavingsStore();
  const record = useActivityStore((state) => state.record);
  const [dialogOpen, setDialogOpen] = useState(() => location.state?.quickAdd === true);
  const [dialogMode, setDialogMode] = useState<"goal" | "entry">("goal");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [entryGoalId, setEntryGoalId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [target, setTarget] = useState("");
  const [entryAmount, setEntryAmount] = useState("");
  const [entryNote, setEntryNote] = useState("");
  const [amounts, setAmounts] = useState<Record<string, string>>({});

  const goalSummaries = useMemo(() => goals.map((goal) => {
    const goalEntries = entries.filter((entry) => entry.goalId === goal.id).sort((a, b) => b.date.localeCompare(a.date));
    const saved = goalEntries.reduce((sum, entry) => sum + entry.amount, 0);
    const remaining = Math.max(0, goal.target - saved);
    const progress = goal.target > 0 ? Math.min(100, (saved / goal.target) * 100) : 0;
    return { goal, goalEntries, saved, remaining, progress };
  }), [goals, entries]);

  const totalSaved = goalSummaries.reduce((sum, item) => sum + item.saved, 0);
  const totalTarget = goals.reduce((sum, goal) => sum + goal.target, 0);
  const totalRemaining = goalSummaries.reduce((sum, item) => sum + item.remaining, 0);
  const totalProgress = totalTarget > 0 ? Math.min(100, (totalSaved / totalTarget) * 100) : 0;
  const completedGoals = goalSummaries.filter((item) => item.progress >= 100).length;

  const openCreateGoal = () => {
    setDialogMode("goal");
    setEditingId(null);
    setName("");
    setTarget("");
    setDialogOpen(true);
  };

  const openEditGoal = (id: string) => {
    const goal = goals.find((item) => item.id === id);
    if (!goal) return;
    setDialogMode("goal");
    setEditingId(id);
    setName(goal.name);
    setTarget(String(goal.target));
    setDialogOpen(true);
  };

  const openEditEntry = (entry: SavingsEntry) => {
    setDialogMode("entry");
    setEditingId(entry.id);
    setEntryGoalId(entry.goalId);
    setEntryAmount(String(entry.amount));
    setEntryNote(entry.note);
    setDialogOpen(true);
  };

  const submitGoal = (event: React.FormEvent) => {
    event.preventDefault();
    const value = Number(target);
    if (!name.trim() || !Number.isFinite(value) || value <= 0) return;
    if (editingId) {
      updateGoal(editingId, { name: name.trim(), target: value });
      record("savings", "Savings goal updated", name.trim());
    } else {
      addGoal(name.trim(), value);
      record("savings", "Savings goal created", name.trim());
    }
    setDialogOpen(false);
  };

  const submitEntry = (event: React.FormEvent) => {
    event.preventDefault();
    const value = Number(entryAmount);
    const goal = goals.find((item) => item.id === entryGoalId);
    if (!editingId || !goal || !Number.isFinite(value) || value <= 0) return;
    updateEntry(editingId, { amount: value, note: entryNote.trim() || "Contribution" });
    record("savings", "Contribution updated", `${goal.name}: ${formatPHP(value)}`);
    setDialogOpen(false);
  };

  const addContribution = (goalId: string) => {
    const value = Number(amounts[goalId]);
    const goal = goals.find((item) => item.id === goalId);
    if (!goal || !Number.isFinite(value) || value <= 0) return;
    addEntry(goalId, value, "Contribution");
    record("savings", "Contribution added", `${goal.name}: ${formatPHP(value)}`);
    setAmounts((current) => ({ ...current, [goalId]: "" }));
  };

  return <section className="mx-auto max-w-none space-y-5 p-4 sm:p-5 lg:p-6">
    <header className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-3"><h1 className="text-2xl font-semibold tracking-tight text-cova-text">Savings</h1><span className="rounded-full border border-cova-border bg-cova-surface px-2.5 py-1 font-mono text-xs text-cova-textSecondary">{goals.length} {goals.length === 1 ? "goal" : "goals"}</span></div>
      <button className="btn-primary" onClick={openCreateGoal}><Plus size={16}/> New goal</button>
    </header>

    <section className="rounded-2xl border border-cova-border bg-gradient-to-br from-cova-surface to-cova-bg/80 p-4 sm:p-5 lg:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3"><div><div className="flex flex-wrap items-center gap-2.5"><h2 className="flex items-center gap-2 text-base font-semibold text-cova-text"><Goal size={19} className="text-cova-primary"/> Total saved across goals</h2><span className="inline-flex items-center gap-1.5 rounded-full border border-cova-success/20 bg-cova-success/10 px-2.5 py-1 text-[11px] font-medium text-cova-success"><LockKeyhole size={11}/> Encrypted in vault</span></div><p className="mt-1 text-xs text-cova-textMuted">Manual contributions recorded in your local vault</p></div><p className="text-sm text-cova-textSecondary"><span className="font-semibold text-cova-text">{Math.round(totalProgress)}% complete</span><span className="px-2 text-cova-borderStrong">·</span>{formatPHP(totalRemaining)} remaining</p></div>
      <div className="mt-5 flex flex-wrap items-baseline gap-x-3 gap-y-1"><span className="text-3xl font-semibold tracking-tight text-cova-text sm:text-4xl">{formatPHP(totalSaved)}</span><span className="text-sm text-cova-textMuted">of {formatPHP(totalTarget)} total target</span></div>
      <div className="mt-5 grid gap-3 border-b border-cova-border/70 pb-5 sm:grid-cols-2 xl:grid-cols-4"><div><p className="text-xs text-cova-textMuted">Goals</p><p className="mt-1 text-sm font-semibold text-cova-text">{goals.length}</p></div><div><p className="text-xs text-cova-textMuted">Contributions</p><p className="mt-1 text-sm font-semibold text-cova-text">{entries.length}</p></div><div><p className="text-xs text-cova-textMuted">Completed goals</p><p className="mt-1 text-sm font-semibold text-cova-text">{completedGoals}</p></div><div><p className="text-xs text-cova-textMuted">Still to save</p><p className="mt-1 text-sm font-semibold text-cova-text">{formatPHP(totalRemaining)}</p></div></div>
      <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-cova-bg"><div className="h-full rounded-full bg-cova-gradient transition-[width] duration-300" style={{ width: `${totalProgress}%` }}/></div>
    </section>

    {goals.length ? <div className="grid gap-4 xl:grid-cols-2">{goalSummaries.map(({ goal, goalEntries, saved, remaining, progress }) => <article key={goal.id} className="rounded-2xl border border-cova-border bg-cova-surface/55 p-4 transition-colors hover:border-cova-borderStrong sm:p-5">
      <div className="flex items-start justify-between gap-3"><div className="flex min-w-0 items-start gap-3"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-cova-primary/20 bg-cova-primary/10 text-cova-primary"><Wallet size={19}/></span><div className="min-w-0"><h2 className="truncate text-base font-semibold text-cova-text" title={goal.name}>{goal.name}</h2><p className="mt-1 text-xs text-cova-textMuted">{progress >= 100 ? "Target reached" : "Savings goal"}<span className="px-1.5 text-cova-borderStrong">·</span>Created {formatDate(goal.createdAt)}</p></div></div><div className="flex shrink-0 items-center"><button className={`btn-ghost h-8 w-8 p-0 ${goal.favorite ? "text-cova-warning" : ""}`} onClick={() => updateGoal(goal.id, { favorite: !goal.favorite })} aria-label={goal.favorite ? "Remove goal from favorites" : "Add goal to favorites"} title={goal.favorite ? "Remove from Favorites" : "Add to Favorites"}><Star size={15} fill={goal.favorite ? "currentColor" : "none"}/></button><button className="btn-ghost h-8 w-8 p-0" onClick={() => openEditGoal(goal.id)} aria-label="Edit goal" title="Edit goal"><Pencil size={14}/></button><button className="btn-ghost h-8 w-8 p-0 text-cova-danger" onClick={() => { removeGoal(goal.id); record("savings", "Savings goal deleted", goal.name); }} aria-label="Delete goal" title="Delete goal"><Trash2 size={14}/></button></div></div>
      <div className="mt-5 flex flex-wrap items-baseline gap-x-2 gap-y-1"><span className="text-2xl font-semibold tracking-tight text-cova-text">{formatPHP(saved)}</span><span className="text-sm text-cova-textMuted">saved of {formatPHP(goal.target)}</span></div>
      <div className="mt-3 flex items-center justify-between gap-3 text-xs"><span className="text-cova-textMuted">{formatPHP(remaining)} remaining</span><span className="font-medium text-cova-text">{Math.round(progress)}% achieved</span></div><div className="mt-2 h-2 overflow-hidden rounded-full bg-cova-bg"><div className={`h-full rounded-full transition-[width] duration-300 ${progress >= 100 ? "bg-cova-success" : "bg-cova-gradient"}`} style={{ width: `${progress}%` }}/></div>
      <form className="mt-4 flex gap-2" onSubmit={(event) => { event.preventDefault(); addContribution(goal.id); }}><input aria-label={`Contribution to ${goal.name}`} className="input h-10" type="number" min="0.01" step="0.01" placeholder="Add a contribution" value={amounts[goal.id] ?? ""} onChange={(event) => setAmounts((current) => ({ ...current, [goal.id]: event.target.value }))}/><button className="btn-secondary h-10 shrink-0" type="submit"><Plus size={14}/> Add</button></form>
      <div className="mt-4 border-t border-cova-border/70 pt-3"><div className="mb-1 flex items-center justify-between"><h3 className="text-xs font-semibold text-cova-textSecondary">Contributions</h3><span className="text-[11px] text-cova-textMuted">{goalEntries.length}</span></div>{goalEntries.length ? <div className="max-h-40 divide-y divide-cova-border/50 overflow-y-auto scrollbar-thin">{goalEntries.map((entry) => <div key={entry.id} className="flex items-center gap-3 py-2"><div className="min-w-0 flex-1"><p className="truncate text-xs font-medium text-cova-text">{entry.note || "Contribution"}</p><time className="mt-0.5 block text-[10px] text-cova-textMuted">{formatDate(entry.date)}</time></div><span className="shrink-0 text-xs font-semibold text-cova-success">+{formatPHP(entry.amount)}</span><button className="btn-ghost h-7 w-7 shrink-0 p-0" onClick={() => openEditEntry(entry)} aria-label="Edit contribution" title="Edit contribution"><Pencil size={12}/></button><button className="btn-ghost h-7 w-7 shrink-0 p-0 text-cova-danger" onClick={() => { removeEntry(entry.id); record("savings", "Contribution removed", goal.name); }} aria-label="Remove contribution" title="Remove contribution"><Trash2 size={12}/></button></div>)}</div> : <p className="py-2 text-xs text-cova-textMuted">No contributions yet.</p>}</div>
    </article>)}</div> : <EmptyState icon={Goal} title="No savings goals yet" description="Create a goal, then add contributions as you save. Your progress is tracked locally in the encrypted vault." action={<button className="btn-primary" onClick={openCreateGoal}><Plus size={16}/> Create your first goal</button>}/>}

    <Dialog open={dialogOpen} title={dialogMode === "entry" ? "Edit contribution" : editingId ? "Edit savings goal" : "Create savings goal"} description={dialogMode === "entry" ? "Update this contribution record." : "Set a target and track contributions over time."} onClose={() => setDialogOpen(false)}>
      {dialogMode === "entry" ? <form onSubmit={submitEntry} className="space-y-3"><label className="block space-y-1 text-xs text-cova-textMuted">Amount<input autoFocus required min="0.01" step="0.01" type="number" className="input mt-1" value={entryAmount} onChange={(event) => setEntryAmount(event.target.value)}/></label><label className="block space-y-1 text-xs text-cova-textMuted">Description<input className="input mt-1" maxLength={100} value={entryNote} onChange={(event) => setEntryNote(event.target.value)}/></label><div className="flex justify-end gap-2 pt-2"><button type="button" className="btn-secondary" onClick={() => setDialogOpen(false)}>Cancel</button><button className="btn-primary"><Check size={14}/> Save contribution</button></div></form> : <form onSubmit={submitGoal} className="space-y-3"><label className="block space-y-1 text-xs text-cova-textMuted">Goal name<input autoFocus required maxLength={100} className="input mt-1" value={name} onChange={(event) => setName(event.target.value)}/></label><label className="block space-y-1 text-xs text-cova-textMuted">Target amount<input required min="0.01" step="0.01" type="number" className="input mt-1" value={target} onChange={(event) => setTarget(event.target.value)}/></label><div className="flex justify-end gap-2 pt-2"><button type="button" className="btn-secondary" onClick={() => setDialogOpen(false)}>Cancel</button><button className="btn-primary">{editingId ? "Save changes" : "Create goal"}</button></div></form>}
    </Dialog>
  </section>;
}
