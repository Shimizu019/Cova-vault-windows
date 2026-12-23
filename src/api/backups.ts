async function invoke<T>(command: string, args: Record<string, unknown>) {
  const { invoke: call } = await import("@tauri-apps/api/core");
  return call<T>(command, args);
}

export const frequencies = ["Daily", "Weekly", "Monthly"] as const;
export interface BackupPolicy {
  enabled: boolean;
  frequency: typeof frequencies[number];
  activity: boolean;
  directory: string;
  keep: number;
}
interface Receipt {
  name: string;
  time: number;
  size: number;
  kind: "scheduled" | "activity" | "manual" | "recovery";
}
export interface BackupStatus {
  policy: BackupPolicy;
  count: number;
  bytes: number;
  recent: Receipt[];
  last: number | null;
  next: number | null;
  warning: string | null;
}

type Request = { action: "status" | "open" }
  | { action: "configure"; policy: BackupPolicy }
  | { action: "manual"; password: string };

export const backups = (request: Request) => invoke<BackupStatus>("manage_backups", { request });
export const checkSchedule = () => invoke<void>("manage_backups", { request: { action: "tick" } });
export const choosePath = (folder: boolean) => invoke<string | null>("choose_backup_path", { folder });
export const restoreBackup = (password: string, archive: string) =>
  invoke<void>("manage_backups", { request: { action: "restore", password, archive } });
