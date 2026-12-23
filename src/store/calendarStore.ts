import { create } from "zustand";

export type CalendarEvent = { id: string; title: string; date: string; createdAt: string; updatedAt: string };
type State = {
  events: CalendarEvent[];
  addEvent: (title: string, date: string) => void;
  updateEvent: (id: string, patch: Pick<CalendarEvent, "title" | "date">) => void;
  removeEvent: (id: string) => void;
};
export const useCalendarStore = create<State>((set) => ({
  events: [],
  addEvent: (title, date) => set((state) => {
    const now = new Date().toISOString();
    return { events: [...state.events, { id: crypto.randomUUID(), title, date, createdAt: now, updatedAt: now }] };
  }),
  updateEvent: (id, patch) => set((state) => ({ events: state.events.map((event) => event.id === id ? { ...event, ...patch, updatedAt: new Date().toISOString() } : event) })),
  removeEvent: (id) => set((state) => ({ events: state.events.filter((event) => event.id !== id) })),
}));
