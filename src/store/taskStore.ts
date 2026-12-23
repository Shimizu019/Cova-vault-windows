import { create } from "zustand";
export type Task = { id: string; title: string; status: "todo" | "in_progress" | "done"; dueDate?: string; startTime?: string; endTime?: string; createdAt: string; updatedAt: string };
type State = { tasks: Task[]; getOpenTasks: () => Task[]; addTask: (title: string, dueDate?: string, startTime?: string, endTime?: string) => void; updateTask: (id: string, item: Partial<Task>) => void; removeTask: (id: string) => void };
export const useTaskStore = create<State>((_, get) => ({
  tasks: [],
  getOpenTasks: () => get().tasks.filter((t) => t.status !== "done"),
  addTask: (title, dueDate, startTime, endTime) => { const now = new Date().toISOString(); _((s) => ({ tasks: [...s.tasks, { id: crypto.randomUUID(), title, dueDate, startTime, endTime, status: "todo", createdAt: now, updatedAt: now }] })); },
  updateTask: (id, item) => _((s) => ({ tasks: s.tasks.map((t) => t.id === id ? { ...t, ...item, updatedAt: new Date().toISOString() } : t) })),
  removeTask: (id) => _((s) => ({ tasks: s.tasks.filter((t) => t.id !== id) })),
}));
