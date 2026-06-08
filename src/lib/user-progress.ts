// Per-user progress reads (solved / review state, theme preference).

import { prisma } from "@/lib/prisma";
import type { Theme } from "@/lib/config";

export type ProblemUserState = { solved: boolean; review: boolean };

/** Map of problemId -> {solved, review} for the given user, limited to `problemIds`. */
export async function getUserProblemStates(
  userId: string,
  problemIds: number[],
): Promise<Map<number, ProblemUserState>> {
  const map = new Map<number, ProblemUserState>();
  if (problemIds.length === 0) return map;

  const rows = await prisma.userProblem.findMany({
    where: { userId, problemId: { in: problemIds } },
    select: { problemId: true, status: true, markedReview: true },
  });
  for (const r of rows) {
    map.set(r.problemId, {
      solved: r.status === "SOLVED",
      review: r.markedReview,
    });
  }
  return map;
}

export type DifficultyProgress = { difficulty: string; total: number; solved: number };
export type UserProgress = {
  byDifficulty: DifficultyProgress[];
  overall: { total: number; solved: number };
  reviewCount: number;
};

const DIFF_ORDER: Record<string, number> = { EASY: 0, MEDIUM: 1, HARD: 2 };

/** Per-difficulty + overall solved/total counts, plus the review count, for one user. */
export async function getUserProgress(userId: string): Promise<UserProgress> {
  const rows = await prisma.$queryRaw<
    { difficulty: string; total: number; solved: number }[]
  >`
    SELECT d.name AS difficulty,
           COUNT(p.id)::int AS total,
           COUNT(up."problemId") FILTER (WHERE up.status = 'SOLVED')::int AS solved
    FROM "Problem" p
    JOIN "Difficulty" d ON d.id = p."difficultyId"
    LEFT JOIN "UserProblem" up ON up."problemId" = p.id AND up."userId" = ${userId}
    GROUP BY d.name
  `;

  const byDifficulty = rows.sort(
    (a, b) => (DIFF_ORDER[a.difficulty] ?? 9) - (DIFF_ORDER[b.difficulty] ?? 9),
  );
  const overall = byDifficulty.reduce(
    (acc, r) => ({ total: acc.total + r.total, solved: acc.solved + r.solved }),
    { total: 0, solved: 0 },
  );
  const reviewCount = await prisma.userProblem.count({
    where: { userId, markedReview: true },
  });

  return { byDifficulty, overall, reviewCount };
}

export async function getUserTheme(userId: string): Promise<Theme | null> {
  const pref = await prisma.userPreference.findUnique({
    where: { userId },
    select: { theme: true },
  });
  return pref?.theme === "dark" || pref?.theme === "light" ? pref.theme : null;
}
