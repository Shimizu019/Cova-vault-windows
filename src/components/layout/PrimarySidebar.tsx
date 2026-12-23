import { NavLink } from "react-router-dom";
import {
  LayoutDashboard, Key, Wallet, PiggyBank, FileText, CheckSquare,
  Folder, Star, Calendar, Clock, KeyRound, Activity, Settings, Lock, Info, TrendingDown,
} from "lucide-react";
import type { ComponentType } from "react";
import { cn } from "@/lib/utils";

interface NavItem {
  id: string;
  label: string;
  icon: ComponentType<{ className?: string }>;
  href: string;
  action?: "lock";
}

const moduleItems: NavItem[] = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard, href: "/dashboard" },
  { id: "credentials", label: "Credentials", icon: Key, href: "/credentials" },
  { id: "wallet", label: "Wallet", icon: Wallet, href: "/wallet" },
  { id: "wallet-tracker", label: "Wallet Tracker", icon: TrendingDown, href: "/wallet-tracker" },
  { id: "savings", label: "Savings", icon: PiggyBank, href: "/savings" },
];

const workspaceItems: NavItem[] = [
  { id: "notes", label: "Notes", icon: FileText, href: "/notes" },
  { id: "tasks", label: "Tasks", icon: CheckSquare, href: "/tasks" },
  { id: "folder", label: "Folder", icon: Folder, href: "/folders" },
  { id: "favorites", label: "Favorites", icon: Star, href: "/favorites" },
  { id: "calendar", label: "Calendar", icon: Calendar, href: "/calendar" },
  { id: "schedule", label: "Schedule", icon: Clock, href: "/schedule" },
  { id: "generator", label: "Password Generator", icon: KeyRound, href: "/generator" },
];

const securityItems: NavItem[] = [
  { id: "activity", label: "Activity Log", icon: Activity, href: "/activity" },
  { id: "settings", label: "Settings", icon: Settings, href: "/settings" },
  { id: "lock", label: "Lock", icon: Lock, href: "#lock", action: "lock" },
  { id: "about", label: "About", icon: Info, href: "/about" },
];

function NavGroup({ title, items, collapsed, onLock }: { title: string; items: NavItem[]; collapsed: boolean; onLock: () => void }) {
  return (
    <div>
      {!collapsed && (
        <h3 className="px-3 mb-1.5 text-xs font-semibold text-cova-textMuted uppercase tracking-wider">{title}</h3>
      )}
      <nav className="space-y-0.5" aria-label={`${title} navigation`}>
        {items.map((item) => {
          const Icon = item.icon;
          if (item.action === "lock") {
            return (
              <button
                key={item.id}
                type="button"
                onClick={onLock}
                aria-label={item.label}
                className={cn("sidebar-item w-full text-left", collapsed && "justify-center px-2")}
                title={collapsed ? item.label : undefined}
              >
                <Icon className="w-4 h-4 flex-shrink-0" />
                {!collapsed && <span className="truncate">{item.label}</span>}
              </button>
            );
          }
          return (
            <NavLink
              key={item.id}
              to={item.href}
              aria-label={item.label}
              className={({ isActive }) => cn("sidebar-item", isActive && "sidebar-item-active", collapsed && "justify-center px-2")}
              title={collapsed ? item.label : undefined}
            >
              <Icon className="w-4 h-4 flex-shrink-0" />
              {!collapsed && <span className="truncate">{item.label}</span>}
            </NavLink>
          );
        })}
      </nav>
    </div>
  );
}

export function PrimarySidebar({ collapsed, onLock }: { collapsed: boolean; onLock: () => void }) {
  return (
    <aside className={cn("vault-nav shrink-0 bg-cova-sidebar border-r border-cova-sidebarBorder h-full overflow-y-auto scrollbar-thin transition-[width] duration-slow", collapsed ? "w-[68px]" : "w-[clamp(220px,18.5vw,250px)]")} aria-label="Primary navigation">
      <div className="flex h-[clamp(56px,8.5vh,80px)] items-center justify-center border-b border-cova-sidebarBorder">
        <img src={collapsed ? "/brand/lockLogo.png" : "/brand/CovaLogo.png"} alt="Cova" className={collapsed ? "h-9 w-9" : "h-10 w-auto"} />
      </div>
      <div className={cn("py-3", collapsed ? "space-y-3 px-2" : "space-y-3.5 px-2.5")}>
        <NavGroup title="Module" items={moduleItems} collapsed={collapsed} onLock={onLock} />
        <NavGroup title="Workspace" items={workspaceItems} collapsed={collapsed} onLock={onLock} />
        <NavGroup title="Security" items={securityItems} collapsed={collapsed} onLock={onLock} />
      </div>
    </aside>
  );
}
