import { useAppearance } from "@/lib/useAppearance";
import { Avatar } from "@/components/Appearance";
import { useEffect, useRef, useState } from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import { Menu, Search, ChevronDown, Lock, X, User, Settings as SettingsIcon, LogOut } from "lucide-react";
import { cn } from "@/lib/utils";
import { useSettingsStore, useUIStore } from "@/store";
import { PrimarySidebar } from "./PrimarySidebar";
import { useVault } from "@/context/VaultSessionContext";
import { useCredentialStore, useNoteStore, useTaskStore, useWalletStore, useSavingsStore } from "@/store";

export function AppShell() {
  const location = useLocation();
  const navigate = useNavigate();
  const { sidebarCollapsed, toggleSidebar, searchQuery, setSearchQuery, toasts, removeToast } = useUIStore();
  const { user } = useSettingsStore();
  useAppearance(user.appearance);
  const credentials = useCredentialStore((s) => s.credentials);
  const notes = useNoteStore((s) => s.notes);
  const tasks = useTaskStore((s) => s.tasks);
  const transactions = useWalletStore((s) => s.transactions);
  const goals = useSavingsStore((s) => s.goals);
  const { lock, error, clearError, loading } = useVault();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [compact, setCompact] = useState(() => window.matchMedia("(max-width: 1099px)").matches);
  const userMenuRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const mql = window.matchMedia("(max-width: 1099px)");
    const onChange = (e: MediaQueryListEvent) => {
      setCompact(e.matches);
      setMobileNavOpen(false);
    };
    mql.addEventListener("change", onChange);
    return () => mql.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    setMobileNavOpen(false);
    setUserMenuOpen(false);
    contentRef.current?.scrollTo(0, 0);
  }, [location.pathname]);

  useEffect(() => {
    if (!userMenuOpen && !mobileNavOpen) return;
    const dismiss = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setUserMenuOpen(false);
        setMobileNavOpen(false);
      }
    };
    document.addEventListener("keydown", dismiss);
    return () => document.removeEventListener("keydown", dismiss);
  }, [userMenuOpen, mobileNavOpen]);

  useEffect(() => {
    if (!userMenuOpen) return;
    const onDown = (e: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) setUserMenuOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [userMenuOpen]);

  // Dashboard shortcuts only apply once, even when returning through browser history.
  useEffect(() => {
    if (location.state?.quickAdd || location.state?.selectedId) {
      navigate(location.pathname, { replace: true, state: null });
    }
  }, [location.pathname, location.state, navigate]);

  const handleLock = async () => {
    if (loading) return;
    setUserMenuOpen(false);
    setMobileNavOpen(false);
    await lock();
  };

  return (
    <div className="flex h-screen w-full bg-cova-bg text-cova-text overflow-hidden" inert={loading} aria-busy={loading}>
      <div className="hidden shrink-0 md:block" inert={mobileNavOpen}>
        <PrimarySidebar collapsed={compact || sidebarCollapsed} onLock={handleLock} />
      </div>

      {mobileNavOpen && <div className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm animate-fade-in" onClick={() => setMobileNavOpen(false)} aria-hidden="true" />}
      {mobileNavOpen && <div className="fixed inset-y-0 left-0 z-50" role="dialog" aria-modal="true" aria-label="Navigation">
        <div className="relative h-full" onClick={(event) => { if ((event.target as Element).closest("a")) setMobileNavOpen(false); }}>
          <PrimarySidebar collapsed={false} onLock={handleLock} />
          <button autoFocus type="button" onClick={() => setMobileNavOpen(false)} className="absolute top-3 right-2 p-2 rounded-lg text-cova-textSecondary hover:bg-cova-surfaceHover hover:text-cova-text transition-colors" aria-label="Close navigation"><X className="w-5 h-5" /></button>
        </div>
      </div>}

      <main className="flex-1 flex flex-col min-w-0 overflow-hidden" inert={mobileNavOpen}>
        <header className="h-[clamp(56px,8.5vh,80px)] shrink-0 bg-cova-bg border-b border-cova-border px-3 sm:px-4 flex items-center gap-2 sm:gap-3">
          <button type="button" onClick={() => (compact ? setMobileNavOpen(true) : toggleSidebar())} className="p-2.5 rounded-lg text-cova-textSecondary hover:bg-cova-surfaceHover hover:text-cova-text transition-colors" aria-label={compact ? "Open navigation" : sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"} aria-expanded={compact ? mobileNavOpen : !sidebarCollapsed}>
            <Menu className="w-5 h-5" />
          </button>

          <div className="relative min-w-0 flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-cova-textMuted pointer-events-none" />
            <input type="search" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} onKeyDown={(e) => { if (e.key !== "Enter" || !searchQuery.trim()) return; const q = searchQuery.toLowerCase(); const routes = [[credentials.some((x) => `${x.name} ${x.username} ${x.website}`.toLowerCase().includes(q)), "/credentials"], [notes.some((x) => `${x.title} ${x.content}`.toLowerCase().includes(q)), "/notes"], [tasks.some((x) => x.title.toLowerCase().includes(q)), "/tasks"], [transactions.some((x) => x.description.toLowerCase().includes(q)), "/wallet"], [goals.some((x) => x.name.toLowerCase().includes(q)), "/savings"]] as const; const match = routes.find(([found]) => found); if (match) navigate(match[1]); }} placeholder="Search vault, press Enter..." className="input pl-9 pr-3 w-full" aria-label="Global search" />
          </div>

          <div className="relative ml-auto" ref={userMenuRef}>
            <button type="button" onClick={() => setUserMenuOpen((o) => !o)} data-profile={location.pathname === "/profile"} className="data-[profile=true]:ring-2 data-[profile=true]:ring-cova-primary data-[profile=true]:bg-cova-surfaceHover flex items-center gap-2 sm:gap-2.5 px-1.5 sm:px-2 py-1.5 rounded-lg hover:bg-cova-surfaceHover transition-colors cursor-pointer" aria-haspopup="menu" aria-expanded={userMenuOpen} aria-label="Open user menu">
              <Avatar index={user.appearance?.avatar} className="h-9 w-9 shrink-0 rounded-full" />
              <div className="hidden md:flex flex-col text-left max-w-[20vw]">
                <span className="truncate text-sm font-medium text-cova-text leading-tight">{user.displayName}</span>
                <span className="truncate text-xs text-cova-textMuted leading-tight">{user.email}</span>
              </div>
              <ChevronDown className={cn("w-4 h-4 text-cova-textMuted hidden md:block transition-transform duration-fast", userMenuOpen && "rotate-180")} />
            </button>

            {userMenuOpen && (
              <div role="menu" className="absolute right-0 top-full mt-2 min-w-[200px] bg-cova-modal rounded-xl border border-cova-border py-1 z-50 shadow-lg animate-scale-in">
                <div className="px-3 py-2 border-b border-cova-border md:hidden">
                  <p className="text-sm font-medium text-cova-text truncate">{user.displayName}</p>
                  <p className="text-xs text-cova-textMuted truncate">{user.email}</p>
                </div>
                <button type="button" role="menuitem" className="flex items-center gap-2.5 px-3 py-2.5 text-sm text-cova-textSecondary hover:bg-cova-surfaceHover hover:text-cova-text transition-colors duration-fast w-full text-left" onClick={() => { setUserMenuOpen(false); navigate("/profile"); }}>
                  <User className="w-4 h-4" /><span>Profile</span>
                </button>
                <button type="button" role="menuitem" className="flex items-center gap-2.5 px-3 py-2.5 text-sm text-cova-textSecondary hover:bg-cova-surfaceHover hover:text-cova-text transition-colors duration-fast w-full text-left" onClick={() => { setUserMenuOpen(false); navigate("/settings"); }}>
                  <SettingsIcon className="w-4 h-4" /><span>Settings</span>
                </button>
                <div className="my-1 border-t border-cova-border" />
                <button type="button" role="menuitem" className="flex items-center gap-2.5 px-3 py-2.5 text-sm text-cova-textSecondary hover:bg-cova-surfaceHover hover:text-cova-text transition-colors duration-fast w-full text-left" onClick={handleLock}>
                  <Lock className="w-4 h-4" /><span>Lock Vault</span>
                </button>
                <button type="button" role="menuitem" className="flex items-center gap-2.5 px-3 py-2.5 text-sm text-cova-danger hover:bg-cova-dangerLight transition-colors duration-fast w-full text-left" onClick={handleLock}>
                  <LogOut className="w-4 h-4" /><span>Logout</span>
                </button>
              </div>
            )}
          </div>
        </header>

        {error && <div role="alert" className="flex items-center justify-between gap-3 border-b border-cova-danger/40 bg-cova-dangerLight px-5 py-3 text-sm">
          <p className="break-words">{error}</p>
          <button className="btn-ghost p-1" onClick={clearError} aria-label="Dismiss error"><X size={16}/></button>
        </div>}
        <div ref={contentRef} className="flex-1 overflow-auto bg-cova-bg scrollbar-thin">
          <Outlet />
        </div>
      </main>

      <div className="fixed bottom-5 right-5 left-5 sm:left-auto z-50 flex flex-col gap-2 pointer-events-none">
        {toasts.map((toast) => (
          <div key={toast.id} role="status" className={cn("pointer-events-auto px-4 py-3 rounded-xl shadow-lg border animate-slide-in flex items-center gap-3 sm:min-w-[280px]", toast.type === "success" && "bg-cova-successLight border-cova-success text-cova-success", toast.type === "error" && "bg-cova-dangerLight border-cova-danger text-cova-danger", toast.type === "info" && "bg-cova-primaryLight border-cova-primary text-cova-primary")}> 
            <span className="text-sm font-medium flex-1">{toast.message}</span>
            <button type="button" onClick={() => removeToast(toast.id)} className="text-current opacity-60 hover:opacity-100" aria-label="Dismiss notification">×</button>
          </div>
        ))}
      </div>
    </div>
  );
}
