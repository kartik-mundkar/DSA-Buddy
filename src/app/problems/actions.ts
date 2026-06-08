"use server";

import { cookies } from "next/headers";
import { auth, signIn } from "@/auth";
import { prisma } from "@/lib/prisma";
import { THEME_COOKIE, type Theme } from "@/lib/config";

type ActionResult = { ok: boolean; error?: string };

/** Start the Google sign-in flow (used by the guest reminder prompt). */
export async function signInWithGoogle() {
  await signIn("google", { redirectTo: "/problems" });
}

/** Mark a problem solved/unsolved. Unsolving also clears the review flag. */
export async function setSolved(problemId: number, solved: boolean): Promise<ActionResult> {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return { ok: false, error: "unauthenticated" };

  await prisma.userProblem.upsert({
    where: { userId_problemId: { userId, problemId } },
    create: {
      userId,
      problemId,
      status: solved ? "SOLVED" : "TODO",
      solvedAt: solved ? new Date() : null,
    },
    update: solved
      ? { status: "SOLVED", solvedAt: new Date() }
      : { status: "TODO", solvedAt: null, markedReview: false },
  });
  return { ok: true };
}

/**
 * Toggle the review flag. Only allowed on SOLVED problems, so the review list
 * contains only problems the user solved but wants to revisit.
 */
export async function setReview(problemId: number, review: boolean): Promise<ActionResult> {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return { ok: false, error: "unauthenticated" };

  if (review) {
    const existing = await prisma.userProblem.findUnique({
      where: { userId_problemId: { userId, problemId } },
      select: { status: true },
    });
    if (existing?.status !== "SOLVED") {
      return { ok: false, error: "not-solved" };
    }
  }

  await prisma.userProblem.update({
    where: { userId_problemId: { userId, problemId } },
    data: { markedReview: review },
  });
  return { ok: true };
}

/**
 * Decide how to handle guest progress at sign-in:
 *   - "auto"    : brand-new / never-tracked account (0 existing UserProblem rows)
 *                 -> merge silently, no consent needed.
 *   - "confirm" : the account already has tracked progress -> ask before mixing in
 *                 guest work (protects a returning user's existing data).
 */
export async function getGuestSyncDecision(): Promise<
  ActionResult & { mode?: "auto" | "confirm"; existingCount?: number }
> {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return { ok: false, error: "unauthenticated" };

  const existingCount = await prisma.userProblem.count({ where: { userId } });
  return {
    ok: true,
    mode: existingCount > 0 ? "confirm" : "auto",
    existingCount,
  };
}

/**
 * Merge a guest's localStorage progress into the signed-in user's account.
 *
 * Union semantics — never destructive:
 *   - guest-solved problems become SOLVED (existing SOLVED rows keep their solvedAt)
 *   - markedReview = existing OR guest (review only applies to solved problems)
 *   - existing DB progress is preserved; the (userId, problemId) PK prevents duplicates
 *
 * Handles the case where the user already had an account: their prior work stays,
 * and only the extra problems ticked as a guest are added.
 */
export async function syncGuestProgress(payload: {
  solved: number[];
  review: number[];
}): Promise<ActionResult & { merged?: number }> {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return { ok: false, error: "unauthenticated" };

  // Review implies solved; fold review ids into the solved set.
  const solvedSet = new Set<number>(payload.solved.filter((n) => Number.isInteger(n)));
  const reviewSet = new Set<number>(payload.review.filter((n) => solvedSet.has(n)));
  reviewSet.forEach((id) => solvedSet.add(id));
  const ids = [...solvedSet];
  if (ids.length === 0) return { ok: true, merged: 0 };

  const existing = await prisma.userProblem.findMany({
    where: { userId, problemId: { in: ids } },
    select: { problemId: true, status: true, markedReview: true, solvedAt: true },
  });
  const existingById = new Map(existing.map((e) => [e.problemId, e]));

  const now = new Date();
  const ops = ids.map((problemId) => {
    const prev = existingById.get(problemId);
    const review = reviewSet.has(problemId) || (prev?.markedReview ?? false);
    return prisma.userProblem.upsert({
      where: { userId_problemId: { userId, problemId } },
      create: {
        userId,
        problemId,
        status: "SOLVED",
        solvedAt: now,
        markedReview: review,
      },
      update: {
        status: "SOLVED",
        solvedAt: prev?.solvedAt ?? now, // preserve original solve time
        markedReview: review,
      },
    });
  });

  await prisma.$transaction(ops);
  return { ok: true, merged: ids.length };
}

/** Persist the user's day/night preference to UserPreference and the theme cookie. */
export async function saveTheme(theme: Theme): Promise<ActionResult> {
  (await cookies()).set(THEME_COOKIE, theme, {
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
    sameSite: "lax",
  });

  const session = await auth();
  const userId = session?.user?.id;
  if (userId) {
    await prisma.userPreference.upsert({
      where: { userId },
      create: { userId, theme },
      update: { theme },
    });
  }
  return { ok: true };
}
