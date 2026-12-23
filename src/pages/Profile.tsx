import { useState, type FormEvent } from "react";
import { Check, SquarePen } from "lucide-react";
import { Avatar } from "@/components/Appearance";
import { PasswordForm } from "@/components/PasswordForm";
import { avatars, accents, defaults, fonts, sizes, type Appearance } from "@/lib/appearance";
import { useSettingsStore, useUIStore } from "@/store";
import { flushVaultSave } from "@/store/vaultPayload";

function ThemePreview({ light }: { light: boolean }) {
  return <span aria-hidden="true" className={`mb-2 block overflow-hidden rounded-lg border border-slate-500/35 ${light ? "bg-slate-50 text-slate-300" : "bg-[#10121b] text-[#303649]"}`}>
    <span className="flex items-center gap-1 border-b border-current p-2">
      <i className="h-1.5 w-1.5 rounded-full bg-red-400"/><i className="h-1.5 w-1.5 rounded-full bg-amber-400"/><i className="h-1.5 w-1.5 rounded-full bg-green-500"/>
      <i className="mx-auto h-1.5 w-1/4 rounded bg-current"/><i className={`h-2 w-4 rounded-full ${light ? "bg-current" : "bg-cova-primary"}`}/>
    </span>
    <span className="grid grid-cols-3">
      <span className="space-y-1.5 border-r border-current py-2 pr-1">
        <i className="block h-3 rounded-r bg-cova-primary/25"/>
        {[1,2,3].map(i => <i key={i} className="ml-2 block h-1 w-1/2 rounded bg-current"/>)}
      </span>
      <span className="col-span-2 m-2 space-y-1 rounded border border-current p-2">
        <i className="block h-2 w-2/3 rounded bg-current"/><i className="block h-1 rounded bg-current"/><i className="block h-1 w-1/2 rounded bg-current"/>
      </span>
    </span>
  </span>;
}

const switches = [
  ["compact", "Compact navigation sidebar"],
  ["badges", "Show status badges in lists"],
  ["contrast", "High-contrast text enhancement"],
] as const;

function AppearancePanel({ value, change }: { value: Appearance; change: (patch: Partial<Appearance>) => void }) {
  return <section className="card min-w-0 space-y-5 p-5 sm:p-6">
    <div><h2 className="text-lg font-semibold">Themes &amp; Appearance</h2>
      <p className="text-sm text-cova-textMuted">Customize your workspace.</p></div>
    <fieldset><legend className="mb-2 text-sm font-semibold">Theme Mode</legend>
      <div className="grid grid-cols-2 gap-3">
        {(["dark","light"] as const).map(theme => <button key={theme} type="button" className="profile-choice p-3 text-sm"
          aria-pressed={value.theme === theme} onClick={() => change({ theme })}>
          <ThemePreview light={theme === "light"}/>{theme === "dark" ? "Dark Mode" : "Light Mode"}
        </button>)}
      </div>
    </fieldset>
    <fieldset><legend className="mb-2 text-sm font-semibold">Accent Color</legend>
      <div className="flex flex-wrap justify-between gap-2">
        {(Object.keys(accents) as Appearance["accent"][]).map(accent =>
          <button type="button" className="flex min-h-7 items-center gap-1.5 text-sm" key={accent}
            aria-pressed={value.accent === accent} onClick={() => change({ accent })}>
            <span className="grid h-4 w-4 place-items-center rounded-full text-white" style={{ background: `rgb(${accents[accent]})` }}>
              {value.accent === accent && <Check size={13} strokeWidth={3}/>}
            </span>{accent}
          </button>)}
      </div>
    </fieldset>
    <fieldset><legend className="mb-2 text-sm font-semibold">Interface Font</legend>
      <div className="flex flex-wrap gap-2">{fonts.map(font =>
        <button key={font} type="button" className="profile-choice px-2 py-1.5 text-sm" style={{ fontFamily: font }}
          aria-pressed={value.font === font} onClick={() => change({ font })}>{font === "Inter" ? "Inter (Default)" : font}</button>)}</div>
    </fieldset>
    <label className="block text-sm font-semibold">Font Size
      <input className="mt-2 block w-full cursor-pointer accent-cova-primary" type="range" min="0" max="3"
        value={value.size} aria-valuetext={sizes[value.size]} onChange={e => change({ size: e.target.valueAsNumber })}/>
      <span aria-hidden="true" className="mt-1 grid grid-cols-[1fr_2fr_2fr_1fr] text-xs font-normal text-cova-textMuted">
        {sizes.map((size,i) => <span className={"text-center first:text-left last:text-right " + (value.size === i ? "text-cova-text" : "")} key={size}>{size}</span>)}
      </span>
    </label>
    <fieldset className="space-y-2"><legend className="mb-2 text-sm font-semibold">Display Options</legend>
      {switches.map(([key,label]) => <button key={key} type="button" role="switch" aria-checked={value[key]}
        className="flex min-h-8 w-full items-center justify-between gap-4 text-left text-sm" onClick={() => change({ [key]: !value[key] })}>
        {label}<span className={`w-9 shrink-0 rounded-full p-0.5 ${value[key] ? "bg-cova-primary" : "bg-cova-borderStrong"}`}>
          <i className={`block h-4 w-4 rounded-full bg-white motion-safe:transition-transform ${value[key] ? "translate-x-4" : ""}`}/>
        </span>
      </button>)}
    </fieldset>
  </section>;
}

export function Profile() {
  const { user, updateUser } = useSettingsStore();
  const toast = useUIStore(s => s.addToast);
  const [name,setName] = useState(user.displayName);
  const [email,setEmail] = useState(user.email);
  const [appearance,setAppearance] = useState({ ...defaults, ...user.appearance });
  const [saving,setSaving] = useState(false);
  const [error,setError] = useState("");
  const change = (patch: Partial<Appearance>) => setAppearance(prev => ({ ...prev, ...patch }));

  async function save(event: FormEvent) {
    event.preventDefault();
    if (saving) return;
    if (!name.trim()) return setError("Enter a display name.");
    setSaving(true);
    setError("");
    try {
      updateUser({ displayName: name.trim(), email: email.trim(), appearance });
      await flushVaultSave();
      toast("Profile and appearance saved.", "success");
    } catch {
      updateUser(user);
      setError("Could not save your profile. Check local storage and try again.");
    } finally {
      setSaving(false);
    }
  }

  return <section className="profile-layout mx-auto max-w-[1440px] space-y-5 p-4 sm:p-6">
    <header className="flex flex-wrap items-center gap-3">
      <h1 className="text-2xl font-bold tracking-tight">Profile &amp; Appearance</h1>
      <span className="rounded-full bg-cova-success/10 px-3 py-1 text-xs text-cova-success">Personalization</span>
      <button form="profile" className="btn-primary ml-auto" disabled={saving}>{saving ? "Saving..." : "Save Changes"}</button>
    </header>
    {error && <p role="alert" className="text-sm text-cova-danger">{error}</p>}
    <div className="profile-columns grid items-start gap-4">
      <div className="min-w-0 space-y-4">
        <form id="profile" className="card p-5 sm:p-6" onSubmit={save}>
          <fieldset disabled={saving} className="min-w-0 space-y-5">
            <div><h2 className="text-lg font-semibold">Chibi Profile Avatar</h2>
              <p className="text-sm text-cova-textMuted">Choose a character for your profile.</p></div>
            <div className="flex items-center gap-4">
              <button type="button" className="relative shrink-0 rounded-full ring-2 ring-cova-primary" aria-label="Choose your avatar"
                onClick={() => document.getElementById("avatar-" + appearance.avatar)?.focus()}>
                <Avatar index={appearance.avatar} className="h-16 w-16 rounded-full"/>
                <span className="absolute bottom-0 right-0 rounded-full bg-cova-elevated p-1.5"><SquarePen size={13}/></span>
              </button>
              <div className="min-w-0"><p className="truncate text-xl font-semibold">{name}</p><p className="truncate text-sm text-cova-textMuted">{email}</p></div>
            </div>
            <fieldset><legend className="mb-2 text-xs font-semibold uppercase tracking-wide text-cova-textMuted">Choose your avatar</legend>
              <div className="grid grid-cols-6 gap-1.5 sm:gap-2">{avatars.map((avatar,index) =>
                <button key={avatar} id={"avatar-"+index} className="profile-choice min-w-0 overflow-hidden p-0.5" type="button"
                  aria-label={avatar} title={avatar} aria-pressed={appearance.avatar === index} onClick={() => change({ avatar: index })}>
                  <Avatar index={index} className="aspect-square w-full rounded-md"/>
                </button>)}</div>
            </fieldset>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="text-sm text-cova-textSecondary">Display Name<input className="input mt-1 text-cova-text" required value={name} onChange={e => setName(e.target.value)}/></label>
              <label className="text-sm text-cova-textSecondary">Local Vault ID<input type="email" className="input mt-1 text-cova-text" value={email} onChange={e => setEmail(e.target.value)}/></label>
            </div>
          </fieldset>
        </form>
        <PasswordForm/>
      </div>
      <fieldset disabled={saving} className="min-w-0"><AppearancePanel value={appearance} change={change}/></fieldset>
    </div>
  </section>;
}
