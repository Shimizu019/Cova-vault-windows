import { loadVault, saveVault, type VaultPayloadV1 } from "../api/vault";
import { useSettingsStore } from "./settingsStore";
import { useCredentialStore } from "./credentialStore";
import { useNoteStore } from "./noteStore";
import { useTaskStore } from "./taskStore";
import { useCalendarStore } from "./calendarStore";
import { useWalletStore } from "./walletStore";
import { useActivityStore } from "./activityStore";
import { useSavingsStore } from "./savingsStore";
import { useFolderStore } from "./folderStore";
import { useUIStore } from "./uiStore";

export const emptyVaultPayload = (): VaultPayloadV1 => ({
  version: 1,
  settings: { user: { displayName: "Guest", email: "guest@cova.local", avatarInitial: "G" } },
  credentials: [], notes: [], tasks: [], calendarEvents: [], wallet: { transactions: [] },
  savings: { goals: [], entries: [] }, folders: [],
  favorites: { credentialIds: [], noteIds: [] }, activity: [],
});

function parsePayload(raw: string): VaultPayloadV1 {
  if (!raw.trim()) return emptyVaultPayload();
  const parsed: unknown = JSON.parse(raw);
  if (!parsed || typeof parsed !== "object") throw new Error("Vault payload is invalid.");
  const data = parsed as Partial<VaultPayloadV1>;
  if (data.version !== 1) throw new Error(`Unsupported vault payload version: ${String(data.version)}.`);
  const defaults = emptyVaultPayload();
  return {
    ...defaults, ...data,
    settings: { ...defaults.settings, ...data.settings, user: { ...defaults.settings.user, ...data.settings?.user } },
    credentials: Array.isArray(data.credentials) ? data.credentials : [],
    notes: Array.isArray(data.notes) ? data.notes : [],
    tasks: Array.isArray(data.tasks) ? data.tasks : [],
    calendarEvents: Array.isArray(data.calendarEvents) ? data.calendarEvents : [],
    wallet: { transactions: Array.isArray(data.wallet?.transactions) ? data.wallet.transactions : [] },
    savings: { goals: Array.isArray(data.savings?.goals) ? data.savings.goals : [], entries: Array.isArray(data.savings?.entries) ? data.savings.entries : [] },
    folders: Array.isArray(data.folders) ? data.folders : [],
    favorites: {
      credentialIds: Array.isArray(data.favorites?.credentialIds) ? data.favorites.credentialIds.filter((id): id is string => typeof id === "string") : [],
      noteIds: Array.isArray(data.favorites?.noteIds) ? data.favorites.noteIds.filter((id): id is string => typeof id === "string") : [],
    },
    activity: Array.isArray(data.activity) ? data.activity : [],
  };
}

function snapshot(): VaultPayloadV1 {
  return {
    ...emptyVaultPayload(),
    settings: { user: useSettingsStore.getState().user },
    credentials: useCredentialStore.getState().credentials,
    notes: useNoteStore.getState().notes,
    tasks: useTaskStore.getState().tasks,
    calendarEvents: useCalendarStore.getState().events,
    wallet: { transactions: useWalletStore.getState().transactions },
    savings: { goals: useSavingsStore.getState().goals, entries: useSavingsStore.getState().entries },
    folders: useFolderStore.getState().folders,
    favorites: { credentialIds: useCredentialStore.getState().credentials.filter((c) => c.favorite).map((c) => c.id), noteIds: useNoteStore.getState().notes.filter((n) => n.favorite).map((n) => n.id) },
    activity: useActivityStore.getState().activities,
  };
}

export async function hydrateVaultStores(): Promise<void> {
  const result = await loadVault();
  if (!result.ok) throw new Error(result.error);
  const data = parsePayload(result.value);
  const credentialFavorites = new Set(data.favorites.credentialIds);
  const noteFavorites = new Set(data.favorites.noteIds);
  const credentials = (data.credentials as { id?: string; favorite?: boolean }[]).map((item) => ({ ...item, favorite: item.favorite ?? (item.id ? credentialFavorites.has(item.id) : false) }));
  const notes = (data.notes as { id?: string; favorite?: boolean }[]).map((item) => ({ ...item, favorite: item.favorite ?? (item.id ? noteFavorites.has(item.id) : false) }));
  useSettingsStore.setState(data.settings);
  useCredentialStore.setState({ credentials: credentials as never[] });
  useNoteStore.setState({ notes: notes as never[] });
  useTaskStore.setState({ tasks: data.tasks as never[] });
  useCalendarStore.setState({ events: (data.calendarEvents ?? []) as never[] });
  useWalletStore.setState({ transactions: data.wallet.transactions as never[] });
  useActivityStore.setState({ activities: data.activity as never[] });
  useSavingsStore.setState({ goals: data.savings.goals as never[], entries: data.savings.entries as never[] });
  useFolderStore.setState({ folders: data.folders as never[] });
}

export function clearVaultStores(): void {
  const defaults = emptyVaultPayload();
  useUIStore.setState({ searchQuery: "", toasts: [] });
  useSettingsStore.setState(defaults.settings);
  useCredentialStore.setState({ credentials: [] });
  useNoteStore.setState({ notes: [] });
  useTaskStore.setState({ tasks: [] });
  useCalendarStore.setState({ events: [] });
  useWalletStore.setState({ transactions: [] });
  useActivityStore.setState({ activities: [] });
  useSavingsStore.setState({ goals: [], entries: [] });
  useFolderStore.setState({ folders: [] });
}

let debounceTimer: number | undefined;
let pendingSave: Promise<void> | undefined;
let dirty = false;
let persistenceEnabled = false;
let stopPersistence: (() => void) | undefined;
let reportSaveError: ((message: string | null) => void) | undefined;

export function scheduleVaultSave(): void {
  if (!persistenceEnabled) return;
  dirty = true;
  window.clearTimeout(debounceTimer);
  debounceTimer = window.setTimeout(() => {
    void flushVaultSave().catch(() => {
      reportSaveError?.("Changes have not been saved. Check your storage and try locking the vault to retry.");
    });
  }, 350);
}

async function saveChanges(): Promise<void> {
  // Edits during an in-flight write require a fresh snapshot before lock or close.
  while (persistenceEnabled && dirty) {
    dirty = false;
    try {
      const result = await saveVault(JSON.stringify(snapshot()));
      if (!result.ok) throw new Error(result.error);
      reportSaveError?.(null);
    } catch (error) {
      dirty = true;
      throw error;
    }
  }
}

export function flushVaultSave(): Promise<void> {
  window.clearTimeout(debounceTimer);
  pendingSave ??= saveChanges().finally(() => { pendingSave = undefined; });
  return pendingSave;
}

export function enableVaultPersistence(onSaveError: (message: string | null) => void): () => void {
  stopPersistence?.();
  reportSaveError = onSaveError;
  persistenceEnabled = true;
  const unsubscribers = [
    useSettingsStore.subscribe(scheduleVaultSave), useCredentialStore.subscribe(scheduleVaultSave),
    useNoteStore.subscribe(scheduleVaultSave), useTaskStore.subscribe(scheduleVaultSave),
    useCalendarStore.subscribe(scheduleVaultSave),
    useWalletStore.subscribe(scheduleVaultSave), useActivityStore.subscribe(scheduleVaultSave),
    useSavingsStore.subscribe(scheduleVaultSave), useFolderStore.subscribe(scheduleVaultSave),
  ];
  const stop = () => {
    unsubscribers.forEach((unsubscribe) => unsubscribe());
    persistenceEnabled = false;
    dirty = false;
    reportSaveError = undefined;
    window.clearTimeout(debounceTimer);
  };
  stopPersistence = stop;
  return stop;
}

export function disableVaultPersistence(): void {
  stopPersistence?.();
  stopPersistence = undefined;
}
