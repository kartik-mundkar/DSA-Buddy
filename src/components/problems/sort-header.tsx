"use client";

import { HeaderMenu, MenuItem, MenuDivider } from "@/components/problems/header-menu";
import { useFilterNav } from "@/lib/use-filter-nav";
import {
  DEFAULT_SORT,
  DEFAULT_DIR,
  type SortKey,
  type SortDir,
} from "@/lib/problem-sort";

// Human-readable direction labels per column.
const DIR_LABELS: Record<SortKey, { asc: string; desc: string }> = {
  title: { asc: "A → Z", desc: "Z → A" },
  difficulty: { asc: "Easy → Hard", desc: "Hard → Easy" },
  frequency: { asc: "Low → High", desc: "High → Low" },
  acceptance: { asc: "Low → High", desc: "High → Low" },
  companies: { asc: "Fewest → Most", desc: "Most → Fewest" },
};

export function SortHeader({
  column,
  label,
  align = "left",
}: {
  column: SortKey;
  label: string;
  align?: "left" | "right";
}) {
  const { get, setParams } = useFilterNav();

  const currentSort = (get("sort") as SortKey) || DEFAULT_SORT;
  const currentDir = (get("dir") as SortDir) || DEFAULT_DIR;
  const active = currentSort === column;
  const labels = DIR_LABELS[column];

  const apply = (dir: SortDir) => setParams({ sort: column, dir });
  const clearSort = () => setParams({ sort: null, dir: null });

  const indicator = active ? (
    <span className="text-indigo-600 dark:text-indigo-400">
      {currentDir === "asc" ? "↑" : "↓"}
    </span>
  ) : null;

  return (
    <HeaderMenu label={label} title={`Sort · ${label}`} align={align} indicator={indicator}>
      {(close) => (
        <>
          <MenuItem
            active={active && currentDir === "asc"}
            onClick={() => {
              apply("asc");
              close();
            }}
          >
            {labels.asc}
          </MenuItem>
          <MenuItem
            active={active && currentDir === "desc"}
            onClick={() => {
              apply("desc");
              close();
            }}
          >
            {labels.desc}
          </MenuItem>
          <MenuDivider />
          <MenuItem
            disabled={!active}
            muted
            onClick={() => {
              clearSort();
              close();
            }}
          >
            Clear sort
          </MenuItem>
        </>
      )}
    </HeaderMenu>
  );
}
