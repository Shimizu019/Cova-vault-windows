import { ShieldCheck } from "lucide-react";

export function BackupBanner() {
  return (
    <div className="flex items-center gap-4 rounded-2xl border border-cova-primary/30 bg-gradient-to-r from-cova-primary/25 to-cova-violet/15 p-5" role="status">
      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white/10">
        <ShieldCheck className="h-6 w-6 text-cova-primary" aria-hidden="true" />
      </div>
      <div>
        <h2 className="font-semibold">Your vault is stored locally</h2>
        <p className="mt-0.5 text-sm text-cova-textSecondary">Encrypted on this device. Encrypted export and restore are not available yet.</p>
      </div>
    </div>
  );
}
