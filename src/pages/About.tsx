import { useState } from "react";
import { invoke, isTauri } from "@tauri-apps/api/core";
import { ServiceMark } from "../components/credentials/ServiceMark";
import { ArrowRight, ChevronRight, Info, Scale, ShieldCheck, Sparkles, LockKeyhole, Monitor } from "lucide-react";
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

const contacts = [
  { title: "GitHub", destination: "repository", address: "github.com/Shimizu019/Cova-vault-windows", action: "View repository" },
  { title: "Gmail", destination: "email", address: "benjugarcai01@gmail.com", action: "Email developer" },
  { title: "Facebook", destination: null, address: "Profile link pending", action: null },
];

function Community() {
  const [error, setError] = useState("");
  return <section aria-labelledby="community" className="mt-7">
    <h2 id="community" className="mb-4 text-sm font-semibold text-cova-textSecondary">Developer &amp; Community</h2>
    <div className="flex flex-wrap gap-3">
      {contacts.map(({ title, destination, address, action }) => {
        const style = "flex min-w-0 flex-1 basis-64 items-start gap-3 rounded-xl border border-cova-border bg-cova-surface p-4";
        const content = <>
          <ServiceMark name={title} website="" className={title === "GitHub" ? "h-10 w-10 !bg-slate-900" : "h-10 w-10"}/>
          <span className="flex min-w-0 flex-col self-stretch">
            <span className="block text-sm font-semibold">{title}</span>
            <span className="mt-1 block text-xs text-cova-textSecondary [overflow-wrap:anywhere]">{address}</span>
            {action && <span className="mt-auto flex items-center gap-1 pt-2 text-xs font-medium text-cova-accent">{action}<ArrowRight size={14}/></span>}
          </span>
        </>;
        if (!destination) return <div key={title} className={style}>{content}</div>;
        return <a key={title} className={style + " transition-colors hover:border-cova-accent hover:bg-cova-surfaceHover focus-visible:outline-cova-accent"}
          href={destination === "email" ? `mailto:${address}` : `https://${address}`} target="_blank" rel="noopener noreferrer"
          onClick={event => {
            if (!isTauri()) return;
            event.preventDefault();
            setError("");
            void invoke("open_community_link", { destination }).catch(() =>
              setError(`Couldn’t open ${title}. Copy the address above and open it manually.`));
          }}>{content}</a>;
      })}
    </div>
    {error && <p role="alert" className="mt-3 text-sm">{error}</p>}
  </section>;
}

export function About() {
  return <section className="mx-auto w-full max-w-[1160px] px-4 py-5 sm:px-6 xl:px-10">
    <div className="mx-auto max-w-[720px] space-y-4">
      <header className="border-b border-cova-border pb-5 text-center">
        <img src="/brand/CovaLogo.png" alt="Cova Vault logo" className="mx-auto h-14 w-auto select-none" draggable={false}/>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight">About Cova Vault</h1>
        <p className="mt-1 text-sm text-cova-textSecondary">Your secure local vault</p>
      </header>

      <dl className="grid gap-3 px-1 py-2 text-sm md:grid-cols-3">
        <div>
          <dt className="flex items-center gap-2 text-xs text-cova-textMuted"><Info size={14}/> Version</dt>
          <dd className="mt-1.5 font-semibold">Cova Vault v{version}</dd>
        </div>
        <div>
          <dt className="flex items-center gap-2 text-xs text-cova-textMuted"><LockKeyhole size={14}/> Storage</dt>
          <dd className="mt-1.5 font-semibold">Local · AES-256-GCM</dd>
        </div>
        <div>
          <dt className="flex items-center gap-2 text-xs text-cova-textMuted"><Monitor size={14}/> Platform</dt>
          <dd className="mt-1.5 font-semibold">Windows desktop</dd>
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
    </div>
    <Community/>
    <footer className="mt-4 text-center text-xs text-cova-textSecondary">Cova Vault · v{version}</footer>
  </section>;
}
