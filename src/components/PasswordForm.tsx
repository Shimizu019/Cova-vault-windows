import { useState } from "react";
import { Eye, EyeOff, LockKeyhole } from "lucide-react";
import { changePassword } from "@/api/vault";
import { useUIStore } from "@/store";

function SecretField({ label, value, onChange, current = false }: {
  label: string; value: string; onChange: (value: string) => void; current?: boolean;
}) {
  const [shown, setShown] = useState(false);
  const Icon = shown ? EyeOff : Eye;
  const id = label.replaceAll(" ", "-");
  return <div>
    <label htmlFor={id} className="text-sm text-cova-textSecondary">{label}</label>
    <div className="relative mt-1">
      <input id={id} className={current ? "input profile-password pr-16" : "input profile-password pr-10"}
        type={shown ? "text" : "password"} autoComplete={current ? "current-password" : "new-password"}
        value={value} onChange={e => onChange(e.target.value)} required minLength={current ? undefined : 4} />
      {current && <LockKeyhole className="absolute right-10 top-1/2 -translate-y-1/2 text-cova-textMuted" size={15}/>}
      <button type="button" className="absolute inset-y-0 right-0 grid w-10 place-items-center text-cova-textSecondary"
        aria-label={(shown ? "Hide " : "Show ") + label} onClick={() => setShown(!shown)}><Icon size={17}/></button>
    </div>
  </div>;
}

export function PasswordForm() {
  const toast = useUIStore(s => s.addToast);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [changing, setChanging] = useState(false);
  const [changeError, setChangeError] = useState<string | null>(null);

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (changing) return;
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
        toast("Master password changed.", "success");
      } else {
        setChangeError(result.error);
      }
    } catch (err) {
      setChangeError(err instanceof Error ? err.message : "Could not change password.");
    } finally {
      setChanging(false);
    }
  };

  const length = newPassword.length;
  const score = !length ? 0 : new Set(newPassword).size < 5 || length < 8 ? 1 : length < 12 ? 2 : length < 16 ? 3 : length < 20 ? 4 : 5;
  return <form className="card p-5 sm:p-6" onSubmit={handleChangePassword}>
    <fieldset disabled={changing} className="min-w-0 space-y-4">
      <div><h2 className="text-lg font-semibold">Change Master Password</h2>
        <p className="text-sm text-cova-textMuted">Update the password that unlocks your local vault.</p></div>
      <SecretField current label="Current Master Password" value={currentPassword} onChange={setCurrentPassword}/>
      <div className="grid gap-4 sm:grid-cols-2">
        <SecretField label="New Master Password" value={newPassword} onChange={setNewPassword}/>
        <SecretField label="Confirm New Password" value={confirmPassword} onChange={setConfirmPassword}/>
      </div>
      {changeError && <p role="alert" className="text-sm text-cova-danger">{changeError}</p>}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="text-xs text-cova-textMuted">Password strength estimate
          <div className="mt-1 flex items-center gap-2 text-cova-textSecondary">
            {["Enter a password","Very weak","Weak","Fair","Strong","Very strong"][score]}
            <span className="flex gap-1">{[1,2,3,4,5].map(n => <i key={n} className={"h-1.5 w-3 rounded-full " + (n > score ? "bg-cova-borderStrong" : score < 3 ? "bg-cova-danger" : score === 3 ? "bg-cova-warning" : "bg-cova-success")}/>)}</span>
          </div>
        </div>
        <button className="btn-secondary border-cova-primary/60 text-cova-accent">{changing ? "Updating..." : "Update Password"}</button>
      </div>
    </fieldset>
  </form>;
}
