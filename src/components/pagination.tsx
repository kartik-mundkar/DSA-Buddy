import Link from "next/link";

/**
 * Server-rendered pagination. Builds hrefs by merging the target page into the
 * existing query params (so future filters survive page changes).
 */
export function Pagination({
  page,
  totalPages,
  total,
  pageSize,
  baseParams = {},
}: {
  page: number;
  totalPages: number;
  total: number;
  pageSize: number;
  baseParams?: Record<string, string>;
}) {
  const hrefFor = (target: number) => {
    const sp = new URLSearchParams(baseParams);
    sp.set("page", String(target));
    return `?${sp.toString()}`;
  };

  const start = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const end = Math.min(page * pageSize, total);

  const prevDisabled = page <= 1;
  const nextDisabled = page >= totalPages;

  const linkCls =
    "rounded-md border border-zinc-200 px-3 py-1.5 text-sm hover:bg-zinc-50 dark:border-zinc-800 dark:hover:bg-zinc-900";
  const disabledCls =
    "rounded-md border border-zinc-100 px-3 py-1.5 text-sm text-zinc-300 dark:border-zinc-900 dark:text-zinc-700";

  return (
    <div className="flex items-center justify-between pt-4">
      <p className="text-sm text-zinc-500">
        Showing <span className="font-medium">{start}</span>–
        <span className="font-medium">{end}</span> of{" "}
        <span className="font-medium">{total}</span>
      </p>
      <div className="flex items-center gap-2">
        {prevDisabled ? (
          <span className={disabledCls}>Previous</span>
        ) : (
          <Link href={hrefFor(page - 1)} className={linkCls}>
            Previous
          </Link>
        )}
        <span className="text-sm text-zinc-500">
          Page {page} of {totalPages}
        </span>
        {nextDisabled ? (
          <span className={disabledCls}>Next</span>
        ) : (
          <Link href={hrefFor(page + 1)} className={linkCls}>
            Next
          </Link>
        )}
      </div>
    </div>
  );
}
