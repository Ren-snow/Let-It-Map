import { radius } from "./tokens";
import type { Tag } from "@/server/tag/types";

/** The chip shape, shared with the selectable version in TagPicker. */
export const chipClass = `inline-flex items-center px-3 py-1.5 text-xs font-medium ${radius.control}`;

/**
 * Tags as read-only chips.
 *
 * `max` counts the rest instead of wrapping onto another line, which is what
 * keeps a feed card scannable when someone uses the whole allowance.
 */
export function TagList({ tags, max }: { tags: Tag[]; max?: number }) {
  if (tags.length === 0) return null;

  const shown = max === undefined ? tags : tags.slice(0, max);
  const hidden = tags.length - shown.length;

  return (
    <div className="flex flex-wrap gap-1.5">
      {shown.map((tag) => (
        <span key={tag.id} className={`${chipClass} bg-surface-alt text-muted`}>
          {tag.name}
        </span>
      ))}
      {hidden > 0 && (
        <span className={`${chipClass} text-faint`}>+{hidden}</span>
      )}
    </div>
  );
}
