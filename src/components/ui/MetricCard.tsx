import type { ComponentType } from "react";
import { Link } from "react-router-dom";
import { cn } from "@/lib/utils";

interface MetricCardProps {
  label: string;
  value: string | number;
  icon: ComponentType<{ className?: string }>;
  color: "credentials" | "notes" | "tasks" | "wallet";
  to?: string;
}

const colorClasses: Record<MetricCardProps["color"], { bg: string; icon: string }> = {
  credentials: { bg: "bg-cova-danger/10", icon: "text-cova-credentials" },
  notes: { bg: "bg-cova-success/10", icon: "text-cova-notes" },
  tasks: { bg: "bg-cova-tasks/10", icon: "text-cova-tasks" },
  wallet: { bg: "bg-cova-primary/10", icon: "text-cova-primary" },
};

export function MetricCard({ label, value, icon: Icon, color, to }: MetricCardProps) {
  const colors = colorClasses[color];
  const className = cn(
    "group relative overflow-hidden rounded-xl border border-cova-border bg-gradient-to-br from-cova-surface to-cova-bg p-3 sm:p-5 flex items-center gap-2.5 sm:gap-4 transition-all duration-200",
    to && "hover:-translate-y-0.5 hover:border-cova-borderStrong hover:shadow-lg hover:shadow-black/10 cursor-pointer"
  );
  const content = (
    <>
      <div className={cn("w-9 h-9 sm:w-12 sm:h-12 rounded-xl flex items-center justify-center flex-shrink-0 ring-1 ring-inset ring-white/5", colors.bg)}>
        <Icon className={cn("w-5 h-5", colors.icon)} aria-hidden="true" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-[11px] sm:text-xs text-cova-textMuted font-medium uppercase tracking-wider truncate">{label}</p>
        <p className="text-lg sm:text-xl font-semibold tracking-tight text-cova-text mt-1 truncate">{value}</p>
      </div>
    </>
  );
  if (to) return <Link to={to} className={className}>{content}</Link>;
  return <div className={className}>{content}</div>;
}
