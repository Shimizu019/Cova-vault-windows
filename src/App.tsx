import { useCallback, useEffect, useRef, useState } from "react";
import { HashRouter } from "react-router-dom";
import { CircleAlert, CircleCheck, LockKeyhole } from "lucide-react";
import { createVault, getVaultStatus, getVaultPasswordStatus, lockVault, unlockVault } from "./api/vault";
import { VaultSessionContext } from "./context/VaultSessionContext";
import { AppRoutes } from "./routes/AppRoutes";
import { CovaFrame } from "./components/CovaFrame";
import { clearVaultStores, disableVaultPersistence, enableVaultPersistence, flushVaultSave, hydrateVaultStores } from "./store/vaultPayload";
import { checkSchedule } from "./api/backups";
import { version } from "../package.json";

type Screen = "loading" | "create" | "unlock" | "app";

function Brand() {
  return (
    <div className="mb-8 flex flex-col items-center gap-2">
      <img src="/brand/CovaLogo.png" alt="COVA" className="h-14 w-auto select-none" draggable={false} />
      <p className="max-w-sm text-center font-mono text-[10px] leading-relaxed tracking-[0.16em] text-cova-textMuted">
        Coded for privacy. Your credentials remain encrypted, local, and fully under your control.
      </p>
    </div>
  );
}

function CreateScreen({ onCreate, loading, error, clearError }: { onCreate: (p: string, c: string) => Promise<void>; loading: boolean; error: string | null; clearError: () => void }) {
  const [password, setPassword] = useState("PASSWORD");
  const [confirm, setConfirm] = useState("PASSWORD");
  return (
    <div className="boot-enter min-h-screen bg-cova-bg text-cova-text flex items-center justify-center px-6 py-10">
      <div className="w-full max-w-md">
        <Brand />
        <CovaFrame error={Boolean(error)} className="max-w-md">
          <div className="mb-6 text-center">
            <h2 className="text-lg font-semibold tracking-[0.18em] text-cova-text">CREATE NEW VAULT</h2>
            <p className="mt-2 text-sm text-cova-textSecondary">Create a master password to encrypt your vault. This password cannot be recovered.</p>
            <p className="mt-2 rounded-lg border border-amber-400/30 bg-amber-400/10 px-3 py-2 text-xs text-amber-200/80">
              First-run default password: <span className="font-mono font-bold tracking-[0.18em]">PASSWORD</span>. You can change it after unlocking.
            </p>
          </div>
          <form className="space-y-4" onSubmit={async (e) => { e.preventDefault(); if (!loading) await onCreate(password, confirm); }}>
            <div className="space-y-1.5">
              <label htmlFor="new-master" className="block font-mono text-[10px] tracking-[0.24em] text-cova-textMuted">MASTER PASSWORD</label>
              <input id="new-master" type="password" className={`input ${error ? "border-cova-danger" : ""}`} value={password} onChange={(e) => { setPassword(e.target.value); if (error) clearError(); }} placeholder="Enter master password" autoComplete="new-password" disabled={loading} required />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="confirm-master" className="block font-mono text-[10px] tracking-[0.24em] text-cova-textMuted">CONFIRM PASSWORD</label>
              <input id="confirm-master" type="password" className={`input ${error ? "border-cova-danger" : ""}`} value={confirm} onChange={(e) => { setConfirm(e.target.value); if (error) clearError(); }} placeholder="Re-enter master password" autoComplete="new-password" disabled={loading} required />
            </div>
            {error && <div role="alert" className="rounded-md border border-cova-danger/30 bg-cova-dangerLight px-3 py-2"><span className="font-mono text-xs tracking-wide text-cova-danger">! {error}</span></div>}
            <button type="submit" disabled={loading} className="btn-primary w-full">{loading ? "CREATING..." : "CREATE VAULT"}</button>
          </form>
        </CovaFrame>
        <p className="mt-6 text-center text-[10px] tracking-[0.22em] text-cova-textMuted">All data is stored locally on this device. There is no password recovery.</p>
      </div>
    </div>
  );
}

function UnlockScreen({ onUnlock, loading, error, clearError, defaultPassword }: { onUnlock: (p: string) => Promise<void>; loading: boolean; error: string | null; clearError: () => void; defaultPassword: boolean }) {
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  return (
    <div className="boot-enter unlock-screen relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-cova-bg px-4 py-8 text-cova-text sm:px-6 sm:py-10">
      <div className="boot-unlock-content unlock-content relative z-10 w-full max-w-md">
        <div className="mb-6 flex flex-col items-center gap-2 sm:mb-8">
          <img src="/brand/CovaLogo.png" alt="COVA" className="h-12 w-auto select-none sm:h-14" draggable={false} />
          <p className="max-w-sm text-center font-mono text-[10px] leading-relaxed tracking-[0.12em] text-cova-textMuted sm:tracking-[0.16em]">
            Coded for privacy. Your credentials remain encrypted, local, and fully under your control.
          </p>
        </div>
        {defaultPassword && (
          <div role="alert" className="mb-4 rounded-xl border border-amber-400/40 bg-amber-400/10 px-3 py-2.5 text-center">
            <p className="font-mono text-[10px] font-semibold tracking-[0.18em] text-amber-300">DEFAULT PASSWORD</p>
            <p className="mt-1 font-mono text-sm font-bold tracking-[0.2em] text-amber-200">PASSWORD</p>
            <p className="mt-1 text-[10px] leading-relaxed text-amber-200/70">
              First-run password. Enter it to unlock, then change it in Settings.
            </p>
          </div>
        )}
        <CovaFrame error={Boolean(error)} className="max-w-md">
          <div className="mb-6 flex items-baseline justify-between gap-2">
            <label htmlFor="master-password" className="font-mono text-[10px] tracking-[0.24em] text-cova-textMuted">MASTER PASSWORD</label>
            <span className="font-mono text-[10px] tracking-[0.24em] text-cova-textMuted">REQUIRED</span>
          </div>
          <form className="space-y-4" onSubmit={async (e) => { e.preventDefault(); if (!loading) await onUnlock(password); }}>
            <div className="relative">
              <input id="master-password" type={show ? "text" : "password"} className={`input h-11 rounded-xl border-cova-border/50 bg-[#0b0c10] pr-12 text-xs focus:border-cova-violet focus:ring-1 focus:ring-cova-violet ${error ? "border-cova-danger" : ""}`} value={password} onChange={(e) => { setPassword(e.target.value); if (error) clearError(); }} placeholder="Enter master password" autoComplete="current-password" autoFocus disabled={loading} required />
              <button type="button" onClick={() => setShow((v) => !v)} aria-label={show ? "Hide password" : "Show password"} aria-pressed={show} className="absolute right-3 top-1/2 -translate-y-1/2 rounded p-1 text-cova-textMuted hover:text-cova-text focus:outline-none focus:ring-2 focus:ring-cova-violet/60">
                <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="h-4 w-4" stroke="currentColor" strokeWidth="1.7"><path d="M2.5 12s3.3-6 9.5-6 9.5 6 9.5 6-3.3 6-9.5 6-9.5-6-9.5-6Z"/><circle cx="12" cy="12" r="2.5"/></svg>
              </button>
            </div>
            <div className="flex gap-3 rounded-xl border border-cova-border/70 bg-[#111216] px-3 py-3.5 sm:px-4">
              <LockKeyhole size={16} className="shrink-0 text-cova-textSecondary" aria-hidden="true" />
              <div>
              <p className="font-mono text-[10px] font-semibold leading-relaxed tracking-[0.13em] text-cova-text">ENCRYPTED LOCAL VAULT</p>
                <p className="mt-1.5 text-[10px] leading-relaxed text-cova-textMuted">Unlock with the master password you chose when creating this vault. Data stays encrypted on this device.</p>
              </div>
            </div>
            {error && <div role="alert" className="rounded-md border border-cova-danger/30 bg-cova-dangerLight px-3 py-2"><span className="font-mono text-xs tracking-wide text-cova-danger">! {error}</span></div>}
            <button type="submit" disabled={loading} className="mt-1 w-full rounded-xl bg-gradient-to-r from-[#4d83ec] to-[#8051e9] px-4 py-3 text-[10px] font-semibold tracking-[0.2em] text-white shadow-[0_8px_24px_rgba(86,102,232,0.2)] transition-all hover:brightness-110 focus:outline-none focus:ring-2 focus:ring-cova-violet/60 disabled:cursor-not-allowed disabled:opacity-50">{loading ? "UNLOCKING..." : "UNLOCK VAULT"}</button>
          </form>
          <p className="mt-4 text-center font-mono text-[9px] tracking-[0.2em] text-cova-textMuted">MASTER PASSWORD CANNOT BE RECOVERED</p>
        </CovaFrame>
      </div>
      <footer className="unlock-footer absolute inset-x-0 bottom-0 z-10 border-t border-cova-border/20 bg-[#090a0d]/90 px-3 py-2.5 text-center font-mono text-[8px] tracking-[0.12em] text-cova-textMuted sm:text-[9px] sm:tracking-[0.16em]">
        <div>[ SYSTEM_STATUS: LOCKED ] <span className="px-1 text-cova-borderStrong">|</span> AES-256-GCM <span className="px-1 text-cova-borderStrong">·</span> Local-only <span className="px-1 text-cova-borderStrong">·</span> No cloud sync</div>
        <div className="mt-1.5 tracking-[0.2em]">HAND-CODED FOR PRIVACY</div>
        <div className="mt-1 text-[7px] tracking-[0.12em] text-cova-textMuted/60">v{version} <span className="px-1">·</span> COVA VAULT</div>
      </footer>
    </div>
  );
}

function StartupScreen({ progress, statusChecked, statusOkay, logoFlash, ready, exiting }: { progress: number; statusChecked: boolean; statusOkay: boolean; logoFlash: boolean; ready: boolean; exiting: boolean }) {
  const showShield = progress >= 45;
  const showWordmark = !showShield || logoFlash;
  const shieldVisible = showShield && !logoFlash;
  const statusVisible = statusChecked && progress >= 20;
  return (
    <main className={`boot-screen relative flex min-h-screen items-center justify-center overflow-hidden bg-cova-bg px-5 py-12 text-cova-text ${exiting ? "boot-exit" : ""}`}>
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="boot-grid absolute inset-0" />
        <div className="boot-halo absolute left-1/2 top-[42%] h-[min(60vw,540px)] w-[min(60vw,540px)] -translate-x-1/2 -translate-y-1/2 rounded-full" />
      </div>

      <div className="relative z-10 flex w-full max-w-[380px] flex-col items-center">
        <h1 className="sr-only">Cova Vault is starting</h1>
        <div className="relative flex h-[72px] w-full items-center justify-center">
          {logoFlash && <span aria-hidden="true" className="boot-wordmark-bloom absolute" />}
          <img src="/brand/CovaLogo.png" alt="" aria-hidden="true" draggable={false} className={`boot-wordmark absolute h-9 w-auto select-none object-contain transition-all duration-[650ms] ${showWordmark ? "scale-100 opacity-100 blur-0" : "scale-95 opacity-0 blur-sm"} ${logoFlash ? "boot-wordmark-flash" : ""}`} />
          {progress >= 20 && !logoFlash && <span aria-hidden="true" className="boot-light-sweep boot-light-sweep-entry absolute" />}
          {logoFlash && <span aria-hidden="true" className="boot-light-sweep boot-light-sweep-final absolute" />}
          <span aria-hidden="true" className={`boot-shield-aura absolute h-20 w-20 rounded-full transition-opacity duration-700 ${shieldVisible ? "boot-shield-aura-active opacity-100" : "opacity-0"}`} />
          <img src="/brand/lockLogo.png" alt="" aria-hidden="true" draggable={false} className={`boot-shield relative h-[76px] w-[76px] select-none object-contain transition-all duration-[800ms] ${shieldVisible ? "boot-shield-active scale-100 opacity-100" : "scale-75 opacity-0"}`} />
        </div>

        <p className="mt-2 max-w-[310px] text-center font-mono text-[10px] leading-relaxed tracking-[0.13em] text-cova-textMuted sm:text-[11px]">
          Coded for privacy. Your credentials remain encrypted,<br className="hidden sm:block" /> local, and fully under your control.
        </p>

        <CovaFrame className={`boot-loader-panel mt-7 w-full ${progress === 100 ? "boot-panel-ready" : ""}`}>
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3 font-mono text-[10px] font-medium tracking-[0.14em]">
              <span className="text-cova-textSecondary">{ready ? "STARTUP CHECK COMPLETE" : "INITIALIZING LOCAL VAULT"}</span>
              <span className="tabular-nums text-cova-text">{progress}%</span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-cova-borderStrong/70" role="progressbar" aria-label="Starting Cova Vault" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress}>
              <div className="boot-progress h-full rounded-full bg-gradient-to-r from-[#416cf2] via-[#7250f2] to-[#9144f5] shadow-[0_0_13px_rgba(124,58,237,.55)] transition-[width] duration-100 ease-linear" style={{ width: `${progress}%` }} />
            </div>
            <div className="space-y-3 pt-1 font-mono text-[10px] leading-relaxed sm:text-[11px]">
              <div className="flex items-center justify-between gap-3 text-cova-textSecondary">
                <span>{statusVisible ? statusOkay ? "Checking local vault status" : "Could not read vault status" : "Checking local vault status"}</span>
                {!statusVisible ? <span className="boot-led boot-led-amber" /> : statusOkay ? <span className="inline-flex items-center gap-1.5 text-cova-success"><CircleCheck size={13} /> OK</span> : <span className="inline-flex items-center gap-1.5 text-cova-danger"><CircleAlert size={13} /> ERROR</span>}
              </div>
              {progress >= 20 && <div className="boot-status-row flex items-center justify-between gap-3 text-cova-textSecondary">
                <span>Preparing the app</span>
                {progress >= 28 ? <span className="inline-flex items-center gap-1.5 text-cova-success"><CircleCheck size={13} /> OK</span> : <span className="boot-led boot-led-amber" />}
              </div>}
              {progress >= 60 && <div className="boot-status-row flex items-center gap-2 border-t border-cova-border/70 pt-3 text-cova-textMuted">
                <LockKeyhole size={13} className="shrink-0 text-cova-primaryHover" />
                <span className="min-w-0 flex-1">Private local storage · no cloud sync</span>
                {progress >= 100 ? <span className="inline-flex shrink-0 items-center gap-1.5 text-cova-success"><CircleCheck size={13} /> OK</span> : <span className={`boot-led ${progress >= 80 ? "boot-led-green" : "boot-led-violet"}`} />}
              </div>}
            </div>
          </div>
        </CovaFrame>
      </div>

      <footer className="absolute inset-x-0 bottom-0 z-10 border-t border-cova-border/35 bg-[#090a0d]/70 px-3 py-3 text-center font-mono text-[8px] tracking-[0.12em] text-cova-textMuted sm:text-[9px] sm:tracking-[0.16em]">
        <div>[ SYSTEM_STATUS: {ready ? "READY" : "INITIALIZING"} ] <span className="px-1 text-cova-borderStrong">|</span> AES-256-GCM <span className="px-1 text-cova-borderStrong">·</span> Local-only <span className="px-1 text-cova-borderStrong">·</span> No cloud sync</div>
        <div className="mt-1.5 text-[7px] tracking-[0.12em] text-cova-textMuted/60">v{version} <span className="px-1">·</span> COVA VAULT</div>
      </footer>
    </main>
  );
}

export default function App() {
  const [screen, setScreen] = useState<Screen>("loading");
  const [loading, setLoading] = useState(false);
  const [startupProgress, setStartupProgress] = useState(0);
  const [startupStatusChecked, setStartupStatusChecked] = useState(false);
  const [startupStatusOkay, setStartupStatusOkay] = useState(false);
  const [startupLogoFlash, setStartupLogoFlash] = useState(false);
  const [startupReady, setStartupReady] = useState(false);
  const [startupExiting, setStartupExiting] = useState(false);
  const [startupCurtain, setStartupCurtain] = useState(false);
  const [defaultPassword, setDefaultPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const clearError = useCallback(() => setError(null), []);
  useEffect(() => {
    if (screen !== "app") return;
    const warning = "Automatic backup needs attention. Open Settings for details.";
    let active = true;
    async function check() {
      try {
        await checkSchedule();
        if (active) setError(current => current === warning ? null : current);
      } catch {
        if (active) setError(current => current ?? warning);
      }
    }
    check();
    const interval = window.setInterval(check, 60_000);
    window.addEventListener("focus", check);
    return () => {
      active = false;
      window.clearInterval(interval);
      window.removeEventListener("focus", check);
    };
  }, [screen]);

  useEffect(() => {
    let cancelled = false;
    const startedAt = Date.now();
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const progressTimer = window.setInterval(() => {
      setStartupProgress((value) => Math.min(100, value + 1));
    }, 55);

    void (async () => {
      const result = await getVaultStatus();
      if (cancelled) return;
      setStartupStatusChecked(true);
      setStartupStatusOkay(result.ok);

      if (result.ok && result.value === "Locked") {
        const flag = await getVaultPasswordStatus();
        if (!cancelled) setDefaultPassword(flag.ok && flag.value);
      }

      const minimumSplashTime = 5500;
      const remainingTime = minimumSplashTime - (Date.now() - startedAt);
      if (remainingTime > 0) await new Promise((resolve) => window.setTimeout(resolve, remainingTime));
      if (cancelled) return;

      window.clearInterval(progressTimer);
      setStartupProgress(100);
      await new Promise((resolve) => window.setTimeout(resolve, reducedMotion ? 850 : 1200));
      if (cancelled) return;
      setStartupLogoFlash(true);
      await new Promise((resolve) => window.setTimeout(resolve, reducedMotion ? 500 : 720));
      if (cancelled) return;
      setStartupLogoFlash(false);
      setStartupReady(true);
      await new Promise((resolve) => window.setTimeout(resolve, reducedMotion ? 650 : 900));
      if (cancelled) return;
      setStartupExiting(true);
      await new Promise((resolve) => window.setTimeout(resolve, reducedMotion ? 320 : 520));
      if (cancelled) return;
      setStartupCurtain(true);
      await new Promise((resolve) => window.setTimeout(resolve, reducedMotion ? 340 : 620));
      if (cancelled) return;
      if (!result.ok) {
        setError(result.error);
        setScreen("unlock");
      } else {
        if (result.value === "Absent") setScreen("create");
        else setScreen("unlock");
        if (result.value === "Incomplete") setError("Vault data is corrupted or incomplete.");
      }
      await new Promise((resolve) => window.setTimeout(resolve, reducedMotion ? 60 : 90));
      if (!cancelled) setStartupCurtain(false);
    })();

    return () => {
      cancelled = true;
      window.clearInterval(progressTimer);
    };
  }, []);

  const handleCreate = async (password: string, confirm: string) => {
    clearError();
    if (!password || !confirm) return setError("Password and confirmation are required");
    if (password !== confirm) return setError("Passwords do not match");
    setLoading(true);
    try {
      const result = await createVault(password);
      if (result.ok) setScreen("unlock"); else setError(result.error);
    } finally { setLoading(false); }
  };

  const handleUnlock = async (password: string) => {
    clearError();
    if (!password) return setError("Password is required");
    setLoading(true);
    try {
      const result = await unlockVault(password);
      if (result.ok) {
        try {
          await hydrateVaultStores();
          enableVaultPersistence(setError);
          setScreen("app");
        } catch (e) {
          await lockVault();
          clearVaultStores();
          setError(e instanceof Error ? e.message : "Could not load vault data.");
        }
      }
      else {
        const msg = result.error.toLowerCase();
        if (msg.includes("invalid password") || msg.includes("authentication")) setError("COULD NOT UNLOCK VAULT");
        else if (msg.includes("no vault") || msg.includes("absent")) setScreen("create");
        else setError(result.error);
      }
    } finally { setLoading(false); }
  };

  const locking = useRef(false);
  const handleLock = useCallback(async () => {
    if (locking.current) return false;
    locking.current = true;
    clearError();
    setLoading(true);
    try {
      await flushVaultSave();
      const result = await lockVault();
      if (!result.ok) {
        setError(result.error);
        return false;
      }
      disableVaultPersistence();
      clearVaultStores();
      window.history.replaceState(null, "", "#/dashboard");
      setScreen("unlock");
      return true;
    } catch (e) {
      setError(e instanceof Error ? `Vault save failed. The vault stayed unlocked: ${e.message}` : "Vault save failed. The vault stayed unlocked.");
      return false;
    } finally {
      locking.current = false;
      setLoading(false);
    }
  }, [clearError]);

  useEffect(() => {
    if (screen !== "app") return;
    let cancelled = false;
    let unlisten: (() => void) | undefined;
    const protectClose = async () => {
      const { isTauri } = await import("@tauri-apps/api/core");
      if (cancelled || !isTauri()) return;
      const { getCurrentWindow } = await import("@tauri-apps/api/window");
      if (cancelled) return;
      unlisten = await getCurrentWindow().onCloseRequested(async (event) => {
        if (!(await handleLock())) event.preventDefault();
      });
      if (cancelled) unlisten();
    };
    void protectClose().catch(() => {
      if (!cancelled) setError("Automatic saving on close is unavailable. Lock the vault before closing.");
    });
    return () => { cancelled = true; unlisten?.(); };
  }, [screen, handleLock]);

  if (screen === "loading") {
    return <><StartupScreen progress={startupProgress} statusChecked={startupStatusChecked} statusOkay={startupStatusOkay} logoFlash={startupLogoFlash} ready={startupReady} exiting={startupExiting} /><div aria-hidden="true" className={`boot-curtain fixed inset-0 z-[100] bg-black ${startupCurtain ? "boot-curtain-visible" : ""}`} /></>;
  }
  if (screen === "create") return <><CreateScreen onCreate={handleCreate} loading={loading} error={error} clearError={clearError} /><div aria-hidden="true" className={`boot-curtain fixed inset-0 z-[100] bg-black ${startupCurtain ? "boot-curtain-visible" : ""}`} /></>;
  if (screen === "unlock") return <><UnlockScreen onUnlock={handleUnlock} loading={loading} error={error} clearError={clearError} defaultPassword={defaultPassword} /><div aria-hidden="true" className={`boot-curtain fixed inset-0 z-[100] bg-black ${startupCurtain ? "boot-curtain-visible" : ""}`} /></>;

  return (
    <VaultSessionContext.Provider value={{ isUnlocked: true, loading, error, lock: async () => { await handleLock(); }, clearError }}>
      <HashRouter>
        <AppRoutes />
      </HashRouter>
    </VaultSessionContext.Provider>
  );
}
