import type { ComponentType, ReactNode } from "react";

type Icon = ComponentType<{ className?: string; size?: number }>;

export function PageHeading({ icon: Icon, title, description, count, action }: { icon: Icon; title: string; description: string; count?: number; action?: ReactNode }) {
  return <header className="flex flex-col gap-4 rounded-2xl border border-cova-border bg-gradient-to-r from-cova-surface/70 to-cova-bg/40 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5"><div className="flex min-w-0 items-center gap-3"><span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-cova-primary/20 bg-cova-primary/10 text-cova-primary"><Icon size={21}/></span><div className="min-w-0"><div className="flex items-center gap-2.5"><h1 className="truncate text-xl font-semibold tracking-tight text-cova-text sm:text-2xl">{title}</h1>{count !== undefined && <span className="rounded-full border border-cova-border bg-cova-bg/70 px-2.5 py-1 font-mono text-xs text-cova-textSecondary">{count}</span>}</div><p className="mt-1 text-xs leading-relaxed text-cova-textMuted sm:text-sm">{description}</p></div></div>{action && <div className="shrink-0">{action}</div>}</header>;
}

export function EmptyState({ icon: Icon, title, description, action }: { icon: Icon; title: string; description: string; action?: ReactNode }) {
  return <div className="empty-state flex min-h-48 flex-col items-center justify-center rounded-2xl border border-dashed border-cova-border bg-gradient-to-b from-cova-surface/55 to-cova-bg/40 px-6 py-8 text-center sm:min-h-52"><div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl border border-cova-primary/20 bg-cova-primary/10 text-cova-primary"><Icon size={23}/></div><h2 className="text-lg font-semibold text-cova-text">{title}</h2><p className="mt-2 max-w-md text-sm leading-relaxed text-cova-textMuted">{description}</p>{action && <div className="mt-4">{action}</div>}</div>;
}
