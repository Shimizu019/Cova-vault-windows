import { Link } from "react-router-dom";
import { PasswordForm } from "@/components/PasswordForm";

export function Settings() {
  return (
    <section className="mx-auto max-w-4xl space-y-5 p-4 sm:p-6">
      <h1 className="text-2xl font-bold">Settings</h1>
      <Link className="btn-secondary" to="/profile">Profile &amp; Appearance</Link>
      <div className="max-w-xl"><PasswordForm /></div>
      <div className="card max-w-xl p-5">
        <h2 className="font-semibold">Encrypted local storage</h2>
        <p className="mt-2 text-sm text-cova-textMuted">Your vault data is encrypted on this Windows device. Cloud sync and mobile-only settings are not available in this desktop build.</p>
      </div>
      <div className="card max-w-xl p-5">
        <h2 className="font-semibold">Backup and restore</h2>
        <p className="mt-2 text-sm text-cova-textMuted">Encrypted export and import are not implemented yet. Keep a secure copy of your device data before reinstalling Windows.</p>
        <button className="btn-secondary mt-3" disabled title="Encrypted backup support is not available yet">Backup unavailable</button>
      </div>
    </section>
  );
}