import { useLocation } from "react-router-dom";
import { useMemo, useState } from "react";
import { CalendarDays, CheckSquare, Plus, Search, Trash2 } from "lucide-react";
import { Dialog } from "@/components/ui/Dialog";
import { EmptyState, PageHeading } from "@/components/ui/PageHeading";
import { useActivityStore, useTaskStore, useUIStore } from "@/store";

type TaskFilter = "all" | "todo" | "in_progress" | "done";
export function Tasks() {
  const location = useLocation();
  const { tasks, addTask, updateTask, removeTask } = useTaskStore();
  const globalSearch = useUIStore((state) => state.searchQuery);
  const record = useActivityStore((state) => state.record);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<TaskFilter>("all");
  const [dialogOpen, setDialogOpen] = useState(() => location.state?.quickAdd === true);
  const [title, setTitle] = useState("");
  const [dueDate, setDueDate] = useState("");
  const search = (query || globalSearch).trim().toLowerCase();
  const filtered = useMemo(() => tasks.filter((task) => (!search || task.title.toLowerCase().includes(search)) && (filter === "all" || task.status === filter)), [tasks, search, filter]);
  const openTasks = tasks.filter((task) => task.status !== "done").length;
  const submit = (event: React.FormEvent) => { event.preventDefault(); if (!title.trim()) return; addTask(title.trim(), dueDate || undefined); record("tasks", "Task added", title.trim()); setTitle(""); setDueDate(""); setDialogOpen(false); };

  return <section className="mx-auto max-w-7xl space-y-4 p-4 sm:p-5 lg:p-6">
    <PageHeading icon={CheckSquare} title="Tasks" description={`${openTasks} open ${openTasks === 1 ? "task" : "tasks"} to keep moving.`} count={tasks.length} action={<button className="btn-primary" onClick={() => setDialogOpen(true)}><Plus size={16}/> New task</button>}/>
    <div className="flex flex-col gap-3 rounded-xl border border-cova-border bg-cova-surface/50 p-3 sm:flex-row sm:items-center"><label className="relative min-w-0 flex-1"><Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-cova-textMuted"/><input className="input h-10 pl-9" placeholder="Search tasks..." value={query} onChange={(event) => setQuery(event.target.value)}/></label><select className="input h-10 sm:w-48" value={filter} onChange={(event) => setFilter(event.target.value as TaskFilter)} aria-label="Filter tasks"><option value="all">All tasks</option><option value="todo">To do</option><option value="in_progress">In progress</option><option value="done">Completed</option></select></div>
    {filtered.length ? <div className="space-y-2">{filtered.map((task) => <article key={task.id} className="flex flex-wrap items-center gap-3 rounded-xl border border-cova-border bg-cova-surface/55 p-3.5 transition-colors hover:border-cova-borderStrong"><input type="checkbox" checked={task.status === "done"} onChange={(event) => { updateTask(task.id, { status: event.target.checked ? "done" : "todo" }); record("tasks", event.target.checked ? "Task completed" : "Task reopened", task.title); }} aria-label="Complete task"/><input value={task.title} onChange={(event) => updateTask(task.id, { title: event.target.value })} className={`min-w-0 flex-1 bg-transparent text-sm font-medium focus:outline-none ${task.status === "done" ? "text-cova-textMuted line-through" : ""}`}/><label className="flex items-center gap-2 text-xs text-cova-textMuted"><CalendarDays size={14}/><input type="date" className="input h-8 w-36 px-2" value={task.dueDate ?? ""} onChange={(event) => updateTask(task.id, { dueDate: event.target.value || undefined })} aria-label="Task due date"/></label><select className="input h-8 w-32 px-2 text-xs" value={task.status} onChange={(event) => { const next = event.target.value as typeof task.status; updateTask(task.id, { status: next }); record("tasks", "Task status changed", `${task.title}: ${next.replace("_", " ")}`); }} aria-label="Task status"><option value="todo">To do</option><option value="in_progress">In progress</option><option value="done">Completed</option></select><button className="btn-ghost p-2 text-cova-danger" onClick={() => { removeTask(task.id); record("tasks", "Task deleted", task.title); }} aria-label="Delete task"><Trash2 size={15}/></button></article>)}</div> : <EmptyState icon={CheckSquare} title={tasks.length ? "No matching tasks" : "No tasks yet"} description={tasks.length ? "Try another search or status filter." : "Add your first task and optionally give it a due date."} action={!tasks.length && <button className="btn-primary" onClick={() => setDialogOpen(true)}><Plus size={16}/> Create first task</button>}/>}
    <Dialog open={dialogOpen} title="Add a task" description="You can add or change its due date from the task list." onClose={() => setDialogOpen(false)}><form onSubmit={submit} className="space-y-3"><label className="block space-y-1 text-xs text-cova-textMuted">Task title<input autoFocus required className="input mt-1" value={title} onChange={(event) => setTitle(event.target.value)}/></label><label className="block space-y-1 text-xs text-cova-textMuted">Due date (optional)<input type="date" className="input mt-1" value={dueDate} onChange={(event) => setDueDate(event.target.value)}/></label><div className="flex justify-end gap-2 pt-2"><button type="button" className="btn-secondary" onClick={() => setDialogOpen(false)}>Cancel</button><button className="btn-primary">Add task</button></div></form></Dialog>
  </section>;
}
