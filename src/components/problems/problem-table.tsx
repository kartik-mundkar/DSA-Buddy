import { DifficultyBadge } from "@/components/difficulty-badge";
import { ProblemActions } from "@/components/problems/problem-actions";
import { SortHeader } from "@/components/problems/sort-header";
import { DifficultyHeader } from "@/components/problems/difficulty-header";
import { StatusHeader } from "@/components/problems/status-header";
import type { ProblemListItem } from "@/lib/problems";
import type { ProblemUserState } from "@/lib/user-progress";

function formatAcceptance(rate: number | null): string {
  if (rate == null) return "—";
  return `${(rate * 100).toFixed(1)}%`;
}

export function ProblemTable({
  items,
  showFrequency = false,
  isAuthenticated = false,
  userStates,
}: {
  items: ProblemListItem[];
  showFrequency?: boolean;
  isAuthenticated?: boolean;
  userStates?: Map<number, ProblemUserState>;
}) {
  if (items.length === 0) {
    return (
      <p className="py-16 text-center text-zinc-500">
        No problems match these filters.
      </p>
    );
  }

  return (
    <div className="overflow-x-auto rounded-lg border border-zinc-200 dark:border-zinc-800">
      <table className="w-full text-left text-sm">
        <thead className="bg-zinc-50 text-xs uppercase tracking-wide text-zinc-500 dark:bg-zinc-900">
          <tr>
            <th className="px-4 py-3 font-medium">
              {isAuthenticated ? <StatusHeader /> : "Done"}
            </th>
            <th className="px-4 py-3 font-medium">
              <SortHeader column="title" label="Title" />
            </th>
            <th className="px-4 py-3 font-medium">
              <DifficultyHeader />
            </th>
            {showFrequency && (
              <th className="px-4 py-3 text-right font-medium">
                <SortHeader column="frequency" label="Frequency" align="right" />
              </th>
            )}
            <th className="px-4 py-3 font-medium">
              <SortHeader column="acceptance" label="Acceptance" />
            </th>
            <th className="px-4 py-3 font-medium">Topics</th>
            <th className="px-4 py-3 text-right font-medium">
              <SortHeader column="companies" label="Companies" align="right" />
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
          {items.map((p) => (
            <tr key={p.id} className="hover:bg-zinc-50 dark:hover:bg-zinc-900/50">
              <td className="px-4 py-3">
                <ProblemActions
                  problemId={p.id}
                  isAuthenticated={isAuthenticated}
                  initialSolved={userStates?.get(p.id)?.solved ?? false}
                  initialReview={userStates?.get(p.id)?.review ?? false}
                />
              </td>
              <td className="px-4 py-3 font-medium">
                {p.link ? (
                  <a
                    href={p.link}
                    target="_blank"
                    rel="noreferrer"
                    className="text-indigo-600 hover:underline dark:text-indigo-400"
                  >
                    {p.title}
                  </a>
                ) : (
                  p.title
                )}
              </td>
              <td className="px-4 py-3">
                <DifficultyBadge difficulty={p.difficulty} />
              </td>
              {showFrequency && (
                <td className="px-4 py-3 text-right tabular-nums text-zinc-600 dark:text-zinc-400">
                  {p.frequency == null ? "—" : p.frequency.toFixed(0)}
                </td>
              )}
              <td className="px-4 py-3 tabular-nums text-zinc-600 dark:text-zinc-400">
                {formatAcceptance(p.acceptanceRate)}
              </td>
              <td className="px-4 py-3">
                <div className="flex flex-wrap gap-1">
                  {p.topics.slice(0, 3).map((t) => (
                    <span
                      key={t}
                      className="rounded bg-zinc-100 px-1.5 py-0.5 text-xs text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300"
                    >
                      {t}
                    </span>
                  ))}
                  {p.topics.length > 3 && (
                    <span className="text-xs text-zinc-400">
                      +{p.topics.length - 3}
                    </span>
                  )}
                </div>
              </td>
              <td className="px-4 py-3 text-right tabular-nums text-zinc-600 dark:text-zinc-400">
                {p.companyCount}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
