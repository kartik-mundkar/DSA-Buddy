// Data-access layer for problems: filtering, sorting, pagination.
//
// Frequency is a PER-COMPANY attribute (ProblemCompany.frequency):
//   - with a company selected  -> that company's frequency is shown / filtered / sorted
//   - with NO company selected  -> there is no frequency at all (NULL). There is no
//     cross-company "peak" — the UI hides the frequency column/filter in this case.
//
// The whole listing is served by ONE windowed SQL query (filter + rank + total count
// + pagination + row hydration), eliminating the previous three sequential round-trips
// to the database. Values are interpolated as bound parameters via Prisma.sql — no
// string injection.

import { unstable_cache } from "next/cache";
import { prisma } from "@/lib/prisma";
import { Prisma } from "@/generated/prisma/client";
import {
  SORT_KEYS,
  DEFAULT_SORT,
  DEFAULT_DIR,
  type SortKey,
  type SortDir,
  type StatusFilter,
} from "@/lib/problem-sort";

// Re-export so existing server-side imports from "@/lib/problems" keep working.
export {
  SORT_KEYS,
  DEFAULT_SORT,
  DEFAULT_DIR,
  type SortKey,
  type SortDir,
  type StatusFilter,
};

export const DEFAULT_PAGE_SIZE = 25;

export type ProblemFilters = {
  company?: string;
  difficulty?: string;
  topic?: string;
  q?: string;
  minFreq?: number;
  sort?: SortKey;
  dir?: SortDir;
  page?: number;
  pageSize?: number;
  // Per-user status filter (only applied when userId is present, i.e. logged in).
  userId?: string;
  status?: StatusFilter;
};

export type ProblemListItem = {
  id: number;
  title: string;
  link: string | null;
  acceptanceRate: number | null;
  difficulty: string | null;
  topics: string[];
  companyCount: number;
  frequency: number | null; // company-specific frequency when a company is filtered, else null
  // Per-user state for the visible row (false when logged out). Hydrated in the
  // same query as the listing — no separate round-trip.
  solved: boolean;
  review: boolean;
};

export type ProblemListResult = {
  items: ProblemListItem[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
};

// Shape of a row from the single windowed query below.
type RawProblemRow = {
  id: number;
  title: string;
  link: string | null;
  acceptanceRate: number | null;
  difficulty: string | null;
  freq: number | null;
  total: number;
  companyCount: number;
  topics: string[] | null;
  solved: boolean;
  review: boolean;
};

export async function getProblems(filters: ProblemFilters = {}): Promise<ProblemListResult> {
  const company = filters.company?.trim() || undefined;
  const difficulty = filters.difficulty?.trim() || undefined;
  const topic = filters.topic?.trim() || undefined;
  const q = filters.q?.trim() || undefined;
  const minFreq =
    filters.minFreq != null && Number.isFinite(filters.minFreq) && filters.minFreq > 0
      ? filters.minFreq
      : undefined;
  const sort: SortKey = filters.sort ?? DEFAULT_SORT;
  const dir: SortDir = filters.dir ?? DEFAULT_DIR;
  const pageSize = filters.pageSize ?? DEFAULT_PAGE_SIZE;

  // --- the relevant frequency expression (per-company only; no peak) ---
  // With a company selected, surface that company's frequency; with no company there
  // is no frequency value at all.
  const freqExpr = company
    ? Prisma.sql`(SELECT pc.frequency FROM "ProblemCompany" pc
                  JOIN "Company" c ON c.id = pc."companyId"
                  WHERE pc."problemId" = p.id AND c.name = ${company})`
    : Prisma.sql`NULL::double precision`;

  // --- WHERE conditions (combinable) ---
  const conds: Prisma.Sql[] = [];
  if (difficulty) conds.push(Prisma.sql`d.name = ${difficulty}`);
  if (q) conds.push(Prisma.sql`p.title ILIKE ${`%${q}%`}`);
  if (topic) {
    conds.push(Prisma.sql`EXISTS (SELECT 1 FROM "ProblemTopic" pt
      JOIN "Topic" t ON t.id = pt."topicId"
      WHERE pt."problemId" = p.id AND t.name = ${topic})`);
  }
  // Frequency filtering only applies with a company selected (freq is per-company).
  if (company && minFreq != null) {
    conds.push(Prisma.sql`EXISTS (SELECT 1 FROM "ProblemCompany" pc
      JOIN "Company" c ON c.id = pc."companyId"
      WHERE pc."problemId" = p.id AND c.name = ${company} AND pc.frequency >= ${minFreq})`);
  } else if (company) {
    conds.push(Prisma.sql`EXISTS (SELECT 1 FROM "ProblemCompany" pc
      JOIN "Company" c ON c.id = pc."companyId"
      WHERE pc."problemId" = p.id AND c.name = ${company})`);
  }
  // Per-user status filter (logged-in only).
  if (filters.userId && filters.status) {
    const uid = filters.userId;
    if (filters.status === "solved") {
      conds.push(Prisma.sql`EXISTS (SELECT 1 FROM "UserProblem" up
        WHERE up."problemId" = p.id AND up."userId" = ${uid} AND up.status = 'SOLVED')`);
    } else if (filters.status === "unsolved") {
      conds.push(Prisma.sql`NOT EXISTS (SELECT 1 FROM "UserProblem" up
        WHERE up."problemId" = p.id AND up."userId" = ${uid} AND up.status = 'SOLVED')`);
    } else if (filters.status === "review") {
      conds.push(Prisma.sql`EXISTS (SELECT 1 FROM "UserProblem" up
        WHERE up."problemId" = p.id AND up."userId" = ${uid} AND up."markedReview" = true)`);
    }
  }

  const whereSql =
    conds.length > 0 ? Prisma.sql`WHERE ${Prisma.join(conds, " AND ")}` : Prisma.empty;

  // --- ORDER BY expression (direction from a whitelist, never raw user input) ---
  // Written against the `base` CTE alias `b` so it can drive a window ROW_NUMBER().
  const dirSql = dir === "asc" ? Prisma.sql`ASC` : Prisma.sql`DESC`;
  let orderExpr: Prisma.Sql;
  if (sort === "acceptance") {
    orderExpr = Prisma.sql`b."acceptanceRate" ${dirSql} NULLS LAST, b.id ASC`;
  } else if (sort === "title") {
    orderExpr = Prisma.sql`b.title ${dirSql}, b.id ASC`;
  } else if (sort === "difficulty") {
    // Logical order Easy < Medium < Hard, not alphabetical.
    orderExpr = Prisma.sql`(CASE b.difficulty
        WHEN 'EASY' THEN 0 WHEN 'MEDIUM' THEN 1 WHEN 'HARD' THEN 2 ELSE 3 END)
        ${dirSql}, b.id ASC`;
  } else if (sort === "companies") {
    orderExpr = Prisma.sql`(SELECT COUNT(*) FROM "ProblemCompany" pc
        WHERE pc."problemId" = b.id) ${dirSql}, b.id ASC`;
  } else {
    // frequency (default). With no company, freq is NULL → degrades to id order.
    orderExpr = Prisma.sql`b.freq ${dirSql} NULLS LAST, b.id ASC`;
  }

  const requestedPage = Math.max(1, filters.page ?? 1);
  const offset = (requestedPage - 1) * pageSize;

  // Per-user solved/review state, hydrated in the outer query via a LEFT JOIN
  // (only when logged in) — avoids a separate round-trip for the visible rows.
  const uid = filters.userId;
  const userSelect = uid
    ? Prisma.sql`COALESCE(up.status = 'SOLVED', false) AS solved,
                 COALESCE(up."markedReview", false) AS review`
    : Prisma.sql`false AS solved, false AS review`;
  const userJoin = uid
    ? Prisma.sql`LEFT JOIN "UserProblem" up
                 ON up."problemId" = r.id AND up."userId" = ${uid}`
    : Prisma.empty;

  // --- ONE windowed query: filter + rank + total + paginate + hydrate ---
  // `ranked` is MATERIALIZED so the window (over every matching row) is computed once;
  // the per-row hydration subqueries (companyCount, topics) then run only for the
  // <= pageSize rows that survive the rn range filter.
  const rows = await prisma.$queryRaw<RawProblemRow[]>`
    WITH base AS (
      SELECT p.id, p.title, p.link, p."acceptanceRate",
             d.name AS difficulty,
             ${freqExpr} AS freq
      FROM "Problem" p
      LEFT JOIN "Difficulty" d ON d.id = p."difficultyId"
      ${whereSql}
    ),
    ranked AS MATERIALIZED (
      SELECT b.*,
             CAST(COUNT(*) OVER () AS int) AS total,
             ROW_NUMBER() OVER (ORDER BY ${orderExpr}) AS rn
      FROM base b
    )
    SELECT r.id, r.title, r.link, r."acceptanceRate",
           r.difficulty, r.freq, r.total,
           (SELECT COUNT(*)::int FROM "ProblemCompany" pc
              WHERE pc."problemId" = r.id) AS "companyCount",
           (SELECT COALESCE(array_agg(t.name ORDER BY t.name), ARRAY[]::text[])
              FROM "ProblemTopic" pt JOIN "Topic" t ON t.id = pt."topicId"
              WHERE pt."problemId" = r.id) AS topics,
           ${userSelect}
    FROM ranked r
    ${userJoin}
    WHERE r.rn > ${offset} AND r.rn <= ${offset + pageSize}
    ORDER BY r.rn
  `;

  const total = rows[0]?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(requestedPage, totalPages);

  const items: ProblemListItem[] = rows.map((r) => ({
    id: r.id,
    title: r.title,
    link: r.link,
    acceptanceRate: r.acceptanceRate,
    difficulty: r.difficulty,
    topics: r.topics ?? [],
    companyCount: r.companyCount,
    frequency: r.freq,
    solved: r.solved,
    review: r.review,
  }));

  return { items, total, page, pageSize, totalPages };
}

// --- filter option lists (for the filter bar) ------------------------------

const DIFFICULTY_RANK: Record<string, number> = { EASY: 0, MEDIUM: 1, HARD: 2 };

// The filter option lists are read-only seeded content — they only change on a
// re-seed. They were being queried (3 round-trips) on every page load; cache them
// in Next's data cache instead. Call `revalidateTag("filter-options")` after a
// re-seed to refresh.
export const getFilterOptions = unstable_cache(
  async (): Promise<{
    difficulties: string[];
    topics: string[];
    companies: string[];
  }> => {
    const [difficulties, topics, companies] = await Promise.all([
      prisma.difficulty.findMany({ select: { name: true } }),
      prisma.topic.findMany({ select: { name: true }, orderBy: { name: "asc" } }),
      prisma.company.findMany({ select: { name: true }, orderBy: { name: "asc" } }),
    ]);
    return {
      difficulties: difficulties
        .map((d) => d.name)
        .sort((a, b) => (DIFFICULTY_RANK[a] ?? 9) - (DIFFICULTY_RANK[b] ?? 9)),
      topics: topics.map((t) => t.name),
      companies: companies.map((c) => c.name),
    };
  },
  ["problem-filter-options"],
  { revalidate: 86_400, tags: ["filter-options"] },
);
