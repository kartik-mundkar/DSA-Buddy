"use client";

import { useEffect, useState, useTransition } from "react";
import {
  setSolved as setSolvedAction,
  setReview as setReviewAction,
} from "@/app/problems/actions";
import {
  getGuestState,
  setGuestSolved,
  setGuestReview,
  bumpTickCount,
} from "@/lib/guest-progress";
import { GUEST_FREE_TICKS } from "@/lib/config";

export function ProblemActions({
  problemId,
  isAuthenticated,
  initialSolved = false,
  initialReview = false,
}: {
  problemId: number;
  isAuthenticated: boolean;
  initialSolved?: boolean;
  initialReview?: boolean;
}) {
  const [solved, setSolved] = useState(initialSolved);
  const [review, setReview] = useState(initialReview);
  const [, startTransition] = useTransition();

  // Guests hydrate their state from localStorage after mount.
  useEffect(() => {
    if (!isAuthenticated) {
      const s = getGuestState(problemId);
      setSolved(s.solved);
      setReview(s.review);
    }
  }, [isAuthenticated, problemId]);

  // Guest reminder: after the free-tick allowance, nudge on every action.
  function recordGuestTick() {
    const count = bumpTickCount();
    if (count > GUEST_FREE_TICKS) {
      window.dispatchEvent(new CustomEvent("dsaprep:guest-prompt"));
    }
  }

  function toggleSolved() {
    const next = !solved;
    setSolved(next);
    if (!next) setReview(false); // unsolving clears review

    if (isAuthenticated) {
      startTransition(async () => {
        const res = await setSolvedAction(problemId, next);
        if (!res.ok) {
          setSolved(!next);
          if (!next) setReview(review);
        }
      });
    } else {
      setGuestSolved(problemId, next);
      recordGuestTick();
    }
  }

  function toggleReview() {
    if (!solved) return; // review only on solved problems
    const next = !review;
    setReview(next);

    if (isAuthenticated) {
      startTransition(async () => {
        const res = await setReviewAction(problemId, next);
        if (!res.ok) setReview(!next);
      });
    } else {
      setGuestReview(problemId, next);
      recordGuestTick();
    }
  }

  return (
    <div className="flex items-center gap-2">
      <label
        className="flex cursor-pointer items-center"
        title={solved ? "Mark as not done" : "Mark as done"}
      >
        <input
          type="checkbox"
          checked={solved}
          onChange={toggleSolved}
          className="h-4 w-4 cursor-pointer accent-emerald-600"
        />
      </label>
      <button
        type="button"
        onClick={toggleReview}
        disabled={!solved}
        title={
          solved
            ? review
              ? "Remove from review"
              : "Mark for review"
            : "Solve it first to mark for review"
        }
        className={
          review
            ? "text-amber-500"
            : solved
              ? "text-zinc-400 hover:text-amber-500"
              : "cursor-not-allowed text-zinc-200 dark:text-zinc-700"
        }
        aria-label="Mark for review"
      >
        {review ? "★" : "☆"}
      </button>
    </div>
  );
}
