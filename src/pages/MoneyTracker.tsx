import { smoothPath } from "@/lib/chartPath";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowDownLeft, ArrowUpRight, ChartNoAxesColumnIncreasing, Scale, Plus, ReceiptText, TrendingDown, TrendingUp } from "lucide-react";
import { Link } from "react-router-dom";
import { useWalletStore, type WalletTransaction } from "@/store";
import { formatPHP } from "@/lib/utils";
import { localDay, walletPeriod, type Range } from "./walletPeriods";

type ChartBucket = ReturnType<typeof walletPeriod>["buckets"][number];

function useToday() {
  const [today, setToday] = useState(() => localDay(new Date()));
  useEffect(() => {
    const refresh = () => {
      const date = localDay(new Date());
      if (date.getTime() !== today.getTime()) setToday(date);
    };
    const timer = window.setTimeout(refresh, localDay(today, 1).getTime() - Date.now());
    window.addEventListener("focus", refresh);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("focus", refresh);
    };
  }, [today]);
  return today;
}

function compactAmount(value: number) {
  if (value >= 1_000_000) return `₱${(value / 1_000_000).toFixed(value >= 10_000_000 ? 0 : 1)}m`;
  if (value >= 1_000) return `₱${(value / 1_000).toFixed(value >= 10_000 ? 0 : 1)}k`;
  return `₱${value > 0 && value < 10 ? value.toFixed(2) : Math.round(value)}`;
}

function total(transactions: WalletTransaction[], type: WalletTransaction["type"]) {
  return transactions.reduce((sum, item) => sum + (item.type === type ? item.amount : 0), 0);
}

function compareLabel(current: number, previous: number) {
  if (previous === 0) return current === 0 ? "No transactions in either period" : "No prior period data";
  const change = ((current - previous) / previous) * 100;
  return `${change > 0 ? "+" : ""}${change.toFixed(1)}% vs previous period`;
}

function CashFlowChart({ buckets, range, hasTransactions }: { buckets: ChartBucket[]; range: Range; hasTransactions: boolean }) {
  const chart = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(600);
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setWidth(Math.max(280, Math.floor(entry.contentRect.width))));
    observer.observe(chart.current!);
    return () => observer.disconnect();
  }, []);
  const height = Math.max(190, Math.min(340, Math.round(width * 0.48)));
  const left = 56;
  const right = 16;
  const top = 18;
  const bottom = 42;
  const plotWidth = width - left - right;
  const plotHeight = height - top - bottom;
  const maxValue = Math.max(1, ...buckets.flatMap((bucket) => [bucket.income, bucket.expense]));
  const magnitude = 10 ** Math.floor(Math.log10(maxValue));
  const yMax = Math.ceil(maxValue * 1.08 / magnitude * 2) * magnitude / 2;
  const points = buckets.map((bucket, index) => ({
    x: left + (buckets.length <= 1 ? plotWidth / 2 : (index / (buckets.length - 1)) * plotWidth),
    income: top + plotHeight - (bucket.income / yMax) * plotHeight,
    expense: top + plotHeight - (bucket.expense / yMax) * plotHeight,
    bucket,
  }));
  const pathFor = (key: "income" | "expense") =>
    smoothPath(points.map(point => ({ x: point.x, y: point[key] })));
  const areaFor = (key: "income" | "expense") => `${pathFor(key)} L${points.at(-1)?.x ?? left},${top + plotHeight} L${points[0]?.x ?? left},${top + plotHeight} Z`;
  const labelIndexes = new Set([0, Math.floor((buckets.length - 1) / 3), Math.floor(((buckets.length - 1) * 2) / 3), buckets.length - 1]);
  const dateLabel = (date: Date) => date.toLocaleDateString(undefined, { month: "short", day: "numeric" });

  const [selected, setSelected] = useState<number | null>(null);
  const active = points[selected ?? points.length - 1];
  const periodLabel = (bucket: ChartBucket) => range === "7D"
    ? dateLabel(bucket.start)
    : dateLabel(bucket.start) + " – " + dateLabel(localDay(bucket.end, -1));

  return <div ref={chart} className="relative w-full">
    {hasTransactions && active && (
      <div className="mb-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs tabular-nums text-cova-textSecondary">
        <span className="mr-auto">{periodLabel(active.bucket)}</span>
        <span>Income <strong className="text-cova-text">{formatPHP(active.bucket.income)}</strong></span>
        <span>Expenses <strong className="text-cova-text">{formatPHP(active.bucket.expense)}</strong></span>
      </div>
    )}
    {hasTransactions ? <svg className="block w-full overflow-visible" viewBox={`0 0 ${width} ${height}`} role="slider" tabIndex={0} aria-label="Income and expenses by period"
      aria-valuemin={1} aria-valuemax={points.length} aria-valuenow={(selected ?? points.length - 1) + 1}
      aria-valuetext={active && `${periodLabel(active.bucket)}, income ${formatPHP(active.bucket.income)}, expenses ${formatPHP(active.bucket.expense)}`}
      onPointerLeave={() => setSelected(null)} onBlur={() => setSelected(null)}
      onKeyDown={event => {
        const current = selected ?? points.length - 1;
        if (event.key === "ArrowLeft" || event.key === "ArrowDown") setSelected(Math.max(0, current - 1));
        else if (event.key === "ArrowRight" || event.key === "ArrowUp") setSelected(Math.min(points.length - 1, current + 1));
        else if (event.key === "Home") setSelected(0);
        else if (event.key === "End") setSelected(points.length - 1);
        else return;
        event.preventDefault();
      }}>
      <defs><linearGradient id="income-area" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#10b981" stopOpacity=".22"/><stop offset="100%" stopColor="#10b981" stopOpacity="0"/></linearGradient><linearGradient id="expense-area" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#8b5cf6" stopOpacity=".2"/><stop offset="100%" stopColor="#8b5cf6" stopOpacity="0"/></linearGradient></defs>
      {[0, 0.25, 0.5, 0.75, 1].map((fraction) => { const y = top + plotHeight * fraction; return <g key={fraction}><line x1={left} x2={width - right} y1={y} y2={y} stroke="rgba(148,163,184,.14)" strokeDasharray="4 5"/><text x={left - 9} y={y + 4} textAnchor="end" className="fill-cova-textMuted" fontSize="12">{compactAmount(yMax * (1 - fraction))}</text></g>; })}
      <g className="trend-series">
        <path d={areaFor("income")} fill="url(#income-area)"/><path d={areaFor("expense")} fill="url(#expense-area)"/>
        <path d={pathFor("income")} fill="none" stroke="#10b981" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/><path d={pathFor("expense")} fill="none" stroke="#8b5cf6" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/>
        {points.map(point => (
          <g key={point.bucket.start.getTime()}>
            <circle cx={point.x} cy={point.income} r="4" fill="#10b981" stroke="#12141d" strokeWidth="1.5"/>
            <circle cx={point.x} cy={point.expense} r="4" fill={point.income === point.expense ? "#12141d" : "#8b5cf6"}
              stroke={point.income === point.expense ? "#929bb1" : "#12141d"} strokeWidth="1.5"/>
          </g>
        ))}
      </g>
      {active && <line x1={active.x} x2={active.x} y1={top} y2={top + plotHeight}
        stroke="currentColor" strokeOpacity=".25" strokeDasharray="3 4"/>}
      {points.map((point, index) => {
        const last = index === points.length - 1;
        const firstDate = dateLabel(point.bucket.start);
        const lastDate = dateLabel(localDay(point.bucket.end, -1));
        const spacing = plotWidth / (points.length - 1);
        return <g key={point.bucket.start.getTime()} onPointerEnter={() => setSelected(index)} onPointerDown={() => setSelected(index)}>
          {labelIndexes.has(index) && <text x={point.x} y={height - 12} textAnchor={index === 0 ? "start" : last ? "end" : "middle"} className="fill-cova-textMuted" fontSize="12">{last ? lastDate : firstDate}</text>}
          <rect x={index === 0 ? point.x - 5 : point.x - spacing / 2} y={top - 5} width={last || index === 0 ? spacing / 2 + 5 : spacing} height={plotHeight + 10} fill="transparent" />
        </g>;
      })}
    </svg> : <div className="flex min-h-[190px] flex-col items-center justify-center px-6 text-center" style={{ height }}><span className="grid h-11 w-11 place-items-center rounded-xl border border-cova-border bg-cova-bg text-cova-textMuted"><ChartNoAxesColumnIncreasing size={20}/></span><p className="mt-3 text-sm font-medium text-cova-text">No cash flow in this period</p><p className="mt-1 max-w-sm text-xs leading-relaxed text-cova-textSecondary">Add an income or expense in Wallet to see how your cash flow changes over time.</p></div>}
  </div>;
}

export function MoneyTracker() {
  const transactions = useWalletStore((state) => state.transactions);
  const [range, setRange] = useState<Range>("30D");
  const today = useToday();
  const { start, current: periodTransactions, previous: previousTransactions, buckets } = useMemo(
    () => walletPeriod(transactions, range, today),
    [transactions, range, today],
  );
  const inflow = total(periodTransactions, "income");
  const outflow = total(periodTransactions, "expense");
  const previousInflow = total(previousTransactions, "income");
  const previousOutflow = total(previousTransactions, "expense");
  const net = Math.round((inflow - outflow) * 100) / 100;
  const categoryTotals = useMemo(() => {
    const totals = new Map<string, number>();
    periodTransactions.filter((item) => item.type === "expense").forEach((item) => { const category = item.category?.trim() || "Uncategorized"; totals.set(category, (totals.get(category) ?? 0) + item.amount); });
    return [...totals.entries()].sort((a, b) => b[1] - a[1]);
  }, [periodTransactions]);
  const hasTransactions = periodTransactions.length > 0;
  const periodLabel = range === "1Y" ? "365-day" : `${range.slice(0, -1)}-day`;
  const dateCaption = `${start.toLocaleDateString(undefined, { month: "short", day: "numeric", year: start.getFullYear() !== today.getFullYear() ? "numeric" : undefined })} – ${today.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}`;

  return <section className="mx-auto max-w-7xl space-y-4 p-4 sm:p-5 lg:p-6">
    <header className="flex flex-wrap items-center gap-3"><h1 className="mr-1 text-2xl font-semibold tracking-tight text-cova-text">Wallet Tracker</h1><div className="flex items-center gap-1 rounded-xl border border-cova-border bg-cova-surface/70 p-1" aria-label="Choose tracking period">{(["7D", "30D", "90D", "1Y"] as const).map((item) => <button key={item} onClick={() => setRange(item)} aria-pressed={range === item} className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${range === item ? "bg-cova-primary text-white shadow-sm" : "text-cova-textSecondary hover:bg-cova-surfaceHover hover:text-cova-text"}`}>{item}</button>)}</div><Link to="/wallet?new=1" className="btn-primary ml-auto"><Plus size={15}/> Log Entry</Link></header>

    <section className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,11rem),1fr))] gap-3">
      <article className="rounded-2xl border border-cova-border bg-cova-surface/60 p-4"><p className="flex items-center gap-2 text-xs font-medium text-cova-textSecondary"><span className="grid h-7 w-7 place-items-center rounded-lg bg-cova-success/10 text-cova-success"><ArrowUpRight size={15}/></span> {periodLabel} inflow</p><p className="mt-3 text-[clamp(1.125rem,2.2vw,1.625rem)] font-semibold tabular-nums tracking-tight [overflow-wrap:anywhere] text-cova-text">{formatPHP(inflow)}</p><p className="mt-2 text-xs text-cova-textSecondary">{compareLabel(inflow, previousInflow)}</p></article>
      <article className="rounded-2xl border border-cova-border bg-cova-surface/60 p-4"><p className="flex items-center gap-2 text-xs font-medium text-cova-textSecondary"><span className="grid h-7 w-7 place-items-center rounded-lg bg-cova-danger/10 text-cova-danger"><ArrowDownLeft size={15}/></span> {periodLabel} outflow</p><p className="mt-3 text-[clamp(1.125rem,2.2vw,1.625rem)] font-semibold tabular-nums tracking-tight [overflow-wrap:anywhere] text-cova-text">{formatPHP(outflow)}</p><p className="mt-2 text-xs text-cova-textSecondary">{compareLabel(outflow, previousOutflow)}</p></article>
      <article className={`rounded-2xl border p-4 ${net >= 0 ? "border-cova-primary/25 bg-gradient-to-br from-cova-primary/10 to-cova-surface" : "border-cova-warning/25 bg-gradient-to-br from-cova-warning/10 to-cova-surface"}`}><p className="flex items-center gap-2 text-xs font-medium text-cova-textSecondary"><span className={`grid h-7 w-7 place-items-center rounded-lg ${net >= 0 ? "bg-cova-primary/15 text-cova-primary" : "bg-cova-warning/15 text-cova-warning"}`}><Scale size={15}/></span> Net cash flow</p><p className={`mt-3 text-[clamp(1.125rem,2.2vw,1.625rem)] font-semibold tabular-nums tracking-tight [overflow-wrap:anywhere] ${net >= 0 ? "text-cova-success" : "text-cova-warning"}`}>{net > 0 ? "+" : net < 0 ? "−" : ""}{formatPHP(Math.abs(net))}</p><p className="mt-2 text-xs text-cova-textSecondary">{net > 0 ? "More income than expenses" : net < 0 ? "More expenses than income" : "Income and expenses are balanced"}</p></article>
    </section>

    <div className="grid gap-4 min-[940px]:grid-cols-[minmax(0,2fr)_minmax(220px,1fr)]">
      <section className="min-w-0 rounded-2xl border border-cova-border bg-cova-surface/75 p-4 xl:p-5"><div className="flex flex-wrap items-start justify-between gap-2"><div><h2 className="flex items-center gap-2 text-sm font-semibold text-cova-text"><ChartNoAxesColumnIncreasing size={16} className="text-cova-primary"/> Income vs. Expenses</h2><p className="mt-1 text-xs text-cova-textMuted">{dateCaption}</p></div><div className="flex items-center gap-3 pt-0.5 text-xs text-cova-textSecondary"><span className="flex items-center gap-1.5"><i className="h-2 w-2 rounded-full bg-emerald-500"/> Income</span><span className="flex items-center gap-1.5"><i className="h-2 w-2 rounded-full bg-violet-500"/> Expenses</span></div></div><div className="mt-4"><CashFlowChart key={range} buckets={buckets} range={range} hasTransactions={hasTransactions}/></div></section>
      <section className="min-w-0 rounded-2xl border border-cova-border bg-cova-surface/75 p-4 xl:p-5"><div className="flex items-start justify-between gap-3"><div><h2 className="text-sm font-semibold text-cova-text">Category breakdown</h2><p className="mt-1 text-xs text-cova-textMuted">Expenses in this period</p></div><ReceiptText size={17} className="text-cova-textMuted"/></div>{categoryTotals.length ? <div className="mt-4 max-h-[clamp(190px,20vw,340px)] space-y-4 overflow-y-auto scrollbar-thin pr-1">{categoryTotals.map(([category, amount]) => { const percent = outflow > 0 ? (amount / outflow) * 100 : 0; return <div key={category}><div className="flex items-baseline justify-between gap-3"><p className="truncate text-xs font-medium text-cova-text" title={category}>{category}</p><span className="shrink-0 text-xs font-semibold tabular-nums text-cova-text">{formatPHP(amount)}</span></div><div className="mt-1.5 flex items-center gap-2"><div className="h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-cova-bg"><div className="h-full rounded-full bg-cova-primary" style={{ width: `${percent}%` }}/></div><span className="w-11 text-right text-[11px] tabular-nums text-cova-textSecondary">{percent.toFixed(1)}%</span></div></div>; })}</div> : <div className="flex min-h-48 flex-col items-center justify-center px-4 text-center"><span className="grid h-10 w-10 place-items-center rounded-xl bg-cova-bg text-cova-textMuted"><TrendingDown size={18}/></span><p className="mt-3 text-sm font-medium text-cova-text">No expenses in this period</p><p className="mt-1 text-xs leading-relaxed text-cova-textMuted">Expense categories will appear here when you record them.</p></div>}</section>
    </div>

    <div className="flex justify-end"><Link to="/wallet" className="inline-flex items-center gap-1.5 text-xs font-medium text-cova-primary hover:text-cova-primaryHover"><TrendingUp size={13}/> Manage wallet transactions</Link></div>
  </section>;
}
