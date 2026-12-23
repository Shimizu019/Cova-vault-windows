import { create } from "zustand";
export interface UserProfile { displayName: string; email: string; avatarInitial: string; appearance?: import("../lib/appearance").Appearance }
type SettingsState = { user: UserProfile; updateUser: (patch: Partial<UserProfile>) => void };
export const useSettingsStore = create<SettingsState>((set) => ({ user: { displayName: "Guest", email: "guest@cova.local", avatarInitial: "G" }, updateUser: (patch) => set((s) => ({ user: { ...s.user, ...patch, avatarInitial: (patch.displayName ?? s.user.displayName).trim().charAt(0).toUpperCase() || "G" } })) }));
