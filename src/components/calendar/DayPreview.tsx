import { useState, type FormEvent } from "react";
import { CalendarDays, Check, Clock3, Pencil, Plus, StickyNote, Trash2 } from "lucide-react";
import { Link } from "react-router-dom";
import { Dialog } from "@/components/ui/Dialog";
import { EmptyState } from "@/components/ui/PageHeading";
import { useActivityStore, useCalendarStore, useTaskStore, type CalendarEvent, type Task } from "@/store";

export type ReminderDraft = Pick<CalendarEvent, "title" | "date"> & { id?: string };

type DayPreviewProps = {
  date: string;
  tasks: Task[];
  events: CalendarEvent[];
  onReminder: (draft: ReminderDraft) => void;
  onEditTask?: (task: Task) => void;
};

function taskTime(task: Task) {
  if (!task.startTime || !task.endTime) return "All day";
  const format = (time: string) => new Date(`2000-01-01T${time}`).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  return `${format(task.startTime)} – ${format(task.endTime)}`;
}

export function DayPreview({ date, tasks, events, onReminder, onEditTask }: DayPreviewProps) {
  const updateTask = useTaskStore((state) => state.updateTask);
  const removeEvent = useCalendarStore((state) => state.removeEvent);
  const record = useActivityStore((state) => state.record);
  const selectedDay = new Date(`${date}T12:00:00`);
  const overdue = selectedDay < new Date(new Date().setHours(0, 0, 0, 0));
  const label = selectedDay.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" });
  const count = tasks.length + events.length;
  const addReminder = () => onReminder({ title: "", date });
  const toggleTask = (task: Task) => {
    const status = task.status === "done" ? "todo" : "done";
    updateTask(task.id, { status });
    record("tasks", status === "done" ? "Task completed" : "Task reopened", task.title);
  };
  const deleteReminder = (event: CalendarEvent) => {
    removeEvent(event.id);
    record("calendar", "Calendar reminder deleted", event.title);
  };

  return (
    <aside className="day-preview flex min-h-0 min-w-0 flex-col overflow-hidden rounded-2xl border border-cova-border bg-cova-surface/55" aria-label="Selected day">
      <header className="flex items-center justify-between gap-2 border-b border-cova-border px-4 py-3 xl:px-5">
        <div aria-live="polite" aria-atomic="true">
          <h2 className="text-sm font-semibold text-cova-text">{label}</h2>
          <p className="mt-1 text-xs text-cova-textMuted">{count ? `${count} ${count === 1 ? "item" : "items"}` : "Nothing scheduled"}</p>
        </div>
        <button onClick={addReminder} className="btn-secondary h-9 w-9 shrink-0 p-0" aria-label="Add a calendar reminder" title="Add reminder"><Plus size={16}/></button>
      </header>
      <div key={date} className="min-h-0 divide-y divide-cova-border/60 overflow-y-auto scrollbar-thin">
        {count === 0 && (
          <EmptyState icon={CalendarDays} title="Nothing on this day"
            description="Add a personal reminder here, or schedule a task for this date."
            action={<button className="btn-primary" onClick={addReminder}><Plus size={15}/> Add reminder</button>}/>
        )}
        {events.map((event) => (
          <article key={event.id} className="flex items-start gap-2.5 px-4 py-3.5 xl:px-5">
            <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-md border border-cova-primary/40 bg-cova-primary/10 text-cova-accent"><StickyNote size={12}/></span>
            <div className="min-w-0 flex-1">
              <p className="break-words text-sm font-medium text-cova-text">{event.title}</p>
              <p className="mt-1 text-xs text-cova-accent">Calendar reminder</p>
            </div>
            <div className="flex shrink-0">
              <button className="btn-ghost p-1.5" onClick={() => onReminder(event)} aria-label={`Edit ${event.title}`} title="Edit reminder"><Pencil size={14}/></button>
              <button className="btn-ghost p-1.5 hover:text-cova-danger" onClick={() => deleteReminder(event)} aria-label={`Delete ${event.title}`} title="Delete reminder"><Trash2 size={14}/></button>
            </div>
          </article>
        ))}
        {tasks.map((task) => {
          const done = task.status === "done";
          const status = done ? "Completed" : task.status === "in_progress" ? "In progress" : overdue ? "Overdue" : "To do";
          return (
            <article key={task.id} className="flex items-start gap-2.5 px-4 py-3.5 xl:px-5">
              <button onClick={() => toggleTask(task)} aria-label={`${done ? "Reopen" : "Complete"} ${task.title}`}
                className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-md border transition-colors ${done ? "border-cova-success bg-cova-success text-white" : "border-cova-borderStrong hover:border-cova-primary"}`}>
                {done && <Check size={13}/>}
              </button>
              <div className="min-w-0 flex-1">
                <p className={`break-words text-sm font-medium ${done ? "text-cova-textMuted line-through" : "text-cova-text"}`}>{task.title}</p>
                <p className="mt-1 flex items-start gap-1.5 text-xs text-cova-textSecondary">
                  <Clock3 size={12} className="mt-0.5 shrink-0"/>
                  <span>{taskTime(task)} · {status}</span>
                </p>
              </div>
              {onEditTask
                ? <button className="btn-ghost p-1.5" onClick={() => onEditTask(task)} aria-label={`Edit ${task.title}`} title="Edit schedule block"><Pencil size={14}/></button>
                : <Link to="/tasks" className="btn-ghost p-1.5" aria-label={`Open ${task.title} in Tasks`} title="Open Tasks"><Pencil size={14}/></Link>}
            </article>
          );
        })}
      </div>
    </aside>
  );
}

type ReminderDialogProps = {
  draft: ReminderDraft;
  onSaved: (date: string) => void;
  onClose: () => void;
};

export function ReminderDialog({ draft, onSaved, onClose }: ReminderDialogProps) {
  const addEvent = useCalendarStore((state) => state.addEvent);
  const updateEvent = useCalendarStore((state) => state.updateEvent);
  const record = useActivityStore((state) => state.record);
  const [title, setTitle] = useState(draft.title);
  const [date, setDate] = useState(draft.date);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!title.trim() || !date) return;
    if (draft.id) updateEvent(draft.id, { title: title.trim(), date });
    else addEvent(title.trim(), date);
    record("calendar", draft.id ? "Calendar reminder updated" : "Calendar reminder added", title.trim());
    onSaved(date);
    onClose();
  };

  return (
    <Dialog open title={draft.id ? "Edit calendar reminder" : "Add calendar reminder"} description="A personal date entry, separate from your task list." onClose={onClose}>
      <form className="space-y-3" onSubmit={submit}>
        <label className="block text-xs text-cova-textSecondary">Reminder
          <input autoFocus required maxLength={120} className="input mt-1" placeholder="e.g. Payday" value={title} onChange={(event) => setTitle(event.target.value)}/>
        </label>
        <label className="block text-xs text-cova-textSecondary">Date
          <input required type="date" className="input mt-1" value={date} onChange={(event) => setDate(event.target.value)}/>
        </label>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" className="btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn-primary" disabled={!title.trim() || !date}>{draft.id ? "Save reminder" : "Add reminder"}</button>
        </div>
      </form>
    </Dialog>
  );
}
