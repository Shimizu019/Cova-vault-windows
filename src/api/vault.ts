/**
 * Vault API types and Tauri IPC wrappers.
 *
 * Uses the exact command contracts exposed by the Rust backend.
 * No new backend methods are invented here.
 */

export type VaultStatus = 'Absent' | 'Locked' | 'Incomplete';

/** Result of a successful create/unlock/lock/status operation. */
export type VaultResult<T = void> =
  | { ok: true; value: T }
  | { ok: false; error: string };

/** Raw payload shape for save_vault (currently opaque string). */
export interface SaveVaultPayload {
  payload: string;
}

export interface VaultPayloadV1 {
  version: 1;
  settings: { user: { displayName: string; email: string; avatarInitial: string } };
  credentials: unknown[];
  notes: unknown[];
  tasks: unknown[];
  /** Calendar-only reminders; optional for compatibility with existing v1 vaults. */
  calendarEvents?: unknown[];
  wallet: { transactions: unknown[] };
  savings: { goals: unknown[]; entries: unknown[] };
  folders: unknown[];
  favorites: { credentialIds: string[]; noteIds: string[] };
  activity: unknown[];
}

/** Invoke a Tauri command with typed result. */
async function invoke<T>(command: string, args?: Record<string, unknown>): Promise<VaultResult<T>> {
  const { invoke: tauriInvoke } = await import('@tauri-apps/api/core');
  try {
    const value = await tauriInvoke<T>(command, args);
    return { ok: true, value };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return { ok: false, error: message };
  }
}

/** Create a new vault with the given password. */
export async function createVault(password: string): Promise<VaultResult> {
  return invoke('create_vault', { password });
}

/** Unlock an existing vault with the given password. */
export async function unlockVault(password: string): Promise<VaultResult> {
  return invoke('unlock_vault', { password });
}

/** Lock the currently unlocked vault. */
export async function lockVault(): Promise<VaultResult> {
  return invoke('lock_vault');
}

/** Change the vault password (re-encrypts the vault with the new password). */
export async function changePassword(oldPassword: string, newPassword: string): Promise<VaultResult> {
  return invoke('change_password', { oldPassword, newPassword });
}

/** Check whether the vault still uses the built-in default password. */
export async function getVaultPasswordStatus(): Promise<VaultResult<boolean>> {
  return invoke<boolean>('vault_password_is_default');
}

/** Check the current vault status on disk. */
export async function getVaultStatus(): Promise<VaultResult<VaultStatus>> {
  // The backend returns a Debug representation like "Locked", "Absent", "Incomplete"
  const result = await invoke<string>('vault_status');
  if (!result.ok) return result;
  const status = result.value as VaultStatus;
  if (!['Absent', 'Locked', 'Incomplete'].includes(status)) {
    return { ok: false, error: `Unknown vault status: ${status}` };
  }
  return { ok: true, value: status };
}

/** Save the given payload as the new encrypted vault contents. */
export async function saveVault(payload: string): Promise<VaultResult> {
  return invoke('save_vault', { payload });
}

export async function loadVault(): Promise<VaultResult<string>> {
  return invoke('load_vault');
}
