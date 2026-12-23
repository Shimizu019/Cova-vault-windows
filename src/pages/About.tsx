import { ChevronRight, Info, Scale, ShieldCheck, Sparkles, LockKeyhole, Monitor } from "lucide-react";
import { version } from "../../package.json";

const details = [
  {
    icon: Sparkles,
    title: "What’s new",
    description: "Recent improvements to Cova Vault",
    content: <ul className="list-disc space-y-1.5 pl-4">
      <li>Preview a day in Schedule and add reminders without creating a task.</li>
      <li>Start a new entry directly from Quick Add on the dashboard.</li>
      <li>Adjust the generator and see the new password, passphrase or PIN immediately.</li>
    </ul>,
  },
  {
    icon: Scale,
    title: "Open source licenses",
    description: "Libraries used in the Windows interface",
    content: <dl className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-5 gap-y-2">
      <dt>React, React Router, Zustand, clsx and Tailwind Merge</dt><dd>MIT</dd>
      <dt>Tauri API</dt><dd>Apache-2.0 or MIT</dd>
      <dt>Lucide React</dt><dd>ISC</dd>
      <dt>Simple Icons</dt><dd>CC0-1.0</dd>
    </dl>,
  },
  {
    icon: ShieldCheck,
    title: "Privacy and security",
    description: "How your vault is stored on this device",
    content: <p>Your vault is encrypted on this computer. Lock the vault when you step away.
      Keep your master password somewhere safe. Cova Vault cannot recover it for you.</p>,
  },
];

export function About() {
  return <section className="mx-auto max-w-3xl space-y-4 p-4 sm:p-5 lg:p-6">
    <header className="border-b border-cova-border pb-5 text-center">
      <img src="/brand/CovaLogo.png" alt="Cova Vault logo" className="mx-auto h-14 w-auto select-none xl:h-16" draggable={false}/>
      <h1 className="mt-1 text-2xl font-semibold tracking-tight">About Cova Vault</h1>
      <p className="mt-1 text-sm text-cova-textSecondary">Your secure local vault</p>
    </header>

    <dl className="grid gap-3 px-1 py-2 text-sm sm:grid-cols-3">
      <div>
        <dt className="flex items-center gap-2 text-xs text-cova-textMuted"><Info size={14}/> Version</dt>
        <dd className="mt-1.5 font-medium">Cova Vault v{version}</dd>
      </div>
      <div>
        <dt className="flex items-center gap-2 text-xs text-cova-textMuted"><LockKeyhole size={14}/> Storage</dt>
        <dd className="mt-1.5 font-medium">Local · AES-256-GCM</dd>
      </div>
      <div>
        <dt className="flex items-center gap-2 text-xs text-cova-textMuted"><Monitor size={14}/> Platform</dt>
        <dd className="mt-1.5 font-medium">Windows desktop</dd>
      </div>
    </dl>

    <div className="divide-y divide-cova-border overflow-hidden rounded-2xl border border-cova-border bg-cova-surface">
      {details.map(({ icon: Icon, title, description, content }) => (
        <details key={title} className="group" name="about-cova">
          <summary className="flex cursor-pointer list-none items-center gap-3 px-4 py-3.5 transition-colors hover:bg-cova-surfaceHover focus-visible:outline focus-visible:-outline-offset-2 focus-visible:outline-cova-accent">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-cova-primary/30 bg-cova-primary/15 text-cova-accent"><Icon size={19}/></span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold">{title}</span>
              <span className="mt-1 block text-xs text-cova-textMuted">{description}</span>
            </span>
            <ChevronRight size={18} className="text-cova-textMuted transition-transform group-open:rotate-90"/>
          </summary>
          <div className="px-5 pb-4 text-sm leading-relaxed text-cova-textSecondary sm:pl-[68px]">{content}</div>
        </details>
      ))}
    </div>
    <footer className="text-center text-xs text-cova-textMuted">Cova Vault · v{version}</footer>
  </section>;
}

