"use client";

import { useEffect, useState } from "react";
import { useFilterNav, FILTER_KEYS } from "@/lib/use-filter-nav";

type Props = {
  companies: string[];
  topics: string[];
};

const inputCls =
  "rounded-md border border-zinc-300 bg-white px-2.5 py-1.5 text-sm outline-none focus:border-indigo-500 dark:border-zinc-700 dark:bg-zinc-900";
const labelCls = "flex flex-col gap-1 text-xs font-medium text-zinc-500";

export function FilterBar({ companies, topics }: Props) {
  const { get, setParams, clearKeys, searchParams } = useFilterNav();

  // Local state for inputs that commit on submit/release rather than per keystroke.
  const [q, setQ] = useState(get("q"));
  const [freq, setFreq] = useState(get("minFreq") || "0");
  const [company, setCompany] = useState(get("company"));

  // Re-sync local inputs when the URL changes elsewhere (e.g. Clear all).
  useEffect(() => {
    setQ(searchParams.get("q") ?? "");
    setFreq(searchParams.get("minFreq") ?? "0");
    setCompany(searchParams.get("company") ?? "");
  }, [searchParams]);

  const hasFilters = FILTER_KEYS.some((k) => !!get(k));

  const commitCompany = (value: string) => {
    if (value === "" || companies.includes(value)) {
      // Frequency is per-company, so clearing the company also clears any min-freq.
      setParams(value ? { company: value } : { company: null, minFreq: null });
    }
  };

  return (
    <div className="mb-6 flex flex-wrap items-end gap-3">
      {/* Title search */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setParams({ q: q || null });
        }}
        className={labelCls}
      >
        <span>Search</span>
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Problem title…"
          className={`${inputCls} w-48`}
        />
      </form>

      {/* Company (searchable via datalist) */}
      <label className={labelCls}>
        <span>Company</span>
        <input
          list="company-options"
          value={company}
          onChange={(e) => {
            setCompany(e.target.value);
            commitCompany(e.target.value);
          }}
          placeholder="All companies"
          className={`${inputCls} w-48`}
        />
        <datalist id="company-options">
          {companies.map((c) => (
            <option key={c} value={c} />
          ))}
        </datalist>
      </label>

      {/* Difficulty & Status are filtered from their column header menus. */}

      {/* Topic */}
      <label className={labelCls}>
        <span>Topic</span>
        <select
          value={get("topic")}
          onChange={(e) => setParams({ topic: e.target.value || null })}
          className={inputCls}
        >
          <option value="">All</option>
          {topics.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
      </label>

      {/* Min frequency — only meaningful when a company is selected (per-company freq) */}
      {company && (
        <label className={labelCls}>
          <span>
            Min frequency: <span className="text-zinc-900 dark:text-zinc-100">{freq}</span>
          </span>
          <input
            type="range"
            min={0}
            max={100}
            step={5}
            value={freq}
            onChange={(e) => setFreq(e.target.value)}
            onPointerUp={() => setParams({ minFreq: freq === "0" ? null : freq })}
            onKeyUp={() => setParams({ minFreq: freq === "0" ? null : freq })}
            className="w-40 accent-indigo-600"
          />
        </label>
      )}

      {hasFilters && (
        <button
          type="button"
          onClick={() => clearKeys(FILTER_KEYS)}
          className="rounded-md border border-zinc-300 px-2.5 py-1.5 text-sm text-zinc-600 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-900"
        >
          Clear all filters
        </button>
      )}
    </div>
  );
}
