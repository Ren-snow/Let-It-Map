import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { buttonClass } from "./Button";

const STEP = buttonClass({ variant: "outline", size: "sm" });
/** Same box, but it goes nowhere — so it reads as unavailable, not clickable. */
const STEP_SPENT = `${STEP} cursor-default text-faint hover:bg-surface`;

export function Pagination({
  page,
  totalPages,
  basePath,
  params,
}: {
  page: number;
  totalPages: number;
  basePath: string;
  /** Anything that has to survive paging, such as the current tab. */
  params?: Record<string, string>;
}) {
  if (totalPages <= 1) return null;

  function buildHref(target: number) {
    const query = new URLSearchParams({ ...params, page: String(target) });
    return `${basePath}?${query.toString()}`;
  }

  return (
    <div className="flex items-center justify-center gap-3 pt-2">
      {page > 1 ? (
        <Link href={buildHref(page - 1)} className={STEP}>
          <ChevronLeft className="h-4 w-4" />
          Previous
        </Link>
      ) : (
        <span className={STEP_SPENT}>
          <ChevronLeft className="h-4 w-4" />
          Previous
        </span>
      )}

      <span className="text-sm text-muted">
        Page {page} of {totalPages}
      </span>

      {page < totalPages ? (
        <Link href={buildHref(page + 1)} className={STEP}>
          Next
          <ChevronRight className="h-4 w-4" />
        </Link>
      ) : (
        <span className={STEP_SPENT}>
          Next
          <ChevronRight className="h-4 w-4" />
        </span>
      )}
    </div>
  );
}
