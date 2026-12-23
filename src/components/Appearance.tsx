import { avatars } from "@/lib/appearance";
import "./appearance.css";

// The supplied artwork has six 120px portraits spaced 143.5px apart.
export function Avatar({ index = 0, className }: { index?: number; className: string }) {
  const slot = avatars[index] ? index : 0;
  return <span aria-hidden="true" className={`profile-avatar ${className}`}
    style={{ backgroundPosition: `${100 * (588 + slot * 143.5) / (2496 - 120)}% ${100 * 763 / (1664 - 120)}%` }} />;
}

