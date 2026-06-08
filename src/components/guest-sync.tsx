"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { getGuestSyncDecision, syncGuestProgress } from "@/app/problems/actions";
import { readAllGuestProgress, clearGuestProgress } from "@/lib/guest-progress";

type GuestData = { solved: number[]; review: number[] };

// On sign-in, reconcile leftover guest progress with the account:
//   - new/never-tracked account -> merge silently
//   - account with existing progress -> ask for consent first
// Safe to mount on every page (no-op when there's nothing to sync).
export function GuestSync({ isAuthenticated }: { isAuthenticated: boolean }) {
  const router = useRouter();
  const ran = useRef(false);
  const [pending, setPending] = useState<GuestData | null>(null);
  const [existingCount, setExistingCount] = useState(0);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!isAuthenticated || ran.current) return;
    const data = readAllGuestProgress();
    const guestTotal = new Set([...data.solved, ...data.review]).size;
    if (guestTotal === 0) return;

    ran.current = true;
    getGuestSyncDecision().then((res) => {
      if (!res.ok) {
        ran.current = false; // retry next mount
        return;
      }
      if (res.mode === "auto") {
        doMerge(data);
      } else {
        setExistingCount(res.existingCount ?? 0);
        setPending(data); // open the consent dialog
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated]);

  async function doMerge(data: GuestData) {
    setBusy(true);
    const res = await syncGuestProgress(data);
    if (res.ok) {
      clearGuestProgress();
      setPending(null);
      router.refresh();
    }
    setBusy(false);
  }

  function discard() {
    clearGuestProgress();
    setPending(null);
  }

  if (!pending) return null;

  const guestCount = new Set([...pending.solved, ...pending.review]).size;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="w-[min(92vw,30rem)] rounded-lg border border-zinc-200 bg-white p-5 shadow-xl dark:border-zinc-700 dark:bg-zinc-900">
        <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
          Merge your guest progress?
        </h2>
        <p className="mt-1.5 text-sm text-zinc-500">
          This account already has <span className="font-medium">{existingCount}</span>{" "}
          tracked problem{existingCount === 1 ? "" : "s"}. You ticked{" "}
          <span className="font-medium">{guestCount}</span> problem
          {guestCount === 1 ? "" : "s"} as a guest. Merging adds the guest work to your
          account without removing anything you already have.
        </p>
        <div className="mt-4 flex justify-end gap-2">
          <button
            type="button"
            onClick={discard}
            disabled={busy}
            className="rounded-md border border-zinc-300 px-3 py-1.5 text-sm hover:bg-zinc-50 dark:border-zinc-700 dark:hover:bg-zinc-900"
          >
            Discard guest data
          </button>
          <button
            type="button"
            onClick={() => doMerge(pending)}
            disabled={busy}
            className="rounded-md bg-indigo-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-indigo-500 disabled:opacity-60"
          >
            {busy ? "Merging…" : "Merge into my account"}
          </button>
        </div>
      </div>
    </div>
  );
}
