import { create } from "zustand";

export type ToastType = "success" | "error" | "info";
export interface Toast { id: string; message: string; type: ToastType; }

interface UIState {
  sidebarCollapsed: boolean;
  searchQuery: string;
  toasts: Toast[];
  toggleSidebar: () => void;
  setSidebarCollapsed: (v: boolean) => void;
  setSearchQuery: (q: string) => void;
  addToast: (message: string, type?: ToastType) => void;
  removeToast: (id: string) => void;
}

export const useUIStore = create<UIState>((set) => ({
  sidebarCollapsed: false,
  searchQuery: "",
  toasts: [],
  toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
  setSidebarCollapsed: (v) => set({ sidebarCollapsed: v }),
  setSearchQuery: (q) => set({ searchQuery: q }),
  addToast: (message, type = "info") => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    set((s) => ({ toasts: [...s.toasts, { id, message, type }] }));
    window.setTimeout(() => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })), 2600);
  },
  removeToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
}));
