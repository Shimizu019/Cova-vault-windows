import { useMemo, useState } from "react";
import { FileText, Folder, KeyRound, Pencil, Plus, Star, Trash2, ChevronLeft, ChevronRight, ListFilter } from "lucide-react";
import { Link } from "react-router-dom";
import { Dialog } from "@/components/ui/Dialog";
import { useCredentialStore, useFolderStore, useNoteStore, type VaultFolder } from "@/store";

type FolderItem = { id: string; title: string; type: "Credential" | "Note"; folderId?: string; updatedAt: string; to: string };
const pageSize = 7;
export function Folders() {
  const folders = useFolderStore((state) => state.folders);
  const addFolder = useFolderStore((state) => state.addFolder);
  const renameFolder = useFolderStore((state) => state.renameFolder);
  const setFavorite = useFolderStore((state) => state.setFavorite);
  const removeFolder = useFolderStore((state) => state.removeFolder);
  const credentials = useCredentialStore((state) => state.credentials);
  const notes = useNoteStore((state) => state.notes);
  const [activeFolderId, setActiveFolderId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingFolder, setEditingFolder] = useState<VaultFolder | null>(null);
  const [folderName, setFolderName] = useState("");
  const [page, setPage] = useState(0);
  const folderItems = useMemo<FolderItem[]>(() => [
    ...credentials.map((item) => ({ id: item.id, title: item.name, type: "Credential" as const, folderId: item.folderId, updatedAt: item.updatedAt, to: "/credentials" })),
    ...notes.map((item) => ({ id: item.id, title: item.title, type: "Note" as const, folderId: item.folderId, updatedAt: item.updatedAt, to: "/notes" })),
  ], [credentials, notes]);
  const filteredItems = useMemo(() => folderItems
    .filter((item) => (!activeFolderId || item.folderId === activeFolderId)
      && (!search.trim() || `${item.title} ${item.type}`.toLowerCase().includes(search.trim().toLowerCase())))
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)), [folderItems, activeFolderId, search]);
  const pageCount = Math.max(1, Math.ceil(filteredItems.length / pageSize));
  const visibleItems = filteredItems.slice(page * pageSize, (page + 1) * pageSize);
  const organizedCount = folderItems.filter((item) => item.folderId).length;
  const activeFolder = folders.find((folder) => folder.id === activeFolderId);
  const openCreate = () => { setEditingFolder(null); setFolderName(""); setDialogOpen(true); };
  const openRename = (folder: VaultFolder) => { setEditingFolder(folder); setFolderName(folder.name); setDialogOpen(true); };
  const deleteFolder = (folder: VaultFolder) => {
    removeFolder(folder.id);
    useCredentialStore.setState((state) => ({ credentials: state.credentials.map((item) => item.folderId === folder.id ? { ...item, folderId: undefined } : item) }));
    useNoteStore.setState((state) => ({ notes: state.notes.map((item) => item.folderId === folder.id ? { ...item, folderId: undefined } : item) }));
    if (activeFolderId === folder.id) setActiveFolderId(null);
  };
  const selectFolder = (id: string) => { setActiveFolderId((current) => current === id ? null : id); setPage(0); };

  return <section className="mx-auto max-w-7xl space-y-5 p-4 sm:p-5 lg:p-6">
    <header className="flex flex-col gap-4 border-b border-cova-border/70 pb-4 sm:flex-row sm:items-center sm:justify-between"><div><div className="flex flex-wrap items-baseline gap-x-4 gap-y-1"><h1 className="text-2xl font-semibold tracking-tight text-cova-text">Folder</h1><span className="text-xs font-medium text-cova-textMuted">{folders.length} {folders.length === 1 ? "directory" : "directories"} <span className="px-1 text-cova-borderStrong">·</span> {organizedCount} organized {organizedCount === 1 ? "item" : "items"}</span></div><p className="mt-1.5 text-sm text-cova-textMuted">Organize credentials and notes in your encrypted vault.</p></div><button className="btn-primary self-start sm:self-auto" onClick={openCreate}><Plus size={16}/> New Folder</button></header>

    <section className="space-y-3"><div className="flex items-center justify-between gap-3"><h2 className="text-lg font-semibold text-cova-text">Directories</h2>{activeFolder && <button className="text-xs font-medium text-cova-primary hover:text-cova-primaryHover" onClick={() => selectFolder(activeFolder.id)}>Clear selection</button>}</div>
      {folders.length ? <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">{folders.map((folder) => {
        const credentialCount = credentials.filter((item) => item.folderId === folder.id).length;
        const noteCount = notes.filter((item) => item.folderId === folder.id).length;
        const total = credentialCount + noteCount;
        const selected = activeFolderId === folder.id;
        return <article key={folder.id} className={`rounded-2xl border bg-gradient-to-br from-cova-surface to-cova-bg p-4 transition-all ${selected ? "border-cova-primary/70 ring-1 ring-cova-primary/30" : "border-cova-border hover:border-cova-borderStrong"}`}>
          <div className="flex items-start justify-between gap-2"><button onClick={() => selectFolder(folder.id)} aria-pressed={selected} className="grid h-10 w-10 place-items-center rounded-xl border border-cova-primary/20 bg-cova-primary/10 text-cova-primary hover:bg-cova-primary/15"><Folder size={21}/></button><div className="flex"><button className={`btn-ghost h-8 w-8 p-0 ${folder.favorite ? "text-amber-400" : ""}`} onClick={() => setFavorite(folder.id, !folder.favorite)} aria-label={folder.favorite ? `Unpin ${folder.name}` : `Pin ${folder.name}`} title={folder.favorite ? "Remove from Favorites" : "Pin to Favorites"}><Star size={14} fill={folder.favorite ? "currentColor" : "none"}/></button><button className="btn-ghost h-8 w-8 p-0" onClick={() => openRename(folder)} aria-label={`Rename ${folder.name}`} title="Rename folder"><Pencil size={14}/></button><button className="btn-ghost h-8 w-8 p-0 text-cova-danger" onClick={() => deleteFolder(folder)} aria-label={`Delete ${folder.name}`} title="Delete folder"><Trash2 size={14}/></button></div></div>
          <button className="mt-3 block w-full text-left" onClick={() => selectFolder(folder.id)}><h3 className="truncate text-sm font-semibold text-cova-text">{folder.name}</h3><p className="mt-1 text-xs text-cova-textSecondary">{total} {total === 1 ? "item" : "items"} <span className="px-1 text-cova-borderStrong">·</span> {credentialCount} credentials <span className="px-1 text-cova-borderStrong">·</span> {noteCount} notes</p><p className="mt-2 text-[11px] text-cova-textMuted">Created {new Date(folder.createdAt).toLocaleDateString()}</p></button>
        </article>;
      })}</div> : <div className="rounded-2xl border border-dashed border-cova-border bg-cova-surface/35 px-5 py-7 text-center"><Folder size={23} className="mx-auto text-cova-textMuted"/><p className="mt-2 text-sm font-medium text-cova-text">No folders yet</p><p className="mt-1 text-xs text-cova-textMuted">Create a folder to group credentials and notes.</p><button onClick={openCreate} className="btn-secondary mt-3"><Plus size={14}/> Create folder</button></div>}
    </section>

    <section className="overflow-hidden rounded-2xl border border-cova-border bg-cova-surface/45">
      <div className="flex flex-col gap-3 border-b border-cova-border px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5"><div className="flex items-center gap-3"><div><h2 className="text-lg font-semibold text-cova-text">{activeFolder ? activeFolder.name : "Recent Items"}</h2><p className="mt-0.5 text-xs text-cova-textMuted">{activeFolder ? "Items in this directory" : "Recently updated credentials and notes"}</p></div></div><div className="flex items-center gap-2"><input className="input h-9 w-full sm:w-56" placeholder="Search items..." value={search} onChange={(event) => { setSearch(event.target.value); setPage(0); }}/>{activeFolder && <button className="btn-secondary h-9 px-3 text-xs" onClick={() => { setActiveFolderId(null); setPage(0); }}><ListFilter size={14}/> View all</button>}</div></div>
      <div className="overflow-x-auto"><table className="w-full min-w-[680px] text-left"><thead className="border-b border-cova-border bg-cova-bg/35 text-[10px] font-semibold uppercase tracking-[0.14em] text-cova-textMuted"><tr><th className="px-4 py-3 sm:px-5">Item</th><th className="px-4 py-3">Type</th><th className="px-4 py-3">Folder</th><th className="px-4 py-3">Modified</th><th className="px-4 py-3">Status</th></tr></thead><tbody className="divide-y divide-cova-border/60">{visibleItems.map((item) => <tr key={`${item.type}-${item.id}`} className="transition-colors hover:bg-cova-surfaceHover/50"><td className="px-4 py-3 sm:px-5"><Link to={item.to} className="flex items-center gap-2.5 text-sm font-medium text-cova-text hover:text-cova-primary">{item.type === "Credential" ? <KeyRound size={16} className="shrink-0 text-cova-credentials"/> : <FileText size={16} className="shrink-0 text-cova-notes"/>}<span className="truncate">{item.title}</span></Link></td><td className="px-4 py-3 text-xs text-cova-textSecondary">{item.type === "Credential" ? "Sign-in" : "Private note"}</td><td className="px-4 py-3 text-xs text-cova-textSecondary">{folders.find((folder) => folder.id === item.folderId)?.name ?? "Unfiled"}</td><td className="whitespace-nowrap px-4 py-3 text-xs text-cova-textMuted">{new Date(item.updatedAt).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })}</td><td className="px-4 py-3"><span className="rounded-full border border-cova-success/25 bg-cova-success/10 px-2.5 py-1 text-[10px] font-medium text-cova-success">Encrypted</span></td></tr>)}</tbody></table></div>
      {filteredItems.length ? <div className="flex flex-wrap items-center justify-between gap-3 border-t border-cova-border px-4 py-3 sm:px-5"><p className="text-xs text-cova-textMuted">Showing {page * pageSize + 1}–{Math.min((page + 1) * pageSize, filteredItems.length)} of {filteredItems.length} items</p><div className="flex items-center gap-2"><button className="btn-secondary h-8 px-2.5 text-xs" disabled={page === 0} onClick={() => setPage((current) => Math.max(0, current - 1))}><ChevronLeft size={14}/> Previous</button><span className="min-w-10 text-center text-xs text-cova-textMuted">{page + 1} / {pageCount}</span><button className="btn-secondary h-8 px-2.5 text-xs" disabled={page >= pageCount - 1} onClick={() => setPage((current) => Math.min(pageCount - 1, current + 1))}>Next <ChevronRight size={14}/></button></div></div> : <div className="px-5 py-10 text-center"><p className="text-sm font-medium text-cova-text">{activeFolder ? "This folder is empty" : folderItems.length ? "No items match your search" : "No credentials or notes yet"}</p><p className="mt-1 text-xs text-cova-textMuted">{activeFolder ? "Assign a credential or note to this folder to see it here." : "Your saved vault items will appear here when available."}</p></div>}
    </section>

    <Dialog open={dialogOpen} title={editingFolder ? "Rename folder" : "Create a folder"} description="Folders organize credentials and notes saved in your encrypted vault." onClose={() => setDialogOpen(false)}><form className="space-y-3" onSubmit={(event) => { event.preventDefault(); const clean = folderName.trim(); if (!clean) return; if (editingFolder) renameFolder(editingFolder.id, clean); else addFolder(clean); setDialogOpen(false); }}><label className="block space-y-1 text-xs text-cova-textMuted">Folder name<input autoFocus required maxLength={60} className="input mt-1" placeholder="Folder name" value={folderName} onChange={(event) => setFolderName(event.target.value)}/></label><div className="flex justify-end gap-2 pt-2"><button type="button" className="btn-secondary" onClick={() => setDialogOpen(false)}>Cancel</button><button className="btn-primary">{editingFolder ? "Save name" : "Create folder"}</button></div></form></Dialog>
  </section>;
}
