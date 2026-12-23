import { cn, formatRelativeTime } from "@/lib/utils";

type ActivityType = "credentials" | "notes" | "tasks" | "wallet" | "savings" | "calendar";

interface ActivityFeedProps {
  title: string;
  activities: Array<{ id: string; type: ActivityType; title: string; detail: string; timestamp: string }>;
}

const statusColors: Record<ActivityType, string> = {
  credentials: "bg-cova-credentials",
  notes: "bg-cova-notes",
  tasks: "bg-cova-tasks",
  wallet: "bg-cova-notes",
  savings: "bg-cova-primary",
  calendar: "bg-cova-primary",
};

export function ActivityFeed({ title, activities }: ActivityFeedProps) {
  const displayActivities = activities.slice(0, 5);
  return (
    <div className="card overflow-hidden">
      <div className="px-5 py-4 border-b border-cova-border flex items-center justify-between">
        <h3 className="text-sm font-semibold text-cova-text">{title}</h3>
        <span className="text-xs text-cova-textMuted">{activities.length} items</span>
      </div>
      {displayActivities.length === 0 ? (
        <div className="px-5 py-8 text-center">
          <p className="text-sm text-cova-textMuted">No activity yet</p>
        </div>
      ) : (
        <div className="divide-y divide-cova-border">
          {displayActivities.map((activity) => (
            <div key={activity.id} className="px-5 py-3 flex items-start gap-3 hover:bg-cova-surfaceHover transition-colors">
              <div className={cn("w-2 h-2 rounded-full mt-2 flex-shrink-0", statusColors[activity.type])} aria-hidden="true" />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-cova-text truncate">{activity.detail}</p>
                <p className="text-xs text-cova-textMuted mt-0.5">{activity.title}</p>
              </div>
              <span className="text-xs text-cova-textMuted whitespace-nowrap flex-shrink-0">{formatRelativeTime(activity.timestamp)}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
