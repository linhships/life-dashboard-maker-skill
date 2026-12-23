"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";

// Around everything behind a passcode. While someone is using the page it
// tells the server so now and then; after 15 idle minutes (or a closed
// laptop) the server says no, the contents go, and the lock comes back.
const EVERY_MS = 60_000;

export function KeepUnlocked({ gate, children }: { gate: string; children: ReactNode }) {
  const router = useRouter();
  const [locked, setLocked] = useState(false);

  useEffect(() => {
    let last = Date.now();
    const ask = async () => {
      last = Date.now();
      const response = await fetch(`/api/auth/${gate}`, { method: "PUT" }).catch(() => null);
      if (response?.status === 401) {
        setLocked(true);
        router.refresh();
      }
    };
    const onUse = () => Date.now() - last > EVERY_MS && void ask();
    const onReturn = () => document.visibilityState === "visible" && void ask();
    const events = ["pointermove", "pointerdown", "keydown", "scroll"] as const;
    events.forEach((name) => window.addEventListener(name, onUse, { passive: true }));
    document.addEventListener("visibilitychange", onReturn);
    return () => {
      events.forEach((name) => window.removeEventListener(name, onUse));
      document.removeEventListener("visibilitychange", onReturn);
    };
  }, [gate, router]);

  return locked ? null : children;
}
