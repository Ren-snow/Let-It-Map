import Link from "next/link";
import { radius } from "./tokens";
import type { Tag } from "@/server/tag/types";

/** The chip shape, shared with the selectable version in TagPicker. */
export const chipClass = `inline-flex items-center px-3 py-1.5 text-xs font-medium ${radius.control}`;

/**
 * Tags as read-only chips.
 *
 * `max` counts the rest instead of wrapping onto another line, which is what
 * keeps a feed card scannable when someone uses the whole allowance. `href`
 * turns each chip into a link; a card that is a link already must leave it out.
 */
export function TagList({
  tags,
  max,
  href,
}: {
  tags: Tag[];
  max?: number;
  href?: (tag: Tag) => string;
}) {
  if (tags.length === 0) return null;

  const shown = max === undefined ? tags : tags.slice(0, max);
  const hidden = tags.length - shown.length;

  return (
    <div className="flex flex-wrap gap-1.5">
      {shown.map((tag) =>
        href ? (
          <Link
            key={tag.id}
            href={href(tag)}
            className={`${chipClass} bg-surface-alt text-muted transition-colors hover:bg-accent/10 hover:text-accent`}
          >
            {tag.name}
          </Link>
        ) : (
          <span key={tag.id} className={`${chipClass} bg-surface-alt text-muted`}>
            {tag.name}
          </span>
        ),
      )}
      {hidden > 0 && (
        <span className={`${chipClass} text-faint`}>+{hidden}</span>
      )}
    </div>
  );
}
