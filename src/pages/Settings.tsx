import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { Check, Download, FolderOpen, LockKeyhole, Upload } from "lucide-react";
import { PasswordForm } from "@/components/PasswordForm";
import { Dialog } from "@/components/ui/Dialog";
import { useVault } from "@/context/VaultSessionContext";
import { backups, choosePath, frequencies, restoreBackup, type BackupPolicy, type BackupStatus } from "@/api/backups";
import { disableVaultPersistence, flushVaultSave } from "@/store/vaultPayload";
import { useUIStore } from "@/store";

const sections = ["General", "Security & Lock", "Backup & Storage", "Activity & Audit", "About & Updates"];
const kinds = { scheduled: "Scheduled", activity: "On activity", manual: "Manual", recovery: "Before restore" };
const date = (time: number) => new Date(time).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
const size = (bytes: number) => bytes < 1024 ? bytes + " B" : bytes < 1048576
  ? (bytes / 1024).toFixed(1) + " KB" : (bytes / 1048576).toFixed(1) + " MB";
const message = (error: unknown) => typeof error === "string" ? error : "Could not complete the backup action. Check the folder and try again.";

function Toggle({ label, checked, change }: { label: string; checked: boolean; change: () => void }) {
  return <button type="button" role="switch" aria-checked={checked} aria-label={label} onClick={change}
    className={`w-10 shrink-0 rounded-full p-0.5 ${checked ? "bg-cova-primary" : "bg-cova-borderStrong"}`}>
    <span className={`block h-5 w-5 rounded-full bg-white motion-safe:transition-transform ${checked ? "translate-x-4" : ""}`}/>
  </button>;
}

function Card({ title, children, action }: { title: string; children: ReactNode; action?: ReactNode }) {
  return <section className="card min-w-0 p-4 xl:p-5">
    <div className="flex items-center justify-between gap-3"><h2 className="text-lg font-semibold">{title}</h2>{action}</div>
    {children}
  </section>;
}

function Health({ status, open }: { status: BackupStatus; open: () => void }) {
  const { policy, count, bytes, recent, last, next, warning } = status;
  const rows = [
    ["Auto-backup status", !policy.enabled ? "Off" : warning ? "Needs attention" : "Active · Scheduled"],
    ["Last automatic backup", last ? date(last) : "None yet"],
    ["Next scheduled backup", !policy.enabled ? "Off" : next && next > Date.now() ? date(next) : "Due now"],
    ["Total saved backups", `${count} ${count === 1 ? "file" : "files"} (${size(bytes)})`],
  ];
  return <div className="min-w-0 space-y-4">
    <Card title="Backup Health & Status">
      <dl className="mb-4 mt-3 divide-y divide-cova-border">
        {rows.map(([label,value]) => <div key={label} className="flex flex-wrap justify-between gap-2 py-3">
          <dt className="text-cova-textMuted">{label}</dt>
          <dd className="flex items-center gap-2 tabular-nums">
            {label === "Auto-backup status" && <span aria-hidden="true" className={`h-2 w-2 rounded-full ${!policy.enabled ? "bg-cova-textMuted" : warning ? "bg-cova-warning" : "bg-cova-success"}`}/>}
            {value}
          </dd>
        </div>)}
      </dl>
      {warning && <p role="alert" className="mb-3 text-cova-warning">{warning}</p>}
      <button type="button" className="btn-secondary" onClick={open}><FolderOpen size={16}/>Open Backup Folder</button>
    </Card>
    <Card title="Recent Backups Log">
      {!recent.length && <p className="mt-4 text-cova-textMuted">No backups recorded in this folder yet. Create a backup or enable automatic backups.</p>}
      <ul className="mt-3 divide-y divide-cova-border">
        {recent.map(file => <li key={file.name} className="flex flex-wrap items-center gap-3 py-3">
          <div className="min-w-0 flex-1 basis-40"><p className="truncate" title={file.name}>{file.name}</p>
            <p className="mt-1 text-xs text-cova-textMuted">{date(file.time)} · {size(file.size)}</p></div>
          <span className="list-status rounded-full border border-cova-borderStrong px-2 py-1 text-xs">{kinds[file.kind]}</span>
          <span className="flex items-center gap-1 text-cova-success"><Check size={15}/>Saved</span>
        </li>)}
      </ul>
    </Card>
  </div>;
}

export function Settings() {
  const [section,setSection] = useState(2);
  const [status,setStatus] = useState<BackupStatus>();
  const [draft,setDraft] = useState<BackupPolicy>();
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState("");
  const [refreshError, setRefreshError] = useState("");
  const [retry, setRetry] = useState(0);
  const [dialog,setDialog] = useState<"manual" | "restore" | null>(null);
  const [file,setFile] = useState("");
  const { lock } = useVault();
  const toast = useUIStore(s => s.addToast);

  useEffect(() => {
    if (busy || section !== 2) return;
    let active = true;
    async function refresh() {
      try {
        const data = await backups({ action: "status" });
        if (active) {
          setRefreshError("");
          setStatus(data);
          setDraft(current => current ?? data.policy);
        }
      } catch (e) { if (active) setRefreshError(message(e)); }
    }
    void refresh();
    const timer = window.setInterval(refresh, 30000);
    return () => { active = false; window.clearInterval(timer); };
  }, [busy, section, retry]);

  async function run(task: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    setError("");
    try { await task(); } catch (e) { setError(message(e)); }
    finally { setBusy(false); }
  }

  function confirm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const password = String(fields.get("password"));
    const archive = String(fields.get("archive") || password);
    void run(async () => {
      await flushVaultSave();
      if (dialog === "restore") {
        await restoreBackup(password,archive);
        disableVaultPersistence();
        await lock();
      } else {
        setStatus(await backups({ action: "manual", password }));
        toast("Encrypted backup saved.", "success");
      }
      setDialog(null);
    });
  }

  const dirty = JSON.stringify(draft) !== JSON.stringify(status?.policy);
  const patch = (values: Partial<BackupPolicy>) => setDraft(current => current && ({ ...current, ...values }));
  const label = "mb-2 block text-xs font-semibold uppercase tracking-wide text-cova-textMuted";
  const hint = "mt-1 text-xs leading-relaxed text-cova-textMuted";

  return <section className="mx-auto max-w-[1440px] space-y-5 p-4 text-sm sm:p-6">
    <header className="flex flex-wrap items-center gap-3">
      <h1 className="text-2xl font-bold tracking-tight">Settings</h1>
      <span className="rounded-full bg-cova-success/10 px-3 py-1 text-xs text-cova-success">{sections[section]}</span>
      {section === 2 && <div className="ml-auto flex flex-wrap items-center gap-2">
        {dirty && status && <button type="button" className="btn-secondary" disabled={busy}
          onClick={() => { setDraft(status.policy); setError(""); }}>Discard changes</button>}
        <button className="btn-primary" form="backup-policy" disabled={!dirty || busy}>Save Settings</button>
      </div>}
    </header>
    <nav aria-label="Settings sections" className="flex flex-wrap border-b border-cova-border">
      {sections.map((name,i) => <button key={name} disabled={busy} aria-current={section === i ? "page" : undefined}
        className={`border-b-2 px-3 py-2.5 ${section === i ? "border-cova-primary font-semibold text-cova-accent" : "border-transparent text-cova-textMuted hover:text-cova-text"}`}
        onClick={() => { setSection(i); setError(""); }}>{name}</button>)}
    </nav>
    {error && !dialog && <p role="alert" className="text-cova-danger">{error}</p>}
    {section === 2 && refreshError && !error && !dialog && <p role="alert" className="text-cova-danger">{refreshError}</p>}
    {section === 0 && <Card title="General"><p className="my-3 text-cova-textMuted">Your profile and appearance are saved in the encrypted vault.</p><Link className="btn-secondary" to="/profile">Profile &amp; Appearance</Link></Card>}
    {section === 1 && <div className="max-w-xl space-y-4"><PasswordForm/><button className="btn-secondary" onClick={lock}><LockKeyhole size={16}/>Lock vault</button></div>}
    {section === 3 && <Link className="btn-secondary" to="/activity">Open activity log</Link>}
    {section === 4 && <Link className="btn-secondary" to="/about">About Cova Vault and release notes</Link>}
    {section === 2 && (!draft || !status ? refreshError ? <button className="btn-secondary" onClick={() => {
      setRefreshError("");
      setRetry(value => value + 1);
    }}>Retry</button> : <p role="status">Loading backup settings…</p> :
      <fieldset disabled={busy} className="grid min-w-0 items-start gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-4">
          <form id="backup-policy" onSubmit={event => {
            event.preventDefault();
            if (!dirty) return;
            void run(async () => {
              await flushVaultSave();
              const data = await backups({ action: "configure", policy: draft });
              setDraft(data.policy); setStatus(data);
              toast(data.warning ? "Settings saved. Check the backup warning." : "Backup settings saved.", data.warning ? "info" : "success");
            });
          }}>
            <Card title="Automatic Backups" action={<Toggle label="Automatic backups" checked={draft.enabled} change={() => patch({ enabled: !draft.enabled })}/>}>
              <p className="mt-1 text-cova-textMuted">Runs while the vault is unlocked. Missed backups run on the next unlock.</p>
              <fieldset className="mt-5 min-w-0"><legend className={label}>Backup frequency</legend>
                <div className="flex flex-wrap gap-2">{frequencies.map(f => <button type="button" key={f} className="profile-choice flex flex-1 items-center justify-center gap-1 whitespace-nowrap px-2 py-2"
                  aria-pressed={draft.frequency === f} onClick={() => patch({ frequency: f })}>{draft.frequency === f && <Check size={15} className="text-cova-accent"/>}{f}</button>)}</div>
              </fieldset>
              <h3 className={label + " mt-5"}>Activity-based trigger</h3>
              <div className="flex items-start gap-3 rounded-xl border border-cova-borderStrong bg-cova-elevated p-3">
                <Toggle label="Back up after changes" checked={draft.activity} change={() => patch({ activity: !draft.activity })}/>
                <div>Back up after each saved change<p className={hint}>When automatic backups are on, each saved change restarts the backup interval.</p></div>
              </div>
              <h3 className={label + " mt-5"}>Backup destination</h3>
              <label htmlFor="backup-folder">Local backup directory</label>
              <div className="mt-1 flex gap-2"><input id="backup-folder" className="input min-w-0" readOnly title={draft.directory} value={draft.directory}/>
                <button type="button" className="btn-secondary" onClick={() => void run(async () => { const directory = await choosePath(true); if (directory) patch({ directory }); })}>Browse…</button></div>
              <p className={hint}>Changing folders starts a new log. Existing files stay in the previous folder.</p>
              <h3 className={label + " mt-5"}>Retention policy</h3>
              <label className="flex flex-wrap items-center gap-2">Keep last<input type="number" className="input w-24" min="1" max="365" required
                value={draft.keep || ""} onChange={e => patch({ keep: Number(e.target.value) })}/>automatic backups</label>
              <p className={hint}>Older automatic copies are removed after a new backup. Manual and recovery copies are kept.</p>
            </Card>
          </form>
          <Card title="Manual Actions">
            <div className="mt-4 flex flex-wrap gap-2">
              <button disabled={dirty} className="btn-secondary" onClick={() => { setError(""); setDialog("manual"); }}><Download size={16}/>Create Backup Now (.cova)</button>
              <button disabled={dirty} className="btn-secondary" onClick={() => void run(async () => {
                const selected = await choosePath(false);
                if (selected) { setFile(selected); setDialog("restore"); }
              })}><Upload size={16}/>Restore from Backup File</button>
            </div>
            {dirty && <p className={hint}>Save or discard changes before creating or restoring a backup.</p>}
            <p className="mt-4 flex items-start gap-2 text-cova-textSecondary"><LockKeyhole className="shrink-0" size={16}/>Backups always require the master password used when they were created.</p>
          </Card>
        </div>
        <Health status={status} open={() => void run(async () => setStatus(await backups({ action: "open" })))}/>
      </fieldset>)}
    <Dialog open={!!dialog} title={dialog === "restore" ? "Replace current vault records?" : "Create encrypted backup"}
      onClose={() => { if (!busy) { setDialog(null); setError(""); } }}>
      {dialog && <form onSubmit={confirm} className="space-y-4">
        {dialog === "restore" && <><p className="break-all text-sm">{file}</p>
          <p className="text-sm">A recovery copy will be saved first. Restoring replaces all current records and locks the vault. Unlock with your current password.</p></>}
        <label className="block text-sm">Current master password<input className="input mt-1" name="password" type="password" autoComplete="current-password" required disabled={busy}/></label>
        {dialog === "restore" && <label className="block text-sm">Backup password (if different)<input className="input mt-1" name="archive" type="password" autoComplete="off" disabled={busy}/></label>}
        {error && <p role="alert" className="text-sm text-cova-danger">{error}</p>}
        <div className="flex justify-end gap-2"><button type="button" disabled={busy} className="btn-secondary" onClick={() => { setError(""); setDialog(null); }}>Cancel</button>
          <button disabled={busy} className="btn-primary">{busy ? "Working…" : dialog === "restore" ? "Replace records and lock" : "Create backup"}</button></div>
      </form>}
    </Dialog>
  </section>;
}
