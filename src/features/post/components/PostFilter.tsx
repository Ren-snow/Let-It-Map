"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { SlidersHorizontal, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { TagPicker } from "@/components/ui/TagPicker";
import { chipClass } from "@/components/ui/TagList";
import { radius } from "@/components/ui/tokens";
import type { PostSince } from "@/server/schema/post";
import type { Tag } from "@/server/tag/types";
import { listHref, type PostListQuery } from "../listQuery";

const SINCE_OPTIONS: { value: PostSince | undefined; label: string }[] = [
  { value: undefined, label: "Any time" },
  { value: "week", label: "Past week" },
  { value: "month", label: "Past month" },
  { value: "year", label: "Past year" },
];

function sinceLabel(since: PostSince) {
  return SINCE_OPTIONS.find((option) => option.value === since)?.label;
}

/**
 * The Filter button, the filters in force, and the dialog that edits them.
 *
 * The dialog edits a draft and applies it once, so picking three tags costs
 * one server render rather than three. The chips outside it each drop a single
 * filter, which is the edit people make most and needs no dialog.
 */
export function PostFilter({
  tags,
  query,
}: {
  /** The whole vocabulary. */
  tags: Tag[];
  query: PostListQuery;
}) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [draftTagIds, setDraftTagIds] = useState<string[]>([]);
  const [draftSince, setDraftSince] = useState<PostSince | undefined>();

  const selectedTags = tags.filter((tag) => query.tags.includes(tag.slug));
  const activeCount = selectedTags.length + (query.since ? 1 : 0);

  function open() {
    setDraftTagIds(selectedTags.map((tag) => tag.id));
    setDraftSince(query.since);
    setIsOpen(true);
  }

  function apply() {
    setIsOpen(false);
    router.push(
      listHref({
        tab: query.tab,
        // Filtering the vocabulary keeps the URL in seeded order, whatever
        // order the chips were tapped in.
        tags: tags
          .filter((tag) => draftTagIds.includes(tag.id))
          .map((tag) => tag.slug),
        since: draftSince,
      }),
    );
  }

  const removableChip = `${chipClass} gap-1 bg-accent/10 text-accent transition-colors hover:bg-accent/20`;

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" variant="outline" size="sm" onClick={open}>
          <SlidersHorizontal className="h-4 w-4" />
          Filter
          {activeCount > 0 && (
            <span
              className={`ml-0.5 min-w-5 bg-accent px-1.5 text-xs leading-5 text-white ${radius.round}`}
            >
              {activeCount}
            </span>
          )}
        </Button>

        {selectedTags.map((tag) => (
          <Link
            key={tag.id}
            href={listHref({
              ...query,
              tags: query.tags.filter((slug) => slug !== tag.slug),
            })}
            aria-label={`Remove ${tag.name} filter`}
            className={removableChip}
          >
            {tag.name}
            <X className="h-3 w-3" />
          </Link>
        ))}

        {query.since && (
          <Link
            href={listHref({ ...query, since: undefined })}
            aria-label="Remove date filter"
            className={removableChip}
          >
            {sinceLabel(query.since)}
            <X className="h-3 w-3" />
          </Link>
        )}
      </div>

      {isOpen && (
        <Modal onClose={() => setIsOpen(false)}>
          <div className="px-6 py-6">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-xl tracking-tight text-foreground">
                Filter posts
              </h2>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Close"
                className={`cursor-pointer p-1.5 text-muted transition-colors hover:bg-surface-alt hover:text-foreground ${radius.round}`}
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-6">
              <TagPicker
                label="Tags"
                tags={tags}
                selected={draftTagIds}
                onChange={setDraftTagIds}
              />
            </div>

            <fieldset className="mt-6">
              <legend className="mb-1.5 text-sm font-medium text-foreground">
                Posted
              </legend>
              <div className="flex flex-wrap gap-2">
                {SINCE_OPTIONS.map((option) => {
                  const isOn = draftSince === option.value;

                  return (
                    <button
                      key={option.label}
                      type="button"
                      aria-pressed={isOn}
                      onClick={() => setDraftSince(option.value)}
                      className={`${chipClass} cursor-pointer transition-colors active:scale-[0.98] ${
                        isOn
                          ? "bg-accent text-white"
                          : "border border-border text-foreground hover:bg-surface-alt"
                      }`}
                    >
                      {option.label}
                    </button>
                  );
                })}
              </div>
            </fieldset>

            <div className="mt-8 flex justify-between gap-3">
              <Button
                type="button"
                variant="ghost"
                onClick={() => {
                  setDraftTagIds([]);
                  setDraftSince(undefined);
                }}
              >
                Clear
              </Button>
              <Button type="button" onClick={apply}>
                Show posts
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </>
  );
}
