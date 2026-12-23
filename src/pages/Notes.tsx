import { useLocation } from "react-router-dom";
import { useMemo, useState } from "react";
import { ArrowDown, ArrowUp, FileText, Folder, LockKeyhole, Pencil, Pin, Plus, Search, Star, Trash2, X } from "lucide-react";
import { Dialog } from "@/components/ui/Dialog";
import { useActivityStore, useFolderStore, useNoteStore, useUIStore, type Note } from "@/store";

type NoteFilter = "all" | "pinned" | "unfiled" | `folder:${string}`;

function relativeUpdated(value: string) {
  const timestamp = new Date(value).getTime();
  if (!Number.isFinite(timestamp)) return "Recently";
  const minutes = Math.max(0, Math.floor((Date.now() - timestamp) / 60_000));
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  if (hours < 48) return "Yesterday";
  return new Date(value).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

export function Notes() {
  const location = useLocation();
  const { notes, addNote, updateNote, removeNote } = useNoteStore();
  const folders = useFolderStore((state) => state.folders);
  const globalSearch = useUIStore((state) => state.searchQuery);
  const record = useActivityStore((state) => state.record);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<NoteFilter>("all");
  const [selectedId, setSelectedId] = useState<string | null>(() => location.state?.selectedId ?? null);
  const [oldestFirst, setOldestFirst] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(() => location.state?.quickAdd === true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [folderId, setFolderId] = useState("");

  const search = (query || globalSearch).trim().toLowerCase();
  const filtered = useMemo(() => notes
    .filter((note) => {
      const matchesSearch = !search || `${note.title} ${note.content}`.toLowerCase().includes(search);
      const matchesFilter = filter === "all"
        || (filter === "pinned" && note.favorite)
        || (filter === "unfiled" && !note.folderId)
        || (filter.startsWith("folder:") && note.folderId === filter.slice("folder:".length));
      return matchesSearch && matchesFilter;
    })
    .sort((a, b) => oldestFirst ? a.updatedAt.localeCompare(b.updatedAt) : b.updatedAt.localeCompare(a.updatedAt)),
  [notes, search, filter, oldestFirst]);
  const selectedNote = filtered.find((note) => note.id === selectedId) ?? filtered[0] ?? null;
  const pinnedCount = notes.filter((note) => note.favorite).length;
  const unfiledCount = notes.filter((note) => !note.folderId).length;

  const openCreate = () => {
    setEditingId(null);
    setTitle("");
    setContent("");
    setFolderId("");
    setDialogOpen(true);
  };

  const openEdit = (note: Note) => {
    setEditingId(note.id);
    setTitle(note.title);
    setContent(note.content);
    setFolderId(note.folderId ?? "");
    setDialogOpen(true);
  };

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const cleanTitle = title.trim();
    if (!cleanTitle) return;
    if (editingId) {
      updateNote(editingId, { title: cleanTitle, content, folderId: folderId || undefined });
      setSelectedId(editingId);
      record("notes", "Note updated", cleanTitle);
    } else {
      const id = addNote({ title: cleanTitle, content, folderId: folderId || undefined });
      setSelectedId(id);
      setFilter("all");
      setQuery("");
      record("notes", "Note added", cleanTitle);
    }
    setDialogOpen(false);
  };

  const toggleFavorite = (note: Note) => {
    updateNote(note.id, { favorite: !note.favorite });
    record("notes", note.favorite ? "Favorite removed" : "Note favorited", note.title);
  };

  const deleteSelected = (note: Note) => {
    removeNote(note.id);
    record("notes", "Note deleted", note.title);
    if (selectedId === note.id) setSelectedId(null);
  };

  const folderName = selectedNote?.folderId
    ? folders.find((folder) => folder.id === selectedNote.folderId)?.name
    : undefined;

  return <section className="mx-auto max-w-none space-y-4 p-4 sm:p-5 lg:p-6">
    <header className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-3">
        <h1 className="text-2xl font-semibold tracking-tight text-cova-text">Notes</h1>
        <span className="rounded-full border border-cova-border bg-cova-surface px-2.5 py-1 font-mono text-xs text-cova-textSecondary">{notes.length}</span>
      </div>
      <div className="flex min-w-0 flex-wrap items-center gap-2">
        <button onClick={() => setFilter("all")} className={`rounded-full border px-3.5 py-2 text-xs font-medium transition-colors ${filter === "all" ? "border-cova-primary bg-cova-primary text-white" : "border-cova-border bg-cova-surface text-cova-textSecondary hover:border-cova-borderStrong hover:text-cova-text"}`}>All <span className="ml-1 opacity-70">{notes.length}</span></button>
        <button onClick={() => setFilter("pinned")} className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-medium transition-colors ${filter === "pinned" ? "border-cova-primary bg-cova-primary text-white" : "border-cova-border bg-cova-surface text-cova-textSecondary hover:border-cova-borderStrong hover:text-cova-text"}`}><Pin size={12}/> Pinned <span className="opacity-70">{pinnedCount}</span></button>
        {folders.map((folder) => <button key={folder.id} onClick={() => setFilter(`folder:${folder.id}`)} className={`max-w-40 truncate rounded-full border px-3.5 py-2 text-xs font-medium transition-colors ${filter === `folder:${folder.id}` ? "border-cova-primary bg-cova-primary text-white" : "border-cova-border bg-cova-surface text-cova-textSecondary hover:border-cova-borderStrong hover:text-cova-text"}`} title={folder.name}>{folder.name}</button>)}
        {unfiledCount > 0 && <button onClick={() => setFilter("unfiled")} className={`rounded-full border px-3.5 py-2 text-xs font-medium transition-colors ${filter === "unfiled" ? "border-cova-primary bg-cova-primary text-white" : "border-cova-border bg-cova-surface text-cova-textSecondary hover:border-cova-borderStrong hover:text-cova-text"}`}>Unfiled</button>}
        <button className="btn-primary ml-auto xl:ml-2" onClick={openCreate}><Plus size={16}/> New note</button>
      </div>
    </header>

    <div className="grid overflow-hidden rounded-2xl border border-cova-border bg-cova-surface/55 shadow-sm shadow-black/10 md:h-[calc(100dvh-clamp(56px,8.5vh,80px)-100px)] md:min-h-[370px] md:max-h-[900px] md:grid-cols-[minmax(250px,33%)_minmax(0,1fr)]">
      <aside className="flex max-h-80 min-h-0 min-w-0 flex-col border-b border-cova-border md:max-h-none md:border-b-0 md:border-r">
        <div className="flex items-center gap-2 border-b border-cova-border p-3">
          <label className="relative min-w-0 flex-1"><Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-cova-textMuted"/><input aria-label="Search notes" className="input h-10 pl-9 pr-8" placeholder="Search notes..." value={query} onChange={(event) => setQuery(event.target.value)}/>{query && <button onClick={() => setQuery("")} className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-cova-textMuted hover:text-cova-text" aria-label="Clear search"><X size={13}/></button>}</label>
          <button className="btn-ghost h-9 w-9 shrink-0 p-0" onClick={() => setOldestFirst((current) => !current)} title={oldestFirst ? "Sort newest first" : "Sort oldest first"} aria-label={oldestFirst ? "Sort newest first" : "Sort oldest first"}>{oldestFirst ? <ArrowUp size={15}/> : <ArrowDown size={15}/>}</button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto scrollbar-thin">
          {filtered.length ? filtered.map((note) => {
            const active = selectedNote?.id === note.id;
            const noteFolder = note.folderId ? folders.find((folder) => folder.id === note.folderId)?.name : undefined;
            return <div key={note.id} className={`group border-b border-cova-border/70 border-l-2 transition-colors ${active ? "border-l-cova-primary bg-cova-primary/10" : "border-l-transparent hover:bg-cova-surfaceHover/55"}`}>
              <div className="flex items-start gap-2 px-3 py-3.5">
                <button onClick={() => setSelectedId(note.id)} className="min-w-0 flex-1 text-left" aria-current={active ? "true" : undefined}>
                  <span className="flex items-center gap-2"><span className="truncate text-sm font-semibold text-cova-text">{note.title}</span><time className="ml-auto shrink-0 text-[11px] text-cova-textMuted">{relativeUpdated(note.updatedAt)}</time></span>
                  <span className="mt-1.5 flex flex-wrap items-center gap-1.5">{note.favorite && <span className="inline-flex items-center gap-1 rounded-md border border-cova-warning/20 bg-cova-warning/10 px-1.5 py-0.5 text-[10px] text-cova-warning"><Pin size={10}/> Pinned</span>}{noteFolder && <span className="inline-flex max-w-32 items-center gap-1 truncate rounded-md bg-cova-bg/80 px-1.5 py-0.5 text-[10px] text-cova-textSecondary"><Folder size={10} className="shrink-0"/>{noteFolder}</span>}</span>
                  <span className="mt-2 line-clamp-2 block whitespace-pre-wrap text-xs leading-relaxed text-cova-textMuted">{note.content.trim() || "No content yet"}</span>
                </button>
                <button onClick={() => toggleFavorite(note)} className={`btn-ghost h-8 w-8 shrink-0 p-0 ${note.favorite ? "text-cova-warning" : "opacity-0 group-hover:opacity-100 focus:opacity-100"}`} aria-label={note.favorite ? "Unpin note" : "Pin note"} title={note.favorite ? "Unpin note" : "Pin note"}><Star size={14} fill={note.favorite ? "currentColor" : "none"}/></button>
              </div>
            </div>;
          }) : <div className="flex min-h-56 flex-col items-center justify-center px-5 text-center"><FileText size={25} className="text-cova-textMuted"/><p className="mt-3 text-sm font-medium text-cova-text">{notes.length ? "No matching notes" : "No notes yet"}</p><p className="mt-1 max-w-xs text-xs leading-relaxed text-cova-textMuted">{notes.length ? "Try another search or folder filter." : "Create a private note and it will appear here."}</p>{!notes.length && <button className="btn-primary mt-4" onClick={openCreate}><Plus size={14}/> New note</button>}</div>}
        </div>
        <div className="flex items-center justify-between border-t border-cova-border px-3.5 py-2.5 text-[11px] text-cova-textMuted"><span>{filtered.length} {filtered.length === 1 ? "note" : "notes"}</span><span className="inline-flex items-center gap-1"><LockKeyhole size={11} className="text-cova-success"/> Stored in vault</span></div>
      </aside>

      <main className="flex min-h-[360px] min-w-0 flex-col md:min-h-0">
        {selectedNote ? <>
          <header className="flex flex-wrap items-center justify-between gap-3 border-b border-cova-border px-4 py-3 sm:px-5">
            <div className="min-w-0 flex-1"><div className="flex min-w-0 items-center gap-2"><h2 className="truncate text-base font-semibold text-cova-text sm:text-lg">{selectedNote.title}</h2>{selectedNote.favorite && <Pin size={14} className="shrink-0 text-cova-primary"/>}</div><div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-cova-textMuted"><span>Last edited {relativeUpdated(selectedNote.updatedAt).toLowerCase()}</span>{folderName && <><span>·</span><span className="inline-flex items-center gap-1"><Folder size={12}/>{folderName}</span></>}</div></div>
            <div className="flex shrink-0 items-center gap-1.5"><span className="mr-1 hidden items-center gap-1.5 rounded-full border border-cova-success/20 bg-cova-success/10 px-2.5 py-1.5 text-[11px] font-medium text-cova-success lg:inline-flex"><LockKeyhole size={12}/> Saved to vault</span><button className="btn-ghost h-9 w-9 p-0" onClick={() => openEdit(selectedNote)} title="Edit note" aria-label="Edit note"><Pencil size={15}/></button><button className={`btn-ghost h-9 w-9 p-0 ${selectedNote.favorite ? "text-cova-warning" : ""}`} onClick={() => toggleFavorite(selectedNote)} title={selectedNote.favorite ? "Unpin note" : "Pin note"} aria-label={selectedNote.favorite ? "Unpin note" : "Pin note"}><Star size={15} fill={selectedNote.favorite ? "currentColor" : "none"}/></button><button className="btn-ghost h-9 w-9 p-0 text-cova-danger" onClick={() => deleteSelected(selectedNote)} title="Delete note" aria-label="Delete note"><Trash2 size={15}/></button></div>
          </header>
          <article className="min-h-0 flex-1 overflow-y-auto scrollbar-thin px-5 py-5 sm:px-7 sm:py-6">
            <div className="mx-auto max-w-4xl"><div className="mb-5 flex flex-wrap items-center gap-2">{folderName ? <span className="inline-flex items-center gap-1.5 rounded-md border border-cova-border bg-cova-bg/55 px-2.5 py-1 text-xs text-cova-textSecondary"><Folder size={12}/>{folderName}</span> : <span className="text-xs text-cova-textMuted">Unfiled note</span>}{selectedNote.favorite && <span className="inline-flex items-center gap-1.5 rounded-md border border-cova-primary/20 bg-cova-primary/10 px-2.5 py-1 text-xs text-cova-primary"><Pin size={12}/> Pinned</span>}</div><h3 className="mb-5 text-xl font-semibold tracking-tight text-cova-text sm:text-2xl">{selectedNote.title}</h3><div className="whitespace-pre-wrap break-words text-sm leading-7 text-cova-textSecondary sm:text-[15px]">{selectedNote.content || <span className="italic text-cova-textMuted">This note is empty. Edit it to add content.</span>}</div><footer className="mt-8 border-t border-cova-border/70 pt-3 text-[11px] text-cova-textMuted">Created {new Date(selectedNote.createdAt).toLocaleString()}</footer></div>
          </article>
        </> : <div className="flex flex-1 flex-col items-center justify-center px-6 py-10 text-center"><div className="grid h-14 w-14 place-items-center rounded-2xl border border-cova-primary/20 bg-cova-primary/10 text-cova-primary"><FileText size={25}/></div><h2 className="mt-4 text-lg font-semibold text-cova-text">{notes.length ? "Select a note" : "Your notes stay private"}</h2><p className="mt-2 max-w-sm text-sm leading-relaxed text-cova-textMuted">{notes.length ? "Choose a note from the list to read or edit it." : "Create your first note to keep useful details in your encrypted local vault."}</p>{!notes.length && <button className="btn-primary mt-4" onClick={openCreate}><Plus size={15}/> Create a note</button>}</div>}
      </main>
    </div>

    <Dialog open={dialogOpen} title={editingId ? "Edit note" : "Create a note"} description="Notes are saved inside your encrypted local vault." onClose={() => setDialogOpen(false)}>
      <form onSubmit={submit} className="space-y-3"><label className="block space-y-1 text-xs text-cova-textMuted">Title<input autoFocus className="input mt-1" required maxLength={160} value={title} onChange={(event) => setTitle(event.target.value)}/></label><label className="block space-y-1 text-xs text-cova-textMuted">Content<textarea className="input mt-1 min-h-52 resize-y leading-relaxed" value={content} onChange={(event) => setContent(event.target.value)} placeholder="Write a private note..."/></label><label className="block space-y-1 text-xs text-cova-textMuted">Folder<select className="input mt-1" value={folderId} onChange={(event) => setFolderId(event.target.value)}><option value="">Unfiled</option>{folders.map((folder) => <option key={folder.id} value={folder.id}>{folder.name}</option>)}</select></label><div className="flex justify-end gap-2 pt-2"><button type="button" className="btn-secondary" onClick={() => setDialogOpen(false)}>Cancel</button><button className="btn-primary">{editingId ? "Save changes" : "Create note"}</button></div></form>
    </Dialog>
  </section>;
}
