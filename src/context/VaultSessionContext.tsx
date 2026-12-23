import { createContext, useContext } from "react";

export interface VaultContextValue {
  isUnlocked: boolean;
  loading: boolean;
  error: string | null;
  lock: () => Promise<void>;
  clearError: () => void;
}

export const VaultSessionContext = createContext<VaultContextValue | null>(null);

export function useVault() {
  const ctx = useContext(VaultSessionContext);
  if (!ctx) throw new Error("useVault must be used within VaultSessionContext");
  return ctx;
}
