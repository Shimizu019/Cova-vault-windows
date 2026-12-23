import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Clock3, Plus, StickyNote } from "lucide-react";
import { DayPreview, ReminderDialog, type ReminderDraft } from "@/components/calendar/DayPreview";
import { Dialog } from "@/components/ui/Dialog";
import { useActivityStore, useCalendarStore, useTaskStore, type Task } from "@/store";

type View = "week" | "day";
type ScheduleForm = { title: string; date: string; startTime: string; endTime: string };
const dateKey = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
const addDays = (date: Date, amount: number) => new Date(date.getFullYear(), date.getMonth(), date.getDate() + amount);
const timeMinutes = (time: string) => {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
};
const blankForm = (date: string): ScheduleForm => ({ title: "", date, startTime: "09:00", endTime: "10:00" });
const statusStyles = {
  todo: "border-cova-primary bg-cova-primary/25",
  in_progress: "border-cova-warning bg-cova-warning/20",
  done: "border-cova-success bg-cova-success/20 line-through text-cova-textSecondary",
};

export function Schedule() {
  const tasks = useTaskStore((state) => state.tasks);
  const addTask = useTaskStore((state) => state.addTask);
  const updateTask = useTaskStore((state) => state.updateTask);
  const events = useCalendarStore((state) => state.events);
  const record = useActivityStore((state) => state.record);
  const today = new Date();
  const [view, setView] = useState<View>("week");
  const [currentDay, setCurrentDay] = useState(today);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<ScheduleForm>(() => blankForm(dateKey(today)));
  const [reminder, setReminder] = useState<ReminderDraft | null>(null);
  const selectedDate = dateKey(currentDay);
  const days = useMemo(() => view === "day" ? [currentDay] :
    Array.from({ length: 7 }, (_, index) => addDays(currentDay, index - currentDay.getDay())), [currentDay, view]);
  const dayKeys = useMemo(() => new Set(days.map(dateKey)), [days]);
  const visibleTasks = useMemo(() => tasks.filter((task) => task.dueDate && dayKeys.has(task.dueDate)), [tasks, dayKeys]);
  const visibleEvents = useMemo(() => events.filter((event) => dayKeys.has(event.date)), [events, dayKeys]);
  const allDayTasks = visibleTasks.filter((task) => !task.startTime || !task.endTime);
  const timedTasks = visibleTasks.flatMap((task) => task.startTime && task.endTime
    ? [{ task, start: timeMinutes(task.startTime), end: timeMinutes(task.endTime) }] : []);
  const selectedTasks = visibleTasks.filter((task) => task.dueDate === selectedDate)
    .sort((a, b) => (a.startTime ?? "").localeCompare(b.startTime ?? "") || a.title.localeCompare(b.title));
  const selectedEvents = visibleEvents.filter((event) => event.date === selectedDate).sort((a, b) => a.title.localeCompare(b.title));

  // Keep the usual working day compact, extending it only for earlier or later blocks.
  const firstHour = timedTasks.reduce((hour, block) => Math.min(hour, Math.floor(block.start / 60)), 9);
  const lastHour = timedTasks.reduce((hour, block) => Math.max(hour, Math.ceil(block.end / 60)), 18);
  const hours = Array.from({ length: lastHour - firstHour }, (_, index) => firstHour + index);
  const colStyle = { gridTemplateColumns: `46px repeat(${days.length}, minmax(0, 1fr))` };
  const monthRange = view === "day"
    ? currentDay.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric", year: "numeric" })
    : `${days[0].toLocaleDateString(undefined, { month: "short", day: "numeric" })} – ${days[6].toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}`;
  const selectDate = (date: string) => setCurrentDay(new Date(`${date}T12:00:00`));
  const move = (amount: number) => setCurrentDay((date) => addDays(date, amount * (view === "week" ? 7 : 1)));
  const openNew = () => {
    setEditingId(null);
    setForm(blankForm(selectedDate));
    setDialogOpen(true);
  };
  const openEdit = (task: Task) => {
    setEditingId(task.id);
    setForm({ title: task.title, date: task.dueDate ?? selectedDate, startTime: task.startTime ?? "09:00", endTime: task.endTime ?? "10:00" });
    setDialogOpen(true);
  };
  const validTime = timeMinutes(form.endTime) > timeMinutes(form.startTime);
  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!form.title.trim() || !form.date || !validTime) return;
    if (editingId) {
      updateTask(editingId, { title: form.title.trim(), dueDate: form.date, startTime: form.startTime, endTime: form.endTime });
      record("tasks", "Schedule updated", form.title.trim());
    } else {
      addTask(form.title.trim(), form.date, form.startTime, form.endTime);
      record("tasks", "Schedule block added", form.title.trim());
    }
    selectDate(form.date);
    setDialogOpen(false);
  };

  return <>
    <section className="mx-auto flex h-full min-h-[424px] max-w-[1600px] flex-col gap-4 p-4 [container-type:inline-size] sm:p-5 lg:p-6 [@media(max-height:540px)]:gap-3 [@media(max-height:540px)]:py-3">
      <header className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <h1 className="text-2xl font-semibold tracking-tight text-cova-text">Schedule</h1>
        <div className="flex flex-wrap items-center gap-2 [@container(max-width:735px)]:order-last [@container(max-width:735px)]:w-full">
          <span className="rounded-full border border-cova-border bg-cova-surface px-3 py-1.5 text-xs font-medium text-cova-textSecondary">{monthRange}</span>
          <div className="ml-auto flex items-center gap-1.5">
            <button className="btn-secondary h-9 w-9 p-0" onClick={() => move(-1)} aria-label={`Previous ${view}`}><ChevronLeft size={17}/></button>
            <button className="btn-secondary h-9 w-9 p-0" onClick={() => move(1)} aria-label={`Next ${view}`}><ChevronRight size={17}/></button>
            <button className="btn-secondary h-9 px-3 text-xs" onClick={() => setCurrentDay(today)}>Today</button>
          </div>
        </div>
        <div className="ml-auto flex items-center gap-2">
          <button className="btn-primary" onClick={openNew}><Plus size={16}/> New Block</button>
          <div className="inline-flex rounded-xl border border-cova-border bg-cova-surface p-1" role="group" aria-label="Schedule view">
            {(["week", "day"] as const).map((mode) => (
              <button key={mode} onClick={() => setView(mode)} aria-pressed={view === mode}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium ${view === mode ? "bg-cova-bg text-cova-text shadow-sm" : "text-cova-textSecondary hover:text-cova-text"}`}>
                {mode === "week" ? "Week" : "Day"}
              </button>
            ))}
          </div>
        </div>
      </header>

      <div className="grid min-h-[300px] max-h-[840px] flex-1 gap-3 [@container(min-width:590px)]:grid-cols-[minmax(0,1fr)_clamp(240px,33cqw,332px)] [@container(max-width:589px)]:grid-rows-[360px_auto] xl:gap-4">
        <section className="flex min-h-0 min-w-0 flex-col overflow-hidden rounded-2xl border border-cova-border bg-cova-surface/55" aria-label={view === "week" ? "Week schedule" : "Day schedule"}>
          <div className="grid shrink-0 border-b border-cova-border bg-cova-surface/70" style={colStyle}>
            <div className="border-r border-cova-border"/>
            {days.map((date) => {
              const key = dateKey(date);
              const isToday = key === dateKey(today);
              const selected = key === selectedDate;
              return (
                <button key={key} onClick={() => setCurrentDay(date)} aria-pressed={selected} aria-current={isToday ? "date" : undefined}
                  aria-label={date.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" })}
                  className="min-w-0 border-r border-cova-border px-1 py-1.5 text-center transition-colors last:border-r-0 hover:bg-cova-surfaceHover xl:px-1.5">
                  <span className={`mx-auto flex min-h-12 flex-col items-center justify-center rounded-lg ${selected ? "bg-gradient-to-br from-cova-primary to-cova-primaryHover text-white shadow-sm" : isToday ? "bg-cova-primary/10 text-cova-accent" : "text-cova-text"}`}>
                    <span className={`block text-[10px] font-semibold uppercase tracking-wider ${selected || isToday ? "" : "text-cova-textSecondary"}`}>{date.toLocaleDateString(undefined, { weekday: "short" })}</span>
                    <span className="mt-0.5 text-sm font-semibold">{date.getDate()}</span>
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex min-h-0 flex-1 flex-col overflow-y-auto scrollbar-thin">
            {(allDayTasks.length > 0 || visibleEvents.length > 0) && (
              <div className="grid shrink-0 border-b border-cova-border bg-cova-bg/25" style={colStyle}>
                <div className="grid place-items-center border-r border-cova-border text-[10px] font-medium text-cova-textSecondary">All day</div>
                {days.map((date) => {
                  const key = dateKey(date);
                  return (
                    <div key={key} className="min-w-0 space-y-1 border-r border-cova-border p-1 last:border-r-0">
                      {allDayTasks.filter((task) => task.dueDate === key).map((task) => (
                        <button key={task.id} onClick={() => openEdit(task)} title={task.title}
                          className={`block w-full truncate rounded-md border-l-2 px-1.5 py-1 text-left text-[11px] font-medium hover:brightness-125 ${statusStyles[task.status]}`}>{task.title}</button>
                      ))}
                      {visibleEvents.filter((event) => event.date === key).map((event) => (
                        <button key={event.id} onClick={() => setCurrentDay(date)} title={event.title}
                          className="flex w-full min-w-0 items-center gap-1 rounded-md border border-cova-primary/20 bg-cova-primary/10 px-1 py-1 text-[11px] font-medium text-cova-accent hover:bg-cova-primary/20">
                          <StickyNote size={11} className="shrink-0"/><span className="truncate">{event.title}</span>
                        </button>
                      ))}
                    </div>
                  );
                })}
              </div>
            )}
            <div className="grid flex-1" style={{ ...colStyle, minHeight: hours.length * 32 }}>
              <div className="flex flex-col border-r border-cova-border">
                {hours.map((hour) => <div key={hour} className="flex-1 pt-1 text-center text-[10px] tabular-nums text-cova-textSecondary">{String(hour).padStart(2, "0")}:00</div>)}
              </div>
              {days.map((date) => {
                const key = dateKey(date);
                return (
                  <div key={key} className={`relative flex flex-col border-r border-cova-border/70 last:border-r-0 ${key === selectedDate ? "bg-cova-primary/5" : ""}`}>
                    {hours.map((hour) => <div key={hour} className="flex-1 border-b border-cova-border/60"/>)}
                    <button aria-hidden="true" tabIndex={-1} onClick={() => setCurrentDay(date)} className="absolute inset-0 hover:bg-cova-primary/[0.04]"/>
                    {timedTasks.filter(({ task }) => task.dueDate === key).map(({ task, start, end }) => {
                      const top = ((start / 60 - firstHour) / hours.length) * 100;
                      const height = ((end - start) / (60 * hours.length)) * 100;
                      const range = `${task.startTime} – ${task.endTime}`;
                      return (
                        <button key={task.id} onClick={() => openEdit(task)} title={`${task.title} · ${range}`}
                          className={`absolute inset-x-0.5 overflow-hidden rounded-md border-l-[3px] px-1 py-0.5 text-left shadow-sm transition-[filter] hover:brightness-125 xl:inset-x-1 xl:px-1.5 ${statusStyles[task.status]}`}
                          style={{ top: `min(calc(${top}% + 1px), calc(100% - 21px))`, height: `max(20px, calc(${height}% - 2px))` }}>
                          <span className="block truncate text-[11px] font-semibold">{task.title}</span>
                          {end - start >= 60 && <span className="block truncate text-[10px] text-cova-textSecondary">{range}</span>}
                        </button>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </div>

          <footer className="flex shrink-0 flex-wrap gap-x-3 gap-y-1 border-t border-cova-border px-3 py-2.5 text-[11px] text-cova-textSecondary">
            <span className="inline-flex items-center gap-1.5"><i className="h-2 w-2 rounded-full bg-cova-primary"/>To do</span>
            <span className="inline-flex items-center gap-1.5"><i className="h-2 w-2 rounded-full bg-cova-warning"/>In progress</span>
            <span className="inline-flex items-center gap-1.5"><i className="h-2 w-2 rounded-full bg-cova-success"/>Completed</span>
            <span className="inline-flex items-center gap-1.5"><StickyNote size={12} className="text-cova-accent"/>Reminder</span>
          </footer>
        </section>
        <DayPreview date={selectedDate} tasks={selectedTasks} events={selectedEvents} onReminder={setReminder} onEditTask={openEdit}/>
      </div>
    </section>
    <Dialog open={dialogOpen} title={editingId ? "Edit schedule block" : "New schedule block"} description="Schedule a task in your encrypted vault." onClose={() => setDialogOpen(false)}>
      <form className="space-y-3" onSubmit={submit}>
        <label className="block text-xs text-cova-textSecondary">Task title
          <input autoFocus required className="input mt-1" value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })}/>
        </label>
        <label className="block text-xs text-cova-textSecondary">Date
          <input required type="date" className="input mt-1" value={form.date} onChange={(event) => setForm({ ...form, date: event.target.value })}/>
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="block text-xs text-cova-textSecondary"><span className="inline-flex items-center gap-1"><Clock3 size={13}/> Start time</span>
            <input required type="time" className="input mt-1" value={form.startTime} onChange={(event) => setForm({ ...form, startTime: event.target.value })}/>
          </label>
          <label className="block text-xs text-cova-textSecondary">End time
            <input required type="time" className="input mt-1" value={form.endTime} onChange={(event) => setForm({ ...form, endTime: event.target.value })}/>
          </label>
        </div>
        {form.startTime && form.endTime && !validTime && <p role="alert" className="text-xs text-cova-danger">End time must be after the start time.</p>}
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" className="btn-secondary" onClick={() => setDialogOpen(false)}>Cancel</button>
          <button className="btn-primary" disabled={!form.title.trim() || !form.date || !validTime}>{editingId ? "Save block" : "Add block"}</button>
        </div>
      </form>
    </Dialog>
    {reminder && <ReminderDialog draft={reminder} onSaved={selectDate} onClose={() => setReminder(null)}/>}
  </>;
}



