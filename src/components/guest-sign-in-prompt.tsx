"use client";

import { useEffect, useState } from "react";
import { signInWithGoogle } from "@/app/problems/actions";
import { GUEST_FREE_TICKS } from "@/lib/config";

// Listens for the "guest used up free ticks" event and shows a dismissible
// toast nudging sign-in. Re-appears on every subsequent tick/untick.
export function GuestSignInPrompt() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const handler = () => setOpen(true);
    window.addEventListener("dsaprep:guest-prompt", handler);
    return () => window.removeEventListener("dsaprep:guest-prompt", handler);
  }, []);

  if (!open) return null;

  return (
    <div className="fixed bottom-4 left-1/2 z-50 w-[min(92vw,28rem)] -translate-x-1/2 rounded-lg border border-zinc-200 bg-white p-4 shadow-lg dark:border-zinc-700 dark:bg-zinc-900">
      <div className="flex items-start gap-3">
        <div className="flex-1 text-sm">
          <p className="font-medium text-zinc-900 dark:text-zinc-100">
            Sign in to save your progress
          </p>
          <p className="mt-0.5 text-zinc-500">
            You&apos;ve used your {GUEST_FREE_TICKS} free ticks. Your progress is
            only stored on this device — sign in with Google to keep it safe and
            synced.
          </p>
          <form action={signInWithGoogle} className="mt-3">
            <button
              type="submit"
              className="rounded-md bg-indigo-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-indigo-500"
            >
              Sign in with Google
            </button>
          </form>
        </div>
        <button
          type="button"
          onClick={() => setOpen(false)}
          aria-label="Dismiss"
          className="text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200"
        >
          ✕
        </button>
      </div>
    </div>
  );
}
