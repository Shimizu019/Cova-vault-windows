import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { useLocation } from "react-router-dom";
import { DayPreview, ReminderDialog, type ReminderDraft } from "@/components/calendar/DayPreview";
import { useCalendarStore, useTaskStore, type CalendarEvent, type Task } from "@/store";

const dateKey = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
const startOfDay = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate());

export function Calendar() {
  const tasks = useTaskStore((state) => state.tasks);
  const events = useCalendarStore((state) => state.events);
  const today = startOfDay(new Date());
  const [month, setMonth] = useState(() => new Date(today.getFullYear(), today.getMonth(), 1));
  const [selectedDate, setSelectedDate] = useState(() => dateKey(today));
  const { state } = useLocation();
  const [reminder, setReminder] = useState<ReminderDraft | null>(() => state?.quickAdd ? { title: "", date: selectedDate } : null);
  const monthStart = new Date(month.getFullYear(), month.getMonth(), 1);
  const offset = monthStart.getDay();
  const daysInMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const days = Array.from({ length: Math.ceil((offset + daysInMonth) / 7) * 7 }, (_, index) => {
    const day = index - offset + 1;
    return day > 0 && day <= daysInMonth ? new Date(month.getFullYear(), month.getMonth(), day) : null;
  });
  const scheduled = useMemo(() => tasks.filter((task) => task.dueDate), [tasks]);
  const tasksByDate = useMemo(() => {
    const grouped = new Map<string, Task[]>();
    for (const task of scheduled) {
      const key = task.dueDate!;
      grouped.set(key, [...(grouped.get(key) ?? []), task]);
    }
    return grouped;
  }, [scheduled]);
  const eventsByDate = useMemo(() => {
    const grouped = new Map<string, CalendarEvent[]>();
    for (const event of events) grouped.set(event.date, [...(grouped.get(event.date) ?? []), event]);
    return grouped;
  }, [events]);
  const selectedTasks = [...(tasksByDate.get(selectedDate) ?? [])].sort((a, b) => Number(a.status === "done") - Number(b.status === "done") || a.title.localeCompare(b.title));
  const selectedEvents = [...(eventsByDate.get(selectedDate) ?? [])].sort((a, b) => a.title.localeCompare(b.title));
  const itemCount = scheduled.length + events.length;
  const selectDate = (key: string) => {
    const date = new Date(`${key}T12:00:00`);
    setMonth(new Date(date.getFullYear(), date.getMonth(), 1));
    setSelectedDate(key);
  };
  const moveMonth = (amount: number) => {
    const lastDay = new Date(month.getFullYear(), month.getMonth() + amount + 1, 0);
    const day = Math.min(new Date(`${selectedDate}T12:00:00`).getDate(), lastDay.getDate());
    selectDate(dateKey(new Date(lastDay.getFullYear(), lastDay.getMonth(), day)));
  };
  const goToday = () => selectDate(dateKey(today));
  const openNew = () => setReminder({ title: "", date: selectedDate });
  const monthLabel = month.toLocaleDateString(undefined, { month: "long", year: "numeric" });

  return <section className="mx-auto flex h-full min-h-[424px] max-w-[1600px] flex-col gap-4 p-4 [container-type:inline-size] sm:p-5 lg:p-6">
    <header className="flex items-center gap-3">
      <h1 className="text-2xl font-semibold tracking-tight">Calendar</h1>
      <span className="rounded-full border border-cova-border bg-cova-surface px-2.5 py-1 text-xs text-cova-textSecondary" title="All tasks and reminders with a date">{itemCount}</span>
      <button className="btn-primary ml-auto" onClick={openNew}><Plus size={16}/> New reminder</button>
    </header>
    <div className="grid min-h-[332px] max-h-[840px] flex-1 gap-3 [@container(min-width:590px)]:grid-cols-[minmax(0,1fr)_clamp(240px,33cqw,332px)] [@container(max-width:589px)]:grid-rows-[360px_auto] xl:gap-4">
      <section className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-cova-border bg-cova-surface/55">
        <div className="flex flex-wrap items-center justify-between gap-1 border-b border-cova-border px-2 py-2 md:px-4 xl:py-3">
          <h2 className="text-sm font-semibold text-cova-text md:text-base xl:text-lg">{monthLabel}</h2>
          <div className="flex items-center gap-1 md:gap-2"><button className="btn-secondary h-9 px-2 text-xs" onClick={goToday}>Today</button><button className="btn-secondary h-9 w-9 p-0" onClick={() => moveMonth(-1)} aria-label="Previous month"><ChevronLeft size={17}/></button><button className="btn-secondary h-9 w-9 p-0" onClick={() => moveMonth(1)} aria-label="Next month"><ChevronRight size={17}/></button></div>
        </div>
        <div className="grid grid-cols-7 border-b border-cova-border bg-cova-bg/35">{["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((weekday) => <div key={weekday} className="py-2 text-center text-[10px] font-semibold uppercase tracking-wider text-cova-textMuted md:text-xs xl:py-3">{weekday}</div>)}</div>
        <div className="grid min-h-0 flex-1 auto-rows-fr grid-cols-7">{days.map((date, index) => {
          if (!date) return <div key={`blank-${index}`} className="border-b border-r border-cova-border/50 bg-cova-bg/20"/>;
          const key = dateKey(date);
          const dayTasks = tasksByDate.get(key) ?? [];
          const dayEvents = eventsByDate.get(key) ?? [];
          const dayCount = dayTasks.length + dayEvents.length;
          const selected = key === selectedDate;
          const isToday = key === dateKey(today);
          return <button key={key} onClick={() => setSelectedDate(key)} aria-pressed={selected} aria-current={isToday ? "date" : undefined} aria-label={`${date.toLocaleDateString(undefined, { month: "long", day: "numeric" })}, ${dayCount} ${dayCount === 1 ? "item" : "items"}`} className={`flex min-h-0 min-w-0 flex-col items-center justify-center gap-1 border-b border-r border-cova-border/50 transition-colors [container-type:size] hover:bg-cova-surfaceHover/80 ${selected ? "bg-cova-primary/10" : "bg-transparent"}`}>
            <span className={`grid h-6 w-6 place-items-center rounded-full text-xs [@container(min-height:48px)]:h-7 [@container(min-height:48px)]:w-7 ${selected ? "bg-cova-primary font-semibold text-white" : isToday ? "border border-cova-primary/50 font-semibold text-cova-primary" : "text-cova-textSecondary"}`}>{date.getDate()}</span>
            {dayCount > 0 && <span className="flex max-w-full justify-center gap-0.5 overflow-hidden md:gap-1" aria-hidden="true">{dayTasks.slice(0, 3).map((task) => <i key={`task-${task.id}`} className={`h-1.5 w-1.5 rounded-full ${task.status === "done" ? "bg-cova-success" : task.status === "in_progress" ? "bg-cova-warning" : new Date(`${key}T12:00:00`) < today ? "bg-cova-danger" : "bg-cova-primary"}`}/>)}{dayEvents.slice(0, 3).map((event) => <i key={`event-${event.id}`} className="h-1.5 w-1.5 rounded-full bg-sky-400"/>)}</span>}
            {dayCount > 0 && <span className="hidden text-[11px] text-cova-textMuted [@container(min-height:68px)]:block">{dayCount} {dayCount === 1 ? "item" : "items"}</span>}
          </button>;
        })}</div>
        <div className="flex flex-wrap justify-center gap-x-2 gap-y-1 px-2 py-2 text-[10px] text-cova-textSecondary md:justify-start md:gap-x-3 md:px-4 md:text-[11px] xl:py-3"><span className="inline-flex items-center gap-1.5"><i className="h-2 w-2 rounded-full bg-cova-primary"/>To do</span><span className="inline-flex items-center gap-1.5"><i className="h-2 w-2 rounded-full bg-cova-warning"/>In progress</span><span className="inline-flex items-center gap-1.5"><i className="h-2 w-2 rounded-full bg-cova-success"/>Completed</span><span className="inline-flex items-center gap-1.5"><i className="h-2 w-2 rounded-full bg-sky-400"/>Reminder</span><span className="inline-flex items-center gap-1.5"><i className="h-2 w-2 rounded-full bg-cova-danger"/>Overdue</span></div>
      </section>

      <DayPreview date={selectedDate} events={selectedEvents} tasks={selectedTasks} onReminder={setReminder}/>
    </div>
    {reminder && <ReminderDialog draft={reminder} onSaved={selectDate} onClose={() => setReminder(null)}/>}
  </section>;
}
