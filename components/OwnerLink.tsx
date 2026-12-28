"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";

/**
 * A footer shortcut to the visit dashboard that only the owner's browsers show.
 * A browser counts as the owner's once it has opened /admin (components/Pulse.tsx sets "pulse.off" there).
 * It is a convenience, not a lock: the dashboard itself still asks for the password.
 */
const subscribe = (notify: () => void) => {
  addEventListener("storage", notify);
  return () => removeEventListener("storage", notify);
};
const isOwner = () => {
  try {
    return localStorage.getItem("pulse.off") === "1";
  } catch {
    return false;
  }
};

export function OwnerLink() {
  const owner = useSyncExternalStore(subscribe, isOwner, () => false);
  if (!owner) return null;
  return (
    <li>
      <Link href="/admin/analytics" prefetch={false} className="transition-colors hover:text-fg">
        통계
      </Link>
    </li>
  );
}
