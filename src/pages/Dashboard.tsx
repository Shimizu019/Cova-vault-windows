import { smoothPath } from "@/lib/chartPath";
import { useMemo, useState, type ReactNode } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, CalendarDays, CheckSquare, FileText, Folder, Goal, KeyRound, Plus, ShieldCheck, Star, Wallet, WalletCards, type LucideIcon } from "lucide-react";
import { Dialog } from "@/components/ui/Dialog";
import { useVault } from "@/context/VaultSessionContext";
import { useActivityStore, useCalendarStore, useCredentialStore, useFolderStore, useNoteStore, useSavingsStore, useSettingsStore, useTaskStore, useWalletStore, type ActivityItem, type WalletTransaction } from "@/store";
import { formatPHP, formatRelativeTime } from "@/lib/utils";

const dateKey = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
const itemDateKey = (value?: string) => {
  if (!value) return "";
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? "" : dateKey(parsed);
};

function formatTime(value?: string) {
  if (!value) return "No time set";
  const [hours, minutes] = value.split(":").map(Number);
  if (!Number.isFinite(hours) || !Number.isFinite(minutes)) return value;
  return new Date(2000, 0, 1, hours, minutes).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
}

const axisMoney = new Intl.NumberFormat("en-PH", {
  style: "currency",
  currency: "PHP",
  notation: "compact",
  maximumSignificantDigits: 3,
});

function activityCategory(type: ActivityItem["type"]) {
  const categories: Record<ActivityItem["type"], { label: string; className: string }> = {
    credentials: { label: "Credentials", className: "bg-cova-primary/15 text-cova-accent" },
    notes: { label: "Notes", className: "bg-cova-notes/10 text-cova-notes" },
    tasks: { label: "Tasks", className: "bg-cova-tasks/10 text-cova-tasks" },
    wallet: { label: "Wallet", className: "bg-cova-success/10 text-cova-success" },
    savings: { label: "Savings", className: "bg-cova-primary/15 text-cova-accent" },
    calendar: { label: "Calendar", className: "bg-cova-primary/15 text-cova-accent" },
  };
  return categories[type];
}

function DashboardTrend({ transactions, entries }: { transactions: WalletTransaction[]; entries: Array<{ amount: number; date: string }> }) {
  const points = useMemo(() => {
    const current = new Date();
    return Array.from({ length: 6 }, (_, index) => {
      const month = new Date(current.getFullYear(), current.getMonth() - 5 + index, 1);
      const key = `${month.getFullYear()}-${String(month.getMonth() + 1).padStart(2, "0")}`;
      const income = transactions.reduce((sum, transaction) => {
        const date = new Date(transaction.date);
        return sum + (transaction.type === "income" && !Number.isNaN(date.getTime()) && `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}` === key ? transaction.amount : 0);
      }, 0);
      const savings = entries.reduce((sum, entry) => {
        const date = new Date(entry.date);
        return sum + (!Number.isNaN(date.getTime()) && `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}` === key ? entry.amount : 0);
      }, 0);
      return { label: month.toLocaleDateString(undefined, { month: "short" }), income, savings };
    });
  }, [transactions, entries]);

  const width = 760;
  const height = 330;
  const left = 58;
  const right = 26;
  const top = 30;
  const bottom = 38;
  const plotWidth = width - left - right;
  const plotHeight = height - top - bottom;
  const maximum = Math.max(1, ...points.flatMap((point) => [point.income, point.savings]));
  const rawStep = maximum / 4;
  const unit = 10 ** Math.floor(Math.log10(rawStep));
  const step = Math.ceil(rawStep / unit) * unit;
  const yMax = step * 4;
  const coordinates = points.map((point, index) => ({
    ...point,
    x: left + (index / (points.length - 1)) * plotWidth,
    incomeY: top + plotHeight - (point.income / yMax) * plotHeight,
    savingsY: top + plotHeight - (point.savings / yMax) * plotHeight,
  }));
  const lastPoint = coordinates.at(-1);
  const incomePath = smoothPath(coordinates.map((point) => ({ x: point.x, y: point.incomeY })));
  const savingsPath = smoothPath(coordinates.map((point) => ({ x: point.x, y: point.savingsY })));
  const baseline = top + plotHeight;
  const areaFor = (path: string) => `${path} L${lastPoint?.x},${baseline} L${coordinates[0].x},${baseline} Z`;
  const hasData = points.some((point) => point.income > 0 || point.savings > 0);

  return <section className="min-w-0 rounded-2xl border border-cova-border bg-gradient-to-br from-cova-surface to-cova-surface/75 p-5 shadow-sm sm:p-6 xl:p-7">
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div><h2 className="text-lg font-semibold tracking-tight text-cova-text">Cash flow &amp; savings trend</h2><p className="mt-1 text-sm text-cova-textMuted">Last six months · wallet income and savings contributions</p></div>
      <div className="flex items-center gap-4 pt-1 text-xs text-cova-textSecondary"><span className="inline-flex items-center gap-2"><i className="h-2.5 w-2.5 rounded-full bg-cova-success"/>Income</span><span className="inline-flex items-center gap-2"><i className="h-2.5 w-2.5 rounded-full bg-cova-primary"/>Savings</span></div>
    </div>
    {hasData ? <svg className="mt-5 block h-auto w-full overflow-visible" viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Monthly wallet income and savings contributions for the last six months">
      <defs><linearGradient id="dashboard-income-area" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#10b981" stopOpacity=".24"/><stop offset="100%" stopColor="#10b981" stopOpacity="0"/></linearGradient><linearGradient id="dashboard-savings-area" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#8b5cf6" stopOpacity=".2"/><stop offset="100%" stopColor="#8b5cf6" stopOpacity="0"/></linearGradient></defs>
      {[0, 0.25, 0.5, 0.75, 1].map((fraction) => { const y = top + plotHeight * fraction; return <g key={fraction}><line x1={left} x2={width - right} y1={y} y2={y} stroke="rgba(148,163,184,.15)" strokeDasharray="5 6"/><text x={left - 10} y={y + 4} textAnchor="end" fill="#8a91a2" fontSize="14">{axisMoney.format(yMax * (1 - fraction))}</text></g>; })}
      {coordinates.map((point) => (
        <text key={point.label} x={point.x} y={height - 10} textAnchor="middle" fill="#a4acc0" fontSize="14">{point.label}</text>
      ))}
      <g className="trend-series">
        <path d={areaFor(incomePath)} fill="url(#dashboard-income-area)"/><path d={areaFor(savingsPath)} fill="url(#dashboard-savings-area)"/>
        <path d={incomePath} fill="none" stroke="#10b981" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"/><path d={savingsPath} fill="none" stroke="#8b5cf6" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"/>
        {coordinates.map((point) => (
          <g key={point.label}>
            <title>{`${point.label} · Income ${formatPHP(point.income)} · Savings ${formatPHP(point.savings)}`}</title>
            <circle cx={point.x} cy={point.incomeY} r="6" fill="#10b981" stroke="#12141d" strokeWidth="2" />
            <circle cx={point.x} cy={point.savingsY} r="6" strokeWidth="2"
              fill={point.income === point.savings ? "#12141d" : "#8b5cf6"}
              stroke={point.income === point.savings ? "#a4acc0" : "#12141d"} />
          </g>
        ))}
        {lastPoint && Math.max(lastPoint.income, lastPoint.savings) === maximum && (
          <text x={lastPoint.x} y={Math.min(lastPoint.incomeY, lastPoint.savingsY) - 13}
            textAnchor="end" fontSize="16" fontWeight="600" fill="#e2e8f0">
            {formatPHP(maximum)}
          </text>
        )}
      </g>
    </svg> : <div className="flex min-h-[300px] flex-col items-center justify-center px-6 text-center sm:min-h-[330px]"><span className="grid h-14 w-14 place-items-center rounded-2xl border border-cova-border bg-cova-bg text-cova-textMuted"><WalletCards size={23}/></span><p className="mt-4 text-base font-semibold text-cova-text">No trend data yet</p><p className="mt-1 max-w-sm text-sm leading-relaxed text-cova-textMuted">Recorded wallet income and savings contributions will appear here by month.</p></div>}
  </section>;
}

type DashFavorite = { id: string; title: string; detail: string; type: string; href: string; icon: LucideIcon };

function PanelEmpty({ icon: Icon, title, detail, action }: { icon: LucideIcon; title: string; detail: string; action?: ReactNode }) {
  return <div className="flex min-h-[190px] flex-col items-center justify-center rounded-xl border border-dashed border-cova-border bg-cova-bg/25 px-5 text-center"><Icon size={22} className="text-cova-textMuted"/><p className="mt-3 text-sm font-medium text-cova-text">{title}</p><p className="mt-1 max-w-sm text-xs leading-relaxed text-cova-textMuted">{detail}</p>{action}</div>;
}

export function Dashboard() {
  const navigate = useNavigate();
  const { isUnlocked } = useVault();
  const credentials = useCredentialStore((state) => state.credentials);
  const notes = useNoteStore((state) => state.notes);
  const tasks = useTaskStore((state) => state.tasks);
  const transactions = useWalletStore((state) => state.transactions);
  const getBalance = useWalletStore((state) => state.getBalance);
  const goals = useSavingsStore((state) => state.goals);
  const entries = useSavingsStore((state) => state.entries);
  const folders = useFolderStore((state) => state.folders);
  const calendarEvents = useCalendarStore((state) => state.events);
  const user = useSettingsStore((state) => state.user);
  const activities = useActivityStore((state) => state.activities);
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const today = new Date();
  const todayKey = dateKey(today);
  const todayLabel = today.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });
  const openTasks = tasks.filter((task) => task.status !== "done");
  const dueToday = openTasks.filter((task) => itemDateKey(task.dueDate) === todayKey).length;
  const savedTotal = entries.reduce((sum, entry) => sum + entry.amount, 0);
  const savingsTarget = goals.reduce((sum, goal) => sum + goal.target, 0);
  const savingsProgress = savingsTarget > 0 ? Math.min(100, (savedTotal / savingsTarget) * 100) : 0;
  const agenda = useMemo(() => [
    ...tasks.filter((task) => itemDateKey(task.dueDate) === todayKey).map((task) => ({ id: `task-${task.id}`, title: task.title, kind: "Task", time: task.startTime ? `${formatTime(task.startTime)}${task.endTime ? ` – ${formatTime(task.endTime)}` : ""}` : "No time set", sortTime: task.startTime ?? "99:99", href: "/tasks", icon: CheckSquare })),
    ...calendarEvents.filter((event) => itemDateKey(event.date) === todayKey).map((event) => ({ id: `event-${event.id}`, title: event.title, kind: "Reminder", time: "All day", sortTime: "99:98", href: "/calendar", icon: CalendarDays })),
  ].sort((a, b) => a.sortTime.localeCompare(b.sortTime)), [tasks, calendarEvents, todayKey]);
  const favorites = useMemo<DashFavorite[]>(() => [
    ...credentials.filter((item) => item.favorite).map((item) => ({ id: `credential-${item.id}`, title: item.name, detail: item.username || item.website || "Credential", type: "Credentials", href: "/credentials", icon: KeyRound })),
    ...notes.filter((item) => item.favorite).map((item) => ({ id: `note-${item.id}`, title: item.title, detail: "Private note", type: "Notes", href: "/notes", icon: FileText })),
    ...folders.filter((item) => item.favorite).map((item) => ({ id: `folder-${item.id}`, title: item.name, detail: "Folder", type: "Folders", href: "/folders", icon: Folder })),
    ...goals.filter((item) => item.favorite).map((item) => ({ id: `goal-${item.id}`, title: item.name, detail: "Savings goal", type: "Savings", href: "/savings", icon: Goal })),
    ...transactions.filter((item) => item.favorite).map((item) => ({ id: `transaction-${item.id}`, title: item.description, detail: `${item.type === "income" ? "+" : "−"}${formatPHP(item.amount)}`, type: "Wallet", href: "/wallet", icon: Wallet })),
  ], [credentials, notes, folders, goals, transactions]);
  const recentActivities = activities.slice(0, 3);
  const quickItems = [
    { title: "Credential", description: "Save a sign-in", icon: KeyRound, href: "/credentials" },
    { title: "Note", description: "Write a private note", icon: FileText, href: "/notes" },
    { title: "Task", description: "Add a to-do", icon: CheckSquare, href: "/tasks" },
    { title: "Wallet entry", description: "Record income or expense", icon: Wallet, href: "/wallet?new=1" },
    { title: "Savings goal", description: "Set a savings target", icon: Goal, href: "/savings" },
  ];

  return <div className="mx-auto w-full max-w-[1900px] space-y-5 p-5 sm:space-y-6 sm:p-6 xl:p-8">
    <header className="flex flex-wrap items-center justify-between gap-4"><div className="flex flex-wrap items-center gap-4"><h1 className="text-3xl font-semibold tracking-tight text-cova-text">Dashboard</h1><span className="inline-flex items-center gap-2 rounded-full border border-cova-success/20 bg-cova-success/10 px-3 py-1.5 text-sm font-medium text-cova-success"><i className="h-2 w-2 rounded-full bg-cova-success"/>{isUnlocked ? "Vault unlocked" : "Vault locked"}</span></div><button className="btn-primary min-h-11 px-5 text-sm" onClick={() => setQuickAddOpen(true)}><Plus size={17}/> Quick add</button></header>

    <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4 xl:gap-5">
      <article className="min-w-0 rounded-2xl border border-cova-border bg-gradient-to-br from-cova-surface to-cova-surface/70 p-5 shadow-sm xl:p-6"><p className="text-sm font-medium text-cova-textMuted">Wallet balance</p><p className="mt-3 truncate text-3xl font-semibold tracking-tight text-cova-text">{formatPHP(getBalance())}</p><p className="mt-2 text-xs text-cova-textMuted">{transactions.length} recorded {transactions.length === 1 ? "transaction" : "transactions"}</p></article>
      <article className="min-w-0 rounded-2xl border border-cova-border bg-gradient-to-br from-cova-surface to-cova-surface/70 p-5 shadow-sm xl:p-6"><div className="flex items-center justify-between gap-2"><p className="text-sm font-medium text-cova-textMuted">Savings progress</p><Goal size={18} className="text-cova-primary"/></div><p className="mt-3 truncate text-3xl font-semibold tracking-tight text-cova-text">{formatPHP(savedTotal)}</p><p className="mt-2 text-xs text-cova-textMuted">{savingsTarget ? `${Math.round(savingsProgress)}% of ${formatPHP(savingsTarget)} target` : `${goals.length} ${goals.length === 1 ? "goal" : "goals"} · no targets yet`}</p>{savingsTarget > 0 && <div className="mt-4 h-2 overflow-hidden rounded-full bg-cova-bg"><div className="h-full rounded-full bg-cova-gradient transition-[width]" style={{ width: `${savingsProgress}%` }}/></div>}</article>
      <article className="min-w-0 rounded-2xl border border-cova-border bg-gradient-to-br from-cova-surface to-cova-surface/70 p-5 shadow-sm xl:p-6"><div className="flex items-center justify-between gap-2"><p className="text-sm font-medium text-cova-textMuted">Vault security</p><ShieldCheck size={18} className="shrink-0 text-cova-success"/></div><p className="mt-3 truncate text-3xl font-semibold tracking-tight text-cova-text">{isUnlocked ? "Unlocked" : "Locked"}</p><p className="mt-2 text-xs text-cova-textMuted">Local vault session · {credentials.length} credentials</p></article>
      <article className="min-w-0 rounded-2xl border border-cova-border bg-gradient-to-br from-cova-surface to-cova-surface/70 p-5 shadow-sm xl:p-6"><div className="flex items-center justify-between gap-2"><p className="text-sm font-medium text-cova-textMuted">Today&apos;s tasks</p><CheckSquare size={18} className="shrink-0 text-cova-tasks"/></div><p className="mt-3 text-3xl font-semibold tracking-tight text-cova-text">{dueToday}</p><p className="mt-2 text-xs text-cova-textMuted">{agenda.length} items on today&apos;s agenda</p></article>
    </section>

    <div className="grid gap-5 xl:grid-cols-[minmax(0,1.65fr)_minmax(320px,.95fr)] xl:gap-6">
      <DashboardTrend transactions={transactions} entries={entries}/>
      <section className="min-h-[390px] min-w-0 rounded-2xl border border-cova-border bg-gradient-to-br from-cova-surface to-cova-surface/75 p-5 shadow-sm sm:p-6 xl:p-7"><div className="flex items-start justify-between gap-3"><div><h2 className="text-lg font-semibold tracking-tight text-cova-text">Today&apos;s agenda</h2><p className="mt-1 text-sm text-cova-textMuted">{todayLabel}</p></div><CalendarDays size={20} className="text-cova-primary"/></div>{agenda.length ? <div className="mt-5 space-y-3">{agenda.slice(0, 3).map((item) => <Link key={item.id} to={item.href} className="flex min-h-[88px] items-center gap-3 rounded-xl border border-cova-borderStrong/80 bg-cova-bg/45 px-4 py-3.5 transition-colors hover:border-cova-primary/40 hover:bg-cova-surfaceHover/65"><span className="min-w-0 flex-1"><span className="block text-xs text-cova-textMuted">{item.time}</span><span className="mt-1.5 block truncate text-sm font-medium text-cova-text">{item.title}</span></span><span className="shrink-0 rounded-full bg-cova-primary/10 px-3 py-1 text-[11px] font-medium text-cova-primary">{item.kind}</span></Link>)}{agenda.length > 3 && <Link to="/calendar" className="block pt-1 text-center text-sm font-medium text-cova-primary hover:text-cova-primaryHover">View all {agenda.length} items</Link>}</div> : <div className="mt-5"><PanelEmpty icon={CalendarDays} title="Nothing scheduled today" detail="Tasks and calendar reminders due today will show here." action={<Link to="/calendar" className="btn-secondary mt-4 h-9 text-xs"><Plus size={13}/> Add a reminder</Link>}/></div>}</section>
    </div>

    <div className="grid gap-5 xl:grid-cols-[minmax(0,.95fr)_minmax(0,1.35fr)] xl:gap-6">
      <section className="min-h-[320px] min-w-0 rounded-2xl border border-cova-border bg-gradient-to-br from-cova-surface to-cova-surface/75 p-5 shadow-sm sm:p-6"><div className="flex items-center justify-between gap-3"><h2 className="text-lg font-semibold tracking-tight text-cova-text">Pinned Favorites</h2><Link to="/favorites" className="inline-flex shrink-0 items-center gap-1.5 text-xs font-medium text-cova-primary hover:text-cova-primaryHover">View all <ArrowRight size={14}/></Link></div>{favorites.length ? <div className="mt-5 grid gap-3" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 220px), 1fr))" }}>{favorites.slice(0, 3).map((item) => { const Icon = item.icon; return <Link key={item.id} to={item.href} className="relative flex min-h-[220px] w-full max-w-[240px] min-w-0 flex-col items-start gap-3 rounded-xl border border-cova-borderStrong/80 bg-cova-bg/45 p-4 transition-colors hover:border-cova-primary/40 hover:bg-cova-surfaceHover/60"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-cova-border bg-cova-surface text-cova-accent"><Icon size={18}/></span><span className="min-w-0 w-full"><span className="block min-h-10 break-words pr-4 text-sm font-semibold leading-5 text-cova-text">{item.title}</span><span className="mt-1 block truncate text-xs text-cova-textSecondary">{item.detail}</span><span className="mt-2 block text-[11px] text-cova-textMuted">{item.type}</span></span><Star size={14} className="absolute right-4 top-4 text-cova-warning" fill="currentColor"/></Link>; })}</div> : <div className="mt-5"><PanelEmpty icon={Star} title="No pinned items yet" detail="Favorite a credential, note, folder, wallet entry, or savings goal to see it here."/></div>}</section>

      <section className="min-h-[320px] min-w-0 rounded-2xl border border-cova-border bg-gradient-to-br from-cova-surface to-cova-surface/75 p-5 shadow-sm sm:p-6"><h2 className="text-lg font-semibold tracking-tight text-cova-text">Recent Vault Activity</h2>{recentActivities.length ? <div className="mt-4 divide-y divide-cova-border/70">{recentActivities.map((activity) => { const category = activityCategory(activity.type); return <div key={activity.id} className="flex min-h-[78px] items-center gap-4 py-3"><div className="min-w-0 flex-1"><p className="truncate text-sm font-medium text-cova-text">{activity.detail ? `${activity.detail} · ${activity.title}` : activity.title}</p><p className="mt-1 text-xs text-cova-textMuted">{formatRelativeTime(activity.timestamp)}</p></div><span className={`list-status shrink-0 rounded-full px-3 py-1 text-[11px] font-medium ${category.className}`}>{category.label}</span></div>; })}</div> : <div className="mt-5"><PanelEmpty icon={ShieldCheck} title="No activity yet" detail="Vault changes will appear here as you use the app."/></div>}</section>
    </div>

    <Dialog open={quickAddOpen} title="Quick add" description={`Choose what you want to add to your vault, ${user.displayName.split(" ")[0] || "there"}.`} onClose={() => setQuickAddOpen(false)}><div className="grid gap-2 sm:grid-cols-2">{quickItems.map((item) => { const Icon = item.icon; return <button key={item.title} onClick={() => { setQuickAddOpen(false); navigate(item.href); }} className="flex items-center gap-3 rounded-xl border border-cova-border bg-cova-bg/45 p-3 text-left transition-colors hover:border-cova-primary/40 hover:bg-cova-primary/5"><span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-cova-primary/20 bg-cova-primary/10 text-cova-primary"><Icon size={16}/></span><span className="min-w-0 flex-1"><span className="block text-xs font-semibold text-cova-text">{item.title}</span><span className="mt-1 block text-[10px] text-cova-textMuted">{item.description}</span></span><ArrowRight size={13} className="text-cova-textMuted"/></button>; })}</div></Dialog>
  </div>;
}
