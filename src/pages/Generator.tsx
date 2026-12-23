import { useRef, useState, type CSSProperties } from "react";
import { Copy, KeyRound, RefreshCw } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useUIStore } from "@/store";

type Mode = "random" | "passphrase" | "pin";
type Options = { uppercase: boolean; lowercase: boolean; numbers: boolean; symbols: boolean; excludeAmbiguous: boolean };
type RecentPassword = { id: string; value: string; createdAt: number };
const defaultOptions: Options = { uppercase: true, lowercase: true, numbers: true, symbols: true, excludeAmbiguous: true };
const strengthLabels = ["Very weak", "Weak", "Fair", "Strong", "Very strong"];
const strengthColors = ["bg-cova-danger", "bg-cova-danger", "bg-cova-warning", "bg-cova-success", "bg-emerald-400"];
const phraseWords = ["amber", "anchor", "apricot", "bamboo", "beacon", "birch", "bluebird", "canyon", "cedar", "cinder", "cobalt", "comet", "coral", "cosmos", "cricket", "dawn", "delta", "ember", "falcon", "fern", "fjord", "forest", "frost", "galaxy", "garden", "glacier", "harbor", "hazel", "island", "jasmine", "juniper", "lantern", "maple", "meadow", "meteor", "moonlight", "moss", "nebula", "oasis", "ocean", "olive", "orchid", "otter", "pebble", "planet", "plum", "prairie", "quartz", "raven", "river", "rocket", "saffron", "shadow", "silver", "solstice", "sparrow", "spruce", "summit", "thunder", "violet", "willow", "winter", "zephyr"];
const characterSets = {
  uppercase: { safe: "ABCDEFGHJKLMNPQRSTUVWXYZ", all: "ABCDEFGHIJKLMNOPQRSTUVWXYZ" },
  lowercase: { safe: "abcdefghjkmnpqrstuvwxyz", all: "abcdefghijklmnopqrstuvwxyz" },
  numbers: { safe: "23456789", all: "0123456789" },
  symbols: { safe: "!@#$%^&*()-_=+[]{}?", all: "!@#$%^&*()-_=+[]{}?" },
};
function randomIndex(max: number): number {
  const ceiling = Math.floor(256 / max) * max;
  const bytes = new Uint8Array(1);
  do { crypto.getRandomValues(bytes); } while (bytes[0] >= ceiling);
  return bytes[0] % max;
}
function createPassword(length: number, options: Options, mode: Mode): string {
  if (mode === "pin") {
    const digits = "0123456789";
    return Array.from({ length }, () => digits[randomIndex(digits.length)]).join("");
  }
  if (mode === "passphrase") {
    return Array.from({ length }, () => phraseWords[randomIndex(phraseWords.length)]).join("-");
  }
  const enabled = enabledSets(options);
  if (!enabled.length || length < enabled.length) return "";
  const all = enabled.join("");
  const result = enabled.map((chars) => chars[randomIndex(chars.length)]);
  while (result.length < length) result.push(all[randomIndex(all.length)]);
  for (let index = result.length - 1; index > 0; index--) {
    const swap = randomIndex(index + 1);
    [result[index], result[swap]] = [result[swap], result[index]];
  }
  return result.join("");
}
function enabledSets(options: Options) {
  return Object.entries(characterSets)
    .filter(([key]) => options[key as keyof typeof characterSets])
    .map(([, set]) => options.excludeAmbiguous ? set.safe : set.all);
}

function rateStrength(length: number, options: Options, mode: Mode): number {
  // Estimate from the choices per word, digit or character.
  const sets = enabledSets(options);
  const choices = mode === "pin" ? 10 : mode === "passphrase" ? phraseWords.length : sets.join("").length;
  const bits = mode === "random"
    ? sets.reduce((sum, set) => sum + Math.log2(set.length), (length - sets.length) * Math.log2(choices))
    : length * Math.log2(choices);
  return bits >= 100 ? 5 : bits >= 64 ? 4 : bits >= 40 ? 3 : bits >= 20 ? 2 : 1;
}
function timeLabel(timestamp: number): string {
  const date = new Date(timestamp);
  return date.toDateString() === new Date().toDateString()
    ? date.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })
    : date.toLocaleDateString([], { month: "short", day: "numeric" });
}

const modes = {
  random: { label: "Random Password", title: "Password length", ticks: [6, 20, 32, 48, 64] },
  passphrase: { label: "Passphrase", title: "Word count", ticks: [3, 5, 7, 10, 12] },
  pin: { label: "PIN", title: "PIN length", ticks: [4, 6, 8, 12, 16, 24, 32] },
};
const choices = [
  { key: "uppercase", label: "Uppercase (A–Z)" },
  { key: "lowercase", label: "Lowercase (a–z)" },
  { key: "numbers", label: "Numbers (0–9)" },
  { key: "symbols", label: "Symbols (!@#$)" },
  { key: "excludeAmbiguous", label: "Exclude ambiguous characters (i, l, I, o, O, 1, 0)" },
] as const;

function generate(mode: Mode, length: number, options: Options): RecentPassword {
  return { id: crypto.randomUUID(), value: createPassword(length, options, mode), createdAt: Date.now() };
}

export function Generator() {
  const navigate = useNavigate();
  const toast = useUIStore((state) => state.addToast);
  const [mode, setMode] = useState<Mode>("random");
  const [lengths, setLengths] = useState({ random: 20, passphrase: 10, pin: 6 });
  const [options, setOptions] = useState<Options>(defaultOptions);
  const [pinDraft, setPinDraft] = useState<string | null>(null);
  const [current, setCurrent] = useState(() => generate(mode, lengths[mode], options));
  const [recent, setRecent] = useState([current]);
  const dragging = useRef<"idle" | "start" | "moving">("idle");
  const { title, ticks } = modes[mode];
  const min = ticks[0];
  const max = ticks[ticks.length - 1];
  const length = lengths[mode];
  const validPin = pinDraft === null || (Number.isInteger(Number(pinDraft)) && Number(pinDraft) >= min && Number(pinDraft) <= max);
  const strength = rateStrength(length, options, mode);

  function refresh(nextMode = mode, nextLength = length, nextOptions = options) {
    const next = generate(nextMode, nextLength, nextOptions);
    // Keep just the last preview from a continuous slider drag.
    const replacePreview = dragging.current === "moving";
    setCurrent(next);
    setRecent((items) => [next, ...(replacePreview ? items.slice(1) : items)].slice(0, 5));
  }

  function chooseMode(next: Mode) {
    if (next === mode) return;
    setMode(next);
    setPinDraft(null);
    refresh(next, lengths[next]);
  }

  function resize(next: number) {
    if (!Number.isInteger(next) || next < min || next > max || next === length) return;
    setLengths({ ...lengths, [mode]: next });
    refresh(mode, next);
  }

  function toggle(key: keyof Options) {
    const next = { ...options, [key]: !options[key] };
    if (!enabledSets(next).length) {
      toast("Keep at least one character type selected.", "error");
      return;
    }
    setOptions(next);
    refresh(mode, length, next);
  }

  async function copy(password: string) {
    try { await navigator.clipboard.writeText(password); toast("Copied to clipboard.", "success"); }
    catch { toast("Clipboard access failed.", "error"); }
  }

  return <section className="mx-auto max-w-7xl space-y-4 p-4 sm:p-5 lg:space-y-5 lg:p-6">
    <header className="flex flex-wrap items-center gap-x-4 gap-y-3">
      <h1 className="text-2xl font-semibold tracking-tight text-cova-text">Password Generator</h1>
      <div className="order-last inline-flex rounded-xl bg-cova-border p-1 md:order-none" role="group" aria-label="Generator type">
        {(Object.keys(modes) as Mode[]).map((id) =>
          <button key={id} aria-pressed={mode === id} onClick={() => chooseMode(id)}
            className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${mode === id ? "bg-cova-primary text-white shadow-sm" : "text-cova-textSecondary hover:text-cova-text"}`}>
            {modes[id].label}
          </button>)}
      </div>
      <button className="btn-primary ml-auto" disabled={!validPin} onClick={() => navigate("/credentials", { state: { generatedPassword: current.value } })}>
        <KeyRound size={16}/> Save to Credentials
      </button>
    </header>

    <div className="grid gap-4 md:grid-cols-[minmax(0,1.95fr)_minmax(232px,1fr)]">
      <section className="min-w-0 rounded-2xl border border-cova-borderStrong bg-cova-surface p-4 sm:p-5 xl:p-6 [@media(max-height:700px)]:py-4" aria-label="Password generator">
        <div className="flex min-h-[76px] items-center gap-2 rounded-xl border border-cova-borderStrong bg-cova-bg p-3 sm:px-4">
          <output className="min-w-0 flex-1 break-all font-mono text-xl font-medium leading-snug text-cova-text xl:text-2xl" aria-label="Generated value">{current.value}</output>
          <button className="btn-secondary h-9 w-9 shrink-0 rounded-lg p-0" onClick={() => refresh()} disabled={!validPin} aria-label="Generate another password" title="Regenerate"><RefreshCw size={17}/></button>
          <button className="btn-secondary h-9 w-9 shrink-0 rounded-lg p-0" onClick={() => void copy(current.value)} disabled={!validPin} aria-label="Copy password" title="Copy"><Copy size={17}/></button>
        </div>
        <div className="my-4 xl:my-5">
          <p className={`text-sm font-medium ${strength >= 4 ? "text-emerald-400" : strength === 3 ? "text-cova-warning" : "text-cova-danger"}`}>
            {strengthLabels[strength - 1]} <span className="font-normal text-cova-textMuted">· {strength}/5 strength</span>
          </p>
          <div className="mt-2 grid grid-cols-5 gap-1 overflow-hidden rounded-full" role="meter" aria-label="Strength estimate" aria-valuemin={0} aria-valuemax={5} aria-valuenow={strength}>
            {strengthColors.map((_, index) => <span key={index} className={`h-2 transition-colors ${index < strength ? strengthColors[strength - 1] : "bg-cova-border"}`}/>)}
          </div>
        </div>

        <div className="border-y border-cova-border py-4 xl:py-5">
          <div className="flex items-center justify-between gap-3 text-sm">
            <label htmlFor="generator-length" className="font-medium text-cova-text">{title}</label>
            {mode === "pin" ? <label className="flex items-center gap-2 text-cova-textSecondary">
              <input aria-label="PIN length in digits" type="number" min={min} max={max} required value={pinDraft ?? length}
                aria-invalid={!validPin} onChange={(event) => { setPinDraft(event.target.value); resize(event.target.valueAsNumber); }}
                onBlur={() => { if (validPin) setPinDraft(null); }} className="input h-9 w-[4.5rem] py-1 text-center font-mono"/>
              digits
            </label> : <span className="text-cova-textSecondary">{length} {mode === "passphrase" ? "words" : "characters"}</span>}
          </div>
          {!validPin && <p role="alert" className="mt-2 text-sm text-cova-warning">Enter a whole number from {min} to {max}.</p>}
          <input id="generator-length" type="range" min={min} max={max} value={length}
            onPointerDown={(event) => { event.currentTarget.setPointerCapture(event.pointerId); dragging.current = "start"; }}
            onLostPointerCapture={() => { dragging.current = "idle"; }}
            onChange={(event) => {
              setPinDraft(null);
              resize(event.target.valueAsNumber);
              if (dragging.current !== "idle") dragging.current = "moving";
            }}
            style={{ "--fill": `${100 * (length - min) / (max - min)}%` } as CSSProperties}
            className="length-slider mt-3 block h-5 w-full cursor-pointer"/>
          <div className="relative mx-2 mt-1 h-4 text-xs text-cova-textMuted">
            {ticks.map((tick) => <button key={tick} className="absolute -translate-x-1/2 hover:text-cova-text" style={{ left: `${100 * (tick - min) / (max - min)}%` }} onClick={() => { setPinDraft(null); resize(tick); }}>{tick}</button>)}
          </div>
        </div>
        {mode === "random" && <fieldset className="my-5 grid gap-x-3 gap-y-4 sm:grid-cols-2">
          <legend className="sr-only">Character types</legend>
          {choices.map(({ key, label }) =>
            <label key={key} className="flex cursor-pointer items-center gap-2.5 text-sm text-cova-text last:col-span-full">
              <input type="checkbox" role="switch" checked={options[key]} onChange={() => toggle(key)} className="peer sr-only"/>
              <span aria-hidden="true" className="relative h-5 w-9 shrink-0 rounded-full bg-cova-borderStrong transition-colors peer-checked:bg-cova-primary peer-focus-visible:ring-2 peer-focus-visible:ring-cova-accent">
                <span className={`absolute left-0.5 top-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform ${options[key] ? "translate-x-4" : ""}`}/>
              </span>
              {label}
            </label>)}
        </fieldset>}
        <div className={mode === "random" ? "border-t border-cova-border pt-5" : "pt-5"}>
          <button className="btn-secondary" onClick={() => refresh()} disabled={!validPin}>
            <RefreshCw size={15}/> Regenerate {mode === "pin" ? "PIN" : mode === "passphrase" ? "passphrase" : "password"}
          </button>
        </div>
      </section>

      <aside className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-cova-borderStrong bg-cova-surface">
        <div className="border-b border-cova-border px-5 py-4 xl:px-6">
          <h2 className="text-lg font-semibold text-cova-text">Recently Generated</h2>
          <p className="mt-1 text-sm text-cova-textSecondary">Last 5 from this session</p>
        </div>
        {recent.length ? <ul className="mx-5 divide-y divide-cova-border xl:mx-6">
          {recent.map((item) => <li key={item.id} className="flex items-center gap-3 py-3">
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-cova-text">{timeLabel(item.createdAt)}</p>
              <p className="mt-0.5 truncate text-xs tracking-widest text-cova-textMuted" aria-label="Password hidden">••••••••••••••••••</p>
            </div>
            <button className="btn-secondary h-8 w-8 shrink-0 rounded-lg p-0" onClick={() => void copy(item.value)} aria-label={`Copy generated item from ${timeLabel(item.createdAt)}`} title="Copy"><Copy size={15}/></button>
          </li>)}
        </ul> : <p className="p-5 text-sm text-cova-textMuted">History cleared.</p>}
        <div className="mx-5 mt-auto border-t border-cova-border py-2 text-center xl:mx-6">
          <button className="btn-ghost text-sm" onClick={() => setRecent([])} disabled={!recent.length} title="History also clears when you leave this page">Clear History</button>
        </div>
      </aside>
    </div>
  </section>;
}

