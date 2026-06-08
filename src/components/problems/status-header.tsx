"use client";

import { HeaderMenu, MenuItem, MenuDivider } from "@/components/problems/header-menu";
import { useFilterNav } from "@/lib/use-filter-nav";

const STATUSES: { value: string; label: string }[] = [
  { value: "solved", label: "Solved" },
  { value: "unsolved", label: "Unsolved" },
  { value: "review", label: "For review" },
];

// First column ("Done") header: a FILTER menu by per-user status. Logged-in only
// (rendered as plain text for guests, whose progress isn't queryable server-side).
export function StatusHeader({ align = "left" }: { align?: "left" | "right" }) {
  const { get, setParams } = useFilterNav();
  const current = get("status");

  const indicator = current ? (
    <span className="text-indigo-600 dark:text-indigo-400">●</span>
  ) : null;

  return (
    <HeaderMenu label="Done" title="Filter · Status" align={align} indicator={indicator}>
      {(close) => (
        <>
          {STATUSES.map((s) => (
            <MenuItem
              key={s.value}
              active={current === s.value}
              onClick={() => {
                setParams({ status: s.value });
                close();
              }}
            >
              {s.label}
            </MenuItem>
          ))}
          <MenuDivider />
          <MenuItem
            disabled={!current}
            muted
            onClick={() => {
              setParams({ status: null });
              close();
            }}
          >
            No filter
          </MenuItem>
        </>
      )}
    </HeaderMenu>
  );
}
