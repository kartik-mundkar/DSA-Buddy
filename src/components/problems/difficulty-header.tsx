"use client";

import { HeaderMenu, MenuItem, MenuDivider } from "@/components/problems/header-menu";
import { useFilterNav } from "@/lib/use-filter-nav";

const DIFFICULTIES: { value: string; label: string; dot: string }[] = [
  { value: "EASY", label: "Easy", dot: "bg-emerald-500" },
  { value: "MEDIUM", label: "Medium", dot: "bg-amber-500" },
  { value: "HARD", label: "Hard", dot: "bg-rose-500" },
];

// Difficulty column header: a FILTER menu (Easy / Medium / Hard) rather than a
// sort menu. Sets the `difficulty` query param; "Clear filter" removes it.
export function DifficultyHeader({ align = "left" }: { align?: "left" | "right" }) {
  const { get, setParams } = useFilterNav();
  const current = get("difficulty");

  const setDifficulty = (value: string | null) => setParams({ difficulty: value });

  const indicator = current ? (
    <span className="text-indigo-600 dark:text-indigo-400">●</span>
  ) : null;

  return (
    <HeaderMenu
      label="Difficulty"
      title="Filter · Difficulty"
      align={align}
      indicator={indicator}
    >
      {(close) => (
        <>
          {DIFFICULTIES.map((d) => (
            <MenuItem
              key={d.value}
              active={current === d.value}
              onClick={() => {
                setDifficulty(d.value);
                close();
              }}
            >
              <span className="flex items-center gap-2">
                <span className={`inline-block h-2 w-2 rounded-full ${d.dot}`} />
                {d.label}
              </span>
            </MenuItem>
          ))}
          <MenuDivider />
          <MenuItem
            disabled={!current}
            muted
            onClick={() => {
              setDifficulty(null);
              close();
            }}
          >
            Clear filter
          </MenuItem>
        </>
      )}
    </HeaderMenu>
  );
}
