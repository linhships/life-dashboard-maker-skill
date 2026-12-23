"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Eye, EyeOff, Lock } from "lucide-react";

export function LockScreen({ gate, label, problem }: { gate: string; label: string; problem: string | null }) {
  const router = useRouter();
  const [passcode, setPasscode] = useState("");
  const [shown, setShown] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function unlock(event: React.FormEvent) {
    event.preventDefault();
    if (!passcode || busy) return;
    setBusy(true);
    setError(null);
    try {
      const response = await fetch(`/api/auth/${gate}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ passcode }),
      });
      if (response.ok) {
        // The server draws the page again, now with its contents.
        router.refresh();
        return;
      }
      setError((await response.json().catch(() => null))?.error ?? "That didn't work.");
    } catch {
      setError("No connection. Is the dashboard still running?");
    }
    setBusy(false);
  }

  return (
    <main className="px-6 py-20">
      <form onSubmit={unlock} className="mx-auto max-w-sm rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-500">
          <Lock className="h-5 w-5" />
        </span>
        <h1 className="mt-3 text-lg font-semibold text-slate-900">{label} is locked</h1>
        {problem ? (
          <p className="mt-2 text-sm text-slate-500">{problem}</p>
        ) : (
          <>
            <label htmlFor="passcode" className="mt-1 block text-sm text-slate-500">
              Enter the passcode to continue.
            </label>
            <div className="relative mt-4">
              <input
                id="passcode"
                type={shown ? "text" : "password"}
                autoComplete="current-password"
                autoFocus
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                className="w-full rounded-md border border-slate-200 bg-white px-11 py-2.5 text-center text-sm tracking-widest"
              />
              <button
                type="button"
                onClick={() => setShown(!shown)}
                aria-label={shown ? "Hide passcode" : "Show passcode"}
                className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-slate-400"
              >
                {shown ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            <p role="alert" className="mt-2 min-h-4 text-xs text-rose-700">
              {error}
            </p>
            <button
              type="submit"
              disabled={busy || !passcode}
              className="mt-2 w-full rounded-md bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {busy ? "Checking…" : "Unlock"}
            </button>
          </>
        )}
      </form>
    </main>
  );
}
