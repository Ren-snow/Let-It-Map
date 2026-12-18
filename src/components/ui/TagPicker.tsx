"use client";

import { chipClass } from "./TagList";
import type { Tag } from "@/server/tag/types";

/**
 * The whole vocabulary, laid out at once, one tap per tag.
 *
 * Short enough that hiding it behind a search box or a sheet would only add
 * taps. The order is the seeded one and never moves, so the chips become
 * muscle memory for someone posting often.
 *
 * At the cap the unpicked chips go flat rather than silently ignoring a tap,
 * and the counter appears with the first pick so the limit is never a surprise.
 * Without `max` there is no cap and no counter, as when filtering by tags.
 */
export function TagPicker({
  tags,
  selected,
  onChange,
  max,
  label = (
    <>
      Tags <span className="font-normal text-faint">(optional)</span>
    </>
  ),
}: {
  tags: Tag[];
  selected: string[];
  onChange: (tagIds: string[]) => void;
  max?: number;
  label?: React.ReactNode;
}) {
  const isFull = max !== undefined && selected.length >= max;

  function toggle(tagId: string) {
    onChange(
      selected.includes(tagId)
        ? selected.filter((id) => id !== tagId)
        : [...selected, tagId],
    );
  }

  return (
    <div>
      {/* A flex row rather than TextField's labelClass, which is a block. */}
      <div className="mb-1.5 flex items-baseline justify-between gap-3">
        <span className="text-sm font-medium text-foreground">{label}</span>
        {max !== undefined && selected.length > 0 && (
          <span className="text-xs text-faint">
            {selected.length} / {max}
          </span>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        {tags.map((tag) => {
          const isOn = selected.includes(tag.id);

          return (
            <button
              key={tag.id}
              type="button"
              aria-pressed={isOn}
              disabled={isFull && !isOn}
              onClick={() => toggle(tag.id)}
              className={`${chipClass} cursor-pointer transition-colors active:scale-[0.98] disabled:pointer-events-none disabled:opacity-40 ${
                isOn
                  ? "bg-accent text-white"
                  : "border border-border text-foreground hover:bg-surface-alt"
              }`}
            >
              {tag.name}
            </button>
          );
        })}
      </div>
    </div>
  );
}
