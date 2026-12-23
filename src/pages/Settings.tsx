import { useState } from "react";
import { KeyRound, Save } from "lucide-react";
import { changePassword } from "../api/vault";
import { useSettingsStore, useUIStore } from "@/store";

export function Settings() {
  const { user, updateUser } = useSettingsStore();
  const toast = useUIStore((s) => s.addToast);
  const [name, setName] = useState(user.displayName);
  const [email, setEmail] = useState(user.email);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [changing, setChanging] = useState(false);
  const [changeError, setChangeError] = useState<string | null>(null);

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setChangeError(null);
    if (!currentPassword) return setChangeError("Enter your current password.");
    if (newPassword.length < 4) return setChangeError("New password must be at least 4 characters.");
    if (newPassword !== confirmPassword) return setChangeError("New passwords do not match.");
    setChanging(true);
    try {
      const result = await changePassword(currentPassword, newPassword);
      if (result.ok) {
        setCurrentPassword("");
        setNewPassword("");
        setConfirmPassword("");
        toast("Password changed. The default-password hint is now hidden.", "success");
      } else {
        setChangeError(result.error);
      }
    } catch (err) {
      setChangeError(err instanceof Error ? err.message : "Could not change password.");
    } finally {
      setChanging(false);
    }
  };

  return (
    <section className="mx-auto max-w-4xl space-y-5 p-4 sm:p-6">
      <header>
        <h1 className="text-2xl font-bold">Settings</h1>
        <p className="mt-1 text-sm text-cova-textMuted">Profile details are encrypted with your vault.</p>
      </header>

      <form className="card max-w-xl space-y-4 p-5" onSubmit={(e) => { e.preventDefault(); updateUser({ displayName: name.trim() || "Guest", email: email.trim() }); toast("Profile saved to your encrypted vault.", "success"); }}>
        <label className="block space-y-1.5 text-sm">
          <span>Display name</span>
          <input className="input" value={name} onChange={(e) => setName(e.target.value)} />
        </label>
        <label className="block space-y-1.5 text-sm">
          <span>Email</span>
          <input className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <button className="btn-primary"><Save size={16} /> Save profile</button>
      </form>

      <form className="card max-w-xl space-y-4 p-5" onSubmit={handleChangePassword}>
        <div className="flex items-center gap-2">
          <KeyRound size={18} />
          <h2 className="font-semibold">Change password</h2>
        </div>
        <p className="text-sm text-cova-textMuted">
          Changing your password re-encrypts the vault. The first-run default hint is hidden after this.
        </p>
        <label className="block space-y-1.5 text-sm">
          <span>Current password</span>
          <input className="input" type="password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} autoComplete="current-password" required />
        </label>
        <label className="block space-y-1.5 text-sm">
          <span>New password</span>
          <input className="input" type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} autoComplete="new-password" minLength={4} required />
        </label>
        <label className="block space-y-1.5 text-sm">
          <span>Confirm new password</span>
          <input className="input" type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} autoComplete="new-password" minLength={4} required />
        </label>
        {changeError && <p role="alert" className="text-sm text-cova-danger">{changeError}</p>}
        <button className="btn-primary" disabled={changing}>
          {changing ? "CHANGING..." : "Change password"}
        </button>
      </form>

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