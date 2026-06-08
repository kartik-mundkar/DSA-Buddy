const STYLES: Record<string, string> = {
  EASY: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300",
  MEDIUM: "bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300",
  HARD: "bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300",
};

export function DifficultyBadge({ difficulty }: { difficulty: string | null }) {
  if (!difficulty) return <span className="text-zinc-400">—</span>;
  const cls = STYLES[difficulty] ?? "bg-zinc-100 text-zinc-700";
  return (
    <span
      className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium capitalize ${cls}`}
    >
      {difficulty.toLowerCase()}
    </span>
  );
}
