// Guest progress stored in localStorage (no account). Mirrors the logged-in
// model: a problem can be solved, and a solved problem can be marked for review.
// Also tracks how many ticks a guest has made, to drive the sign-in reminder.

const PROGRESS_KEY = "dsaprep:guest-progress";
const TICK_KEY = "dsaprep:guest-tick-count";

export type GuestState = { solved: boolean; review: boolean };

type Stored = { solved: number[]; review: number[] };

function read(): Stored {
  if (typeof window === "undefined") return { solved: [], review: [] };
  try {
    const raw = window.localStorage.getItem(PROGRESS_KEY);
    if (!raw) return { solved: [], review: [] };
    const parsed = JSON.parse(raw) as Stored;
    return { solved: parsed.solved ?? [], review: parsed.review ?? [] };
  } catch {
    return { solved: [], review: [] };
  }
}

function write(data: Stored) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(PROGRESS_KEY, JSON.stringify(data));
}

export function getGuestState(problemId: number): GuestState {
  const { solved, review } = read();
  return { solved: solved.includes(problemId), review: review.includes(problemId) };
}

/** Full guest progress, for syncing to the DB on sign-in. */
export function readAllGuestProgress(): { solved: number[]; review: number[] } {
  return read();
}

/** Wipe guest progress + tick counter (after a successful sign-in sync). */
export function clearGuestProgress() {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(PROGRESS_KEY);
  window.localStorage.removeItem(TICK_KEY);
}

export function setGuestSolved(problemId: number, solved: boolean) {
  const data = read();
  const solvedSet = new Set(data.solved);
  const reviewSet = new Set(data.review);
  if (solved) {
    solvedSet.add(problemId);
  } else {
    solvedSet.delete(problemId);
    reviewSet.delete(problemId); // unsolving clears review (mirrors server rule)
  }
  write({ solved: [...solvedSet], review: [...reviewSet] });
}

export function setGuestReview(problemId: number, review: boolean) {
  const data = read();
  const solvedSet = new Set(data.solved);
  const reviewSet = new Set(data.review);
  // Review only applies to solved problems.
  if (review && !solvedSet.has(problemId)) return;
  if (review) reviewSet.add(problemId);
  else reviewSet.delete(problemId);
  write({ solved: [...solvedSet], review: [...reviewSet] });
}

export function getTickCount(): number {
  if (typeof window === "undefined") return 0;
  return Number(window.localStorage.getItem(TICK_KEY) ?? "0") || 0;
}

/** Record one tick action and return the new running total. */
export function bumpTickCount(): number {
  const next = getTickCount() + 1;
  if (typeof window !== "undefined") {
    window.localStorage.setItem(TICK_KEY, String(next));
  }
  return next;
}
