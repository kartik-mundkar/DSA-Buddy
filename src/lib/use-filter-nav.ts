"use client";

import { useRouter, usePathname, useSearchParams } from "next/navigation";

// Filter params that the universal "Clear all filters" button removes
// (sort/dir are intentionally preserved).
export const FILTER_KEYS = [
  "q",
  "company",
  "topic",
  "difficulty",
  "status",
  "minFreq",
];

/**
 * Single source of truth for reading/updating filter & sort URL params from
 * client components. URLs are always built from the LIVE useSearchParams() at
 * call time, so filters set by different controls reliably combine (no stale
 * prop snapshots dropping a just-applied filter).
 */
export function useFilterNav() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const get = (key: string) => searchParams.get(key) ?? "";

  function push(next: URLSearchParams) {
    next.delete("page"); // any filter/sort change returns to page 1
    const qs = next.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname);
  }

  function setParams(updates: Record<string, string | null>) {
    const next = new URLSearchParams(searchParams.toString());
    for (const [k, v] of Object.entries(updates)) {
      if (v === null || v === "") next.delete(k);
      else next.set(k, v);
    }
    push(next);
  }

  function clearKeys(keys: string[]) {
    const next = new URLSearchParams(searchParams.toString());
    keys.forEach((k) => next.delete(k));
    push(next);
  }

  return { get, setParams, clearKeys, searchParams };
}
