import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Copy, Eye, EyeOff, Folder, KeyRound, LockKeyhole, Pencil, Plus, Search, Star, Trash2, UserRound, X } from "lucide-react";
import { Dialog } from "@/components/ui/Dialog";
import { ServiceMark } from "@/components/credentials/ServiceMark";
import { useActivityStore, useCredentialStore, useFolderStore, useUIStore, type Credential } from "@/store";
import { formatRelativeTime } from "@/lib/utils";

type CredentialForm = { name: string; username: string; password: string; website: string; folderId: string };
type CredentialFilter = "all" | "favorites" | "unfiled" | `folder:${string}`;
const blankForm = (): CredentialForm => ({ name: "", username: "", password: "", website: "", folderId: "" });

export function Credentials() {
  const location = useLocation();
  const navigate = useNavigate();
  const { credentials, addCredential, updateCredential, removeCredential } = useCredentialStore();
  const folders = useFolderStore((state) => state.folders);
  const globalSearch = useUIStore((state) => state.searchQuery);
  const record = useActivityStore((state) => state.record);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<CredentialFilter>("all");
  const [selectedId, setSelectedId] = useState<string | null>(() => location.state?.selectedId ?? null);
  const [revealedId, setRevealedId] = useState<string | null>(null);
  const [copied, setCopied] = useState("");
  const [dialogOpen, setDialogOpen] = useState(() => location.state?.quickAdd === true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<CredentialForm>(blankForm);

  useEffect(() => {
    const state = location.state as { generatedPassword?: unknown } | null;
    if (typeof state?.generatedPassword !== "string" || !state.generatedPassword) return;
    setEditingId(null);
    setForm({ ...blankForm(), password: state.generatedPassword });
    setDialogOpen(true);
    navigate(location.pathname, { replace: true, state: null });
  }, [location.pathname, location.state, navigate]);

  const search = (query || globalSearch).trim().toLowerCase();
  const filtered = useMemo(() => credentials
    .filter((item) => {
      const matchesSearch = !search || `${item.name} ${item.username} ${item.website}`.toLowerCase().includes(search);
      const matchesFilter = filter === "all"
        || (filter === "favorites" && item.favorite)
        || (filter === "unfiled" && !item.folderId)
        || (filter.startsWith("folder:") && item.folderId === filter.slice("folder:".length));
      return matchesSearch && matchesFilter;
    })
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)), [credentials, search, filter]);
  const selected = filtered.find((item) => item.id === selectedId) ?? filtered[0] ?? null;
  const unfiledCount = credentials.filter((item) => !item.folderId).length;
  const favoriteCount = credentials.filter((item) => item.favorite).length;
  const selectedFolder = selected?.folderId ? folders.find((folder) => folder.id === selected.folderId) : undefined;

  const openCreate = () => { setEditingId(null); setForm(blankForm()); setDialogOpen(true); };
  const openEdit = (item: Credential) => { setEditingId(item.id); setForm({ name: item.name, username: item.username, password: item.password, website: item.website, folderId: item.folderId ?? "" }); setDialogOpen(true); };
  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!form.name.trim() || !form.password) return;
    const cleanName = form.name.trim();
    if (editingId) {
      updateCredential(editingId, { ...form, name: cleanName, folderId: form.folderId || undefined });
      setSelectedId(editingId);
      record("credentials", "Credential updated", cleanName);
    } else {
      const id = addCredential({ ...form, name: cleanName, folderId: form.folderId || undefined, favorite: false });
      setSelectedId(id);
      setFilter("all");
      setQuery("");
      record("credentials", "Credential added", cleanName);
    }
    setRevealedId(null);
    setDialogOpen(false);
    setForm(blankForm());
  };

  const copy = async (text: string, label: string) => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(`${label} copied`);
      window.setTimeout(() => setCopied(""), 1800);
    } catch {
      setCopied("Clipboard unavailable");
      window.setTimeout(() => setCopied(""), 1800);
    }
  };

  const toggleFavorite = (item: Credential) => {
    updateCredential(item.id, { favorite: !item.favorite });
    record("credentials", item.favorite ? "Favorite removed" : "Credential favorited", item.name);
  };

  const deleteCredential = (item: Credential) => {
    removeCredential(item.id);
    record("credentials", "Credential deleted", item.name);
    if (selectedId === item.id) setSelectedId(null);
    setRevealedId(null);
  };

  const select = (id: string) => { setSelectedId(id); setRevealedId(null); setCopied(""); };

  return <section className="mx-auto max-w-none space-y-4 p-4 sm:p-5 lg:p-6">
    <header className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-3"><h1 className="text-2xl font-semibold tracking-tight text-cova-text">Credentials</h1><span className="rounded-full border border-cova-border bg-cova-surface px-2.5 py-1 font-mono text-xs text-cova-textSecondary">{credentials.length}</span></div>
      <div className="flex min-w-0 flex-wrap items-center gap-2">
        <button onClick={() => setFilter("all")} className={`rounded-xl border px-3.5 py-2 text-xs font-medium transition-colors ${filter === "all" ? "border-cova-primary bg-cova-primary text-white" : "border-cova-border bg-cova-surface text-cova-textSecondary hover:border-cova-borderStrong hover:text-cova-text"}`}>All</button>
        <button onClick={() => setFilter("favorites")} className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-medium transition-colors ${filter === "favorites" ? "border-cova-primary bg-cova-primary text-white" : "border-cova-border bg-cova-surface text-cova-textSecondary hover:border-cova-borderStrong hover:text-cova-text"}`}><Star size={13}/> Favorites <span className="opacity-70">{favoriteCount}</span></button>
        {folders.map((folder) => <button key={folder.id} onClick={() => setFilter(`folder:${folder.id}`)} className={`max-w-40 truncate rounded-xl border px-3.5 py-2 text-xs font-medium transition-colors ${filter === `folder:${folder.id}` ? "border-cova-primary bg-cova-primary text-white" : "border-cova-border bg-cova-surface text-cova-textSecondary hover:border-cova-borderStrong hover:text-cova-text"}`} title={folder.name}>{folder.name}</button>)}
        {unfiledCount > 0 && <button onClick={() => setFilter("unfiled")} className={`rounded-xl border px-3.5 py-2 text-xs font-medium transition-colors ${filter === "unfiled" ? "border-cova-primary bg-cova-primary text-white" : "border-cova-border bg-cova-surface text-cova-textSecondary hover:border-cova-borderStrong hover:text-cova-text"}`}>Unfiled</button>}
        <button className="btn-primary ml-auto xl:ml-2" onClick={openCreate}><Plus size={16}/> Add credential</button>
      </div>
    </header>

    <div className="grid overflow-hidden rounded-2xl border border-cova-border bg-cova-surface/55 shadow-sm shadow-black/10 md:h-[calc(100dvh-clamp(56px,8.5vh,80px)-100px)] md:min-h-[370px] md:max-h-[900px] md:grid-cols-[minmax(0,1.6fr)_minmax(320px,1fr)]">
      <aside className="flex max-h-80 min-h-0 min-w-0 flex-col border-b border-cova-border md:max-h-none md:border-b-0 md:border-r">
        <div className="border-b border-cova-border p-3"><label className="relative block"><Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-cova-textMuted"/><input aria-label="Search credentials" className="input h-10 pl-9 pr-8" placeholder="Search credentials..." value={query} onChange={(event) => setQuery(event.target.value)}/>{query && <button onClick={() => setQuery("")} className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-cova-textMuted hover:text-cova-text" aria-label="Clear search"><X size={13}/></button>}</label></div>
        <div className="min-h-0 flex-1 overflow-y-auto scrollbar-thin">
          {filtered.length ? filtered.map((item) => {
            const active = selected?.id === item.id;
            const folder = item.folderId ? folders.find((entry) => entry.id === item.folderId) : undefined;
            return <button key={item.id} onClick={() => select(item.id)} aria-current={active ? "true" : undefined} className={`group flex w-full items-center gap-3 border-b border-cova-border/70 border-l-2 px-3.5 py-3.5 text-left transition-colors sm:px-4 ${active ? "border-l-cova-primary bg-cova-primary/10" : "border-l-transparent hover:bg-cova-surfaceHover/55"}`}>
              <ServiceMark name={item.name} website={item.website} className="h-10 w-10"/>
              <span className="min-w-0 flex-1"><span className="flex items-center gap-2"><span className="truncate text-sm font-semibold text-cova-text">{item.name}</span>{item.favorite && <Star size={12} className="shrink-0 text-cova-warning" fill="currentColor"/>}</span><span className="mt-1 block truncate text-xs text-cova-textMuted">{item.website || item.username || "No website or username"}</span><span className="mt-2 flex items-center gap-1.5 text-[11px] tracking-[0.14em] text-cova-textMuted">••••••••••••</span>{folder && <span className="mt-1 inline-flex max-w-full items-center gap-1 truncate text-[10px] text-cova-textMuted"><Folder size={10} className="shrink-0"/>{folder.name}</span>}</span>
              <span className="shrink-0 text-[10px] text-cova-textMuted">{formatRelativeTime(item.updatedAt)}</span>
            </button>;
          }) : <div className="flex min-h-56 flex-col items-center justify-center px-5 text-center"><KeyRound size={25} className="text-cova-textMuted"/><p className="mt-3 text-sm font-medium text-cova-text">{credentials.length ? "No matching credentials" : "No credentials yet"}</p><p className="mt-1 max-w-xs text-xs leading-relaxed text-cova-textMuted">{credentials.length ? "Try another search or folder filter." : "Add a credential to keep its sign-in details protected in your local vault."}</p>{!credentials.length && <button className="btn-primary mt-4" onClick={openCreate}><Plus size={14}/> Add credential</button>}</div>}
        </div>
        <div className="flex items-center justify-between border-t border-cova-border px-3.5 py-2.5 text-[11px] text-cova-textMuted"><span>{filtered.length} {filtered.length === 1 ? "credential" : "credentials"}</span><span className="inline-flex items-center gap-1"><LockKeyhole size={11} className="text-cova-success"/> Encrypted vault</span></div>
      </aside>

      <main className="flex min-h-[420px] min-w-0 flex-col md:min-h-0">
        {selected ? <>
          <header className="flex items-start justify-between gap-3 border-b border-cova-border px-4 py-4 sm:px-5"><div className="flex min-w-0 items-center gap-3"><ServiceMark name={selected.name} website={selected.website} className="h-11 w-11 bg-cova-bg"/><div className="min-w-0"><h2 className="truncate text-base font-semibold text-cova-text sm:text-lg">{selected.name}</h2><p className="mt-1 truncate text-xs text-cova-textMuted">{selected.website || "No website saved"}</p></div></div><button className={`btn-ghost h-9 w-9 shrink-0 p-0 ${selected.favorite ? "text-cova-warning" : ""}`} onClick={() => toggleFavorite(selected)} aria-label={selected.favorite ? "Remove from Favorites" : "Add to Favorites"} title={selected.favorite ? "Remove from Favorites" : "Add to Favorites"}><Star size={16} fill={selected.favorite ? "currentColor" : "none"}/></button></header>
          <article className="min-h-0 flex-1 overflow-y-auto scrollbar-thin px-4 py-4 sm:px-5 sm:py-5">
            <div className="flex flex-wrap items-center gap-2"><span className="rounded-full border border-cova-primary/20 bg-cova-primary/10 px-2.5 py-1 text-[11px] font-medium text-cova-primary">Credential</span>{selectedFolder ? <span className="inline-flex items-center gap-1.5 rounded-full border border-cova-border bg-cova-bg/50 px-2.5 py-1 text-[11px] text-cova-textSecondary"><Folder size={11}/>{selectedFolder.name}</span> : <span className="rounded-full border border-cova-border bg-cova-bg/50 px-2.5 py-1 text-[11px] text-cova-textMuted">Unfiled</span>}<span className="ml-auto text-[11px] text-cova-textMuted">Updated {formatRelativeTime(selected.updatedAt).toLowerCase()}</span></div>
            <div className="mt-5 space-y-4">
              <section><div className="mb-1.5 flex items-center justify-between"><label className="text-xs font-medium text-cova-textMuted">Username</label><button className="inline-flex items-center gap-1 text-[11px] text-cova-textMuted hover:text-cova-text disabled:opacity-40" disabled={!selected.username} onClick={() => void copy(selected.username, "Username")}><Copy size={12}/> Copy</button></div><div className="flex min-h-11 items-center gap-3 rounded-xl border border-cova-border bg-cova-bg/65 px-3.5"><UserRound size={15} className="shrink-0 text-cova-textMuted"/><span className="min-w-0 flex-1 break-all text-sm text-cova-text">{selected.username || <span className="text-cova-textMuted">No username saved</span>}</span></div></section>
              <section><div className="mb-1.5 flex items-center justify-between"><label className="text-xs font-medium text-cova-textMuted">Password</label><div className="flex items-center gap-2"><button className="inline-flex items-center gap-1 text-[11px] text-cova-textMuted hover:text-cova-text" onClick={() => setRevealedId((id) => id === selected.id ? null : selected.id)}>{revealedId === selected.id ? <EyeOff size={12}/> : <Eye size={12}/>} {revealedId === selected.id ? "Hide" : "Reveal"}</button><button className="inline-flex items-center gap-1 text-[11px] text-cova-textMuted hover:text-cova-text" onClick={() => void copy(selected.password, "Password")}><Copy size={12}/> Copy</button></div></div><div className="flex min-h-11 items-center gap-3 rounded-xl border border-cova-border bg-cova-bg/65 px-3.5"><LockKeyhole size={15} className="shrink-0 text-cova-textMuted"/><span className={`min-w-0 flex-1 break-all text-sm ${revealedId === selected.id ? "font-mono text-cova-text" : "tracking-[0.16em] text-cova-textSecondary"}`}>{revealedId === selected.id ? selected.password : "••••••••••••••••"}</span></div></section>
              <section><div className="mb-1.5 flex items-center justify-between"><label className="text-xs font-medium text-cova-textMuted">Website</label><button className="inline-flex items-center gap-1 text-[11px] text-cova-textMuted hover:text-cova-text disabled:opacity-40" disabled={!selected.website} onClick={() => void copy(selected.website, "Website")}><Copy size={12}/> Copy</button></div><div className="flex min-h-11 items-center gap-3 rounded-xl border border-cova-border bg-cova-bg/65 px-3.5"><span className="min-w-0 flex-1 break-all text-sm text-cova-text">{selected.website || <span className="text-cova-textMuted">No website saved</span>}</span></div></section>
            </div>
            <div className="mt-4 min-h-5 text-xs text-cova-success" aria-live="polite">{copied}</div>
            <div className="mt-5 rounded-xl border border-cova-border/70 bg-cova-bg/35 px-3.5 py-3"><p className="flex items-center gap-2 text-xs font-semibold text-cova-text"><LockKeyhole size={13} className="text-cova-success"/> Protected in your local vault</p><p className="mt-1.5 text-[11px] leading-relaxed text-cova-textMuted">This credential stays on this device and is encrypted with your vault.</p></div>
          </article>
          <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-cova-border px-4 py-3 sm:px-5"><span className="text-[11px] text-cova-textMuted">Added {formatRelativeTime(selected.createdAt).toLowerCase()}</span><div className="flex items-center gap-2"><button className="btn-secondary h-9 px-3 text-xs" onClick={() => openEdit(selected)}><Pencil size={13}/> Edit</button><button className="btn-secondary h-9 border-cova-danger/25 px-3 text-xs text-cova-danger hover:border-cova-danger/45 hover:text-cova-danger" onClick={() => deleteCredential(selected)}><Trash2 size={13}/> Delete</button></div></footer>
        </> : <div className="flex flex-1 flex-col items-center justify-center px-6 py-10 text-center"><div className="grid h-14 w-14 place-items-center rounded-2xl border border-cova-primary/20 bg-cova-primary/10 text-cova-primary"><KeyRound size={25}/></div><h2 className="mt-4 text-lg font-semibold text-cova-text">{credentials.length ? "Select a credential" : "Your credentials stay private"}</h2><p className="mt-2 max-w-sm text-sm leading-relaxed text-cova-textMuted">{credentials.length ? "Choose a credential from the list to view its saved sign-in details." : "Add your first sign-in to keep it protected in your encrypted local vault."}</p>{!credentials.length && <button className="btn-primary mt-4" onClick={openCreate}><Plus size={15}/> Add credential</button>}</div>}
      </main>
    </div>

    <Dialog open={dialogOpen} title={editingId ? "Edit credential" : "Add a credential"} description="This information is saved inside your encrypted local vault." onClose={() => setDialogOpen(false)}><form onSubmit={submit} className="grid gap-3 sm:grid-cols-2"><label className="space-y-1 text-xs text-cova-textMuted sm:col-span-2">Service name<input autoFocus required maxLength={120} className="input mt-1" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })}/></label><label className="space-y-1 text-xs text-cova-textMuted">Username<input className="input mt-1" autoComplete="off" value={form.username} onChange={(event) => setForm({ ...form, username: event.target.value })}/></label><label className="space-y-1 text-xs text-cova-textMuted">Website<input className="input mt-1" autoComplete="url" value={form.website} onChange={(event) => setForm({ ...form, website: event.target.value })}/></label><label className="space-y-1 text-xs text-cova-textMuted sm:col-span-2">Password<input required type="password" autoComplete="new-password" className="input mt-1 font-mono" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })}/></label><label className="space-y-1 text-xs text-cova-textMuted sm:col-span-2">Folder<select className="input mt-1" value={form.folderId} onChange={(event) => setForm({ ...form, folderId: event.target.value })}><option value="">Unfiled</option>{folders.map((folder) => <option key={folder.id} value={folder.id}>{folder.name}</option>)}</select></label><div className="mt-2 flex justify-end gap-2 sm:col-span-2"><button type="button" className="btn-secondary" onClick={() => { setDialogOpen(false); setForm(blankForm()); }}>Cancel</button><button className="btn-primary">{editingId ? "Save changes" : "Add credential"}</button></div></form></Dialog>
  </section>;
}
