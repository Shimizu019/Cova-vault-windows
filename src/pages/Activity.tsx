import { useMemo, useState } from "react";
import {
  Activity as ActivityIcon,
  CalendarDays,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Download,
  FileText,
  KeyRound,
  LockKeyhole,
  PiggyBank,
  Search,
  ShieldCheck,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { useVault } from "@/context/VaultSessionContext";
import { useActivityStore, type ActivityItem } from "@/store";

type ActivityCategory = ActivityItem["type"];
type CategoryMeta = { label: string; Icon: LucideIcon; color: string; tint: string };

const categoryMeta: Record<ActivityCategory, CategoryMeta> = {
  credentials: { label: "Credentials", Icon: KeyRound, color: "text-cova-accent", tint: "bg-cova-primary/10" },
  notes: { label: "Notes", Icon: FileText, color: "text-cova-notes", tint: "bg-cova-notes/10" },
  tasks: { label: "Tasks", Icon: CheckSquare, color: "text-cova-tasks", tint: "bg-cova-tasks/10" },
  wallet: { label: "Wallet", Icon: Wallet, color: "text-cova-success", tint: "bg-cova-success/10" },
  savings: { label: "Savings", Icon: PiggyBank, color: "text-cova-warning", tint: "bg-cova-warning/10" },
  calendar: { label: "Calendar", Icon: CalendarDays, color: "text-cova-primaryHover", tint: "bg-cova-primary/10" },
};

const categories = Object.keys(categoryMeta) as ActivityCategory[];
const pageSize = 8;

function formatTimestamp(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

function exportLog(activities: ActivityItem[]) {
  const quote = (value: string) => `"${value.replaceAll('"', '""')}"`;
  const rows = [
    ["Timestamp", "Event", "Details", "Category"],
    ...activities.map((activity) => [activity.timestamp, activity.title, activity.detail, categoryMeta[activity.type].label]),
  ];
  const csv = `\uFEFF${rows.map((row) => row.map(quote).join(",")).join("\r\n")}`;
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `cova-activity-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 0);
}

function SummaryCard({ Icon, label, value, note, accent }: { Icon: LucideIcon; label: string; value: string; note: string; accent: string }) {
  return (
    <article className="min-w-0 rounded-2xl border border-cova-border bg-gradient-to-br from-cova-surface to-cova-surface/75 p-4 shadow-sm sm:p-5">
      <div className="flex items-center gap-2.5 text-cova-textMuted"><Icon size={18} className={accent} /><p className="text-sm font-medium">{label}</p></div>
      <p className="mt-3 truncate text-2xl font-semibold tracking-tight text-cova-text">{value}</p>
      <p className="mt-1.5 text-xs leading-relaxed text-cova-textMuted">{note}</p>
    </article>
  );
}

export function Activity() {
  const activities = useActivityStore((state) => state.activities);
  const { isUnlocked } = useVault();
  const [selected, setSelected] = useState<ActivityCategory | "all">("all");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase();
    return activities
      .filter((activity) => selected === "all" || activity.type === selected)
      .filter((activity) => !normalizedQuery || [activity.title, activity.detail, categoryMeta[activity.type].label].some((value) => value.toLocaleLowerCase().includes(normalizedQuery)))
      .slice()
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  }, [activities, query, selected]);

  const events24h = activities.filter((activity) => {
    const time = new Date(activity.timestamp).getTime();
    return Number.isFinite(time) && Date.now() - time >= 0 && Date.now() - time < 24 * 60 * 60 * 1000;
  }).length;
  const usedCategories = new Set(activities.map((activity) => activity.type)).size;
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, pageCount);
  const visibleActivities = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);
  const firstItem = filtered.length ? (safePage - 1) * pageSize + 1 : 0;
  const lastItem = Math.min(safePage * pageSize, filtered.length);

  const chooseCategory = (category: ActivityCategory | "all") => {
    setSelected(category);
    setPage(1);
  };
  const updateQuery = (value: string) => {
    setQuery(value);
    setPage(1);
  };

  return (
    <div className="mx-auto w-full max-w-[1900px] space-y-4 p-4 sm:p-5 lg:p-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-3">
          <h1 className="text-2xl font-semibold tracking-tight text-cova-text">Activity Log</h1>
          <span className="rounded-full border border-cova-borderStrong bg-cova-surface px-3 py-1 text-sm font-medium text-cova-textSecondary">{activities.length}</span>
        </div>
        <div className="flex flex-wrap items-center gap-1.5 sm:justify-end">
          <button onClick={() => chooseCategory("all")} aria-pressed={selected === "all"} className={`min-h-8 rounded-full border px-2.5 text-xs xl:px-3.5 xl:text-sm font-medium transition-colors ${selected === "all" ? "border-cova-primary bg-cova-primary text-white shadow-sm shadow-cova-primary/20" : "border-cova-borderStrong bg-cova-surface text-cova-textSecondary hover:border-cova-primary/40 hover:text-cova-text"}`}>All</button>
          {categories.map((category) => {
            const meta = categoryMeta[category];
            return <button key={category} onClick={() => chooseCategory(category)} aria-pressed={selected === category} className={`min-h-8 rounded-full border px-2.5 text-xs xl:px-3.5 xl:text-sm font-medium transition-colors ${selected === category ? "border-cova-primary bg-cova-primary text-white shadow-sm shadow-cova-primary/20" : "border-cova-borderStrong bg-cova-surface text-cova-textSecondary hover:border-cova-primary/40 hover:text-cova-text"}`}>{meta.label}</button>;
          })}
          <button className="btn-primary px-3 text-xs xl:text-sm" onClick={() => exportLog(activities)} disabled={!activities.length}><Download size={16} /> Export log</button>
        </div>
      </header>

      <section className="grid gap-3 sm:grid-cols-3 xl:gap-4" aria-label="Activity summary">
        <SummaryCard Icon={ActivityIcon} label="Events (24h)" value={String(events24h)} note="Vault changes recorded in the past day" accent="text-cova-primaryHover" />
        <SummaryCard Icon={ShieldCheck} label="Tracked areas" value={`${usedCategories} / ${categories.length}`} note="Vault areas with recorded activity" accent="text-cova-success" />
        <SummaryCard Icon={LockKeyhole} label="Vault session" value={isUnlocked ? "Unlocked" : "Locked"} note="Activity stays in this local vault" accent={isUnlocked ? "text-cova-success" : "text-cova-textMuted"} />
      </section>

      <section className="overflow-hidden rounded-2xl border border-cova-border bg-gradient-to-br from-cova-surface to-cova-surface/75 shadow-sm">
        <div className="flex flex-col gap-4 border-b border-cova-border px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <div><h2 className="text-lg font-semibold tracking-tight text-cova-text">Vault activity</h2><p className="mt-1 text-sm text-cova-textMuted">Changes recorded in this vault</p></div>
          <label className="relative block w-full sm:max-w-xs">
            <Search size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-cova-textMuted" />
            <input className="input h-11 pl-10" value={query} onChange={(event) => updateQuery(event.target.value)} placeholder="Filter activity..." aria-label="Filter activity log" />
          </label>
        </div>

        {visibleActivities.length ? <>
          <div className="overflow-x-auto scrollbar-thin">
            <table className="w-full min-w-[760px] border-collapse text-left">
              <thead className="bg-cova-surfaceHover/70 text-xs uppercase tracking-[0.11em] text-cova-textMuted">
                <tr><th scope="col" className="px-5 py-3.5 font-medium">Timestamp</th><th scope="col" className="px-5 py-3.5 font-medium">Event</th><th scope="col" className="px-5 py-3.5 font-medium">Details</th><th scope="col" className="px-5 py-3.5 font-medium">Area</th></tr>
              </thead>
              <tbody className="divide-y divide-cova-border/80">
                {visibleActivities.map((activity) => {
                  const meta = categoryMeta[activity.type];
                  const Icon = meta.Icon;
                  return <tr key={activity.id} className="group transition-colors hover:bg-cova-surfaceHover/45">
                    <td className="whitespace-nowrap px-5 py-4 text-sm tabular-nums text-cova-textSecondary">{formatTimestamp(activity.timestamp)}</td>
                    <td className="px-5 py-4"><div className="flex items-center gap-2.5"><span className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg ${meta.tint} ${meta.color}`}><Icon size={15} /></span><span className="font-medium text-cova-text">{activity.title}</span></div></td>
                    <td className="max-w-[420px] px-5 py-4 text-sm text-cova-textSecondary"><span className="block truncate" title={activity.detail}>{activity.detail || "—"}</span></td>
                    <td className="px-5 py-4"><span className={`list-status inline-flex items-center rounded-full px-3 py-1 text-xs font-medium ${meta.tint} ${meta.color}`}>{meta.label}</span></td>
                  </tr>;
                })}
              </tbody>
            </table>
          </div>
          <footer className="flex flex-col gap-3 border-t border-cova-border px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5">
            <p className="text-sm text-cova-textMuted">Showing <span className="font-medium text-cova-textSecondary">{firstItem}–{lastItem}</span> of <span className="font-medium text-cova-textSecondary">{filtered.length}</span> events</p>
            <div className="flex items-center gap-2 self-end sm:self-auto">
              <button className="btn-secondary h-9 px-3 text-xs" onClick={() => setPage((current) => Math.max(1, current - 1))} disabled={safePage <= 1}><ChevronLeft size={14} /> Previous</button>
              <span className="min-w-14 text-center text-xs tabular-nums text-cova-textMuted">{safePage} / {pageCount}</span>
              <button className="btn-secondary h-9 px-3 text-xs" onClick={() => setPage((current) => Math.min(pageCount, current + 1))} disabled={safePage >= pageCount}>Next <ChevronRight size={14} /></button>
            </div>
          </footer>
        </> : <div className="flex min-h-64 flex-col items-center justify-center px-5 py-12 text-center">
          <span className="grid h-12 w-12 place-items-center rounded-2xl border border-cova-border bg-cova-bg/50 text-cova-textMuted"><Search size={20} /></span>
          <h3 className="mt-4 text-base font-semibold text-cova-text">{activities.length ? "No matching activity" : "No activity recorded yet"}</h3>
          <p className="mt-1 max-w-md text-sm leading-relaxed text-cova-textMuted">{activities.length ? "Try another search or choose a different area." : "Changes you make in the vault will appear here."}</p>
          {activities.length > 0 && (query || selected !== "all") && <button className="btn-secondary mt-4 h-9 text-xs" onClick={() => { setQuery(""); chooseCategory("all"); }}>Clear filters</button>}
        </div>}
      </section>
    </div>
  );
}
