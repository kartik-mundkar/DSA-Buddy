import {
  getProblems,
  getFilterOptions,
  DEFAULT_PAGE_SIZE,
  SORT_KEYS,
  type ProblemFilters,
  type SortKey,
  type SortDir,
  type StatusFilter,
} from "@/lib/problems";
import { ProblemTable } from "@/components/problems/problem-table";
import { Pagination } from "@/components/pagination";
import { FilterBar } from "@/components/problems/filter-bar";
import { auth } from "@/auth";
import type { ProblemUserState } from "@/lib/user-progress";

export const metadata = {
  title: "Problems · DSAPrep",
};

function first(v: string | string[] | undefined): string | undefined {
  return Array.isArray(v) ? v[0] : v;
}

export default async function ProblemsPage(props: PageProps<"/problems">) {
  const sp = await props.searchParams;
  const session = await auth();
  const userId = session?.user?.id;

  const sortRaw = first(sp.sort);
  const dirRaw = first(sp.dir);
  const statusRaw = first(sp.status);
  const status = (["solved", "unsolved", "review"] as const).includes(
    statusRaw as StatusFilter,
  )
    ? (statusRaw as StatusFilter)
    : undefined;

  const filters: ProblemFilters = {
    company: first(sp.company),
    difficulty: first(sp.difficulty),
    topic: first(sp.topic),
    q: first(sp.q),
    minFreq: sp.minFreq ? Number.parseFloat(first(sp.minFreq)!) : undefined,
    sort: SORT_KEYS.includes(sortRaw as SortKey) ? (sortRaw as SortKey) : undefined,
    dir: dirRaw === "asc" || dirRaw === "desc" ? (dirRaw as SortDir) : undefined,
    page: Math.max(1, Number.parseInt(first(sp.page) ?? "1", 10) || 1),
    pageSize: DEFAULT_PAGE_SIZE,
    // Status filter only applies to logged-in users.
    userId: userId,
    status: userId ? status : undefined,
  };

  const [{ items, total, page, totalPages, pageSize }, options] = await Promise.all([
    getProblems(filters),
    getFilterOptions(),
  ]);

  // Per-user solved/review state now comes back with the listing itself
  // (no separate query), so just project it into the map the table expects.
  const userStates = userId
    ? new Map<number, ProblemUserState>(
        items.map((i) => [i.id, { solved: i.solved, review: i.review }]),
      )
    : undefined;

  // Carry every active param (except page) into pagination links so the
  // current filters/sort survive page changes (server-rendered links).
  const baseParams: Record<string, string> = {};
  for (const [k, v] of Object.entries(sp)) {
    const val = first(v);
    if (val && k !== "page") baseParams[k] = val;
  }

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight">Problems</h1>
        <p className="text-sm text-zinc-500">
          {total.toLocaleString()} of 1,820 problems match
        </p>
      </div>

      <FilterBar companies={options.companies} topics={options.topics} />

      <ProblemTable
        items={items}
        showFrequency={!!filters.company}
        isAuthenticated={!!userId}
        userStates={userStates}
      />

      <Pagination
        page={page}
        totalPages={totalPages}
        total={total}
        pageSize={pageSize}
        baseParams={baseParams}
      />
    </main>
  );
}
