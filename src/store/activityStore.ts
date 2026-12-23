import { create } from "zustand";

export type ActivityItem = { id: string; type: "credentials" | "notes" | "tasks" | "wallet" | "savings" | "calendar"; title: string; detail: string; timestamp: string };
type State = { activities: ActivityItem[]; record: (type: ActivityItem["type"], title: string, detail: string) => void };

export const useActivityStore = create<State>((set) => ({
  activities: [],
  record: (type, title, detail) => set((s) => ({ activities: [{ id: crypto.randomUUID(), type, title, detail, timestamp: new Date().toISOString() }, ...s.activities].slice(0, 200) })),
}));
