"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api/client";
import { Button, buttonClass } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { ErrorMessage } from "@/components/ui/ErrorMessage";
import { TextField, labelClass } from "@/components/ui/TextField";
import { TextArea } from "@/components/ui/TextArea";
import { TagPicker } from "@/components/ui/TagPicker";
import { TagList } from "@/components/ui/TagList";
import { MAX_POST_TAGS } from "@/server/schema/post";
import { PlacePill } from "./PlacePill";
import type { Tag } from "@/server/tag/types";

const DESCRIPTION_LIMIT = 2000;

/**
 * One screen, unlike creating a post: the place is already settled, so all
 * that is left is the text. The confirm step stays a modal for the same reason.
 */
export function EditPostForm({
  postId,
  initialValues,
  place,
  tags,
}: {
  postId: string;
  initialValues: { title: string; description: string; tagIds: string[] };
  place: { name: string; address: string };
  tags: Tag[];
}) {
  const router = useRouter();
  const [title, setTitle] = useState(initialValues.title);
  const [description, setDescription] = useState(initialValues.description);
  const [tagIds, setTagIds] = useState(initialValues.tagIds);
  const [isConfirming, setIsConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function save() {
    setIsSubmitting(true);
    setError(null);

    try {
      // The place is fixed, so only what the author wrote is sent.
      const response = await api.api.posts[":id"].$put({
        param: { id: postId },
        json: { title: title.trim(), description: description.trim(), tagIds },
      });

      if (!response.ok) {
        const body = (await response.json()) as { error?: string };
        setError(body.error ?? "Could not save the post");
        setIsSubmitting(false);
        return;
      }

      router.push(`/posts/${postId}`);
      router.refresh();
    } catch {
      setError("Could not reach the server. Please try again.");
      setIsSubmitting(false);
    }
  }

  return (
    <>
      <Card padding="lg">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setIsConfirming(true);
          }}
        >
          {error && <ErrorMessage className="mb-6">{error}</ErrorMessage>}

          <div className="space-y-5">
            <TextField
              id="title"
              label="Title"
              required
              maxLength={100}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Abbey Road Studios"
            />

            <TextArea
              id="description"
              label="Description"
              required
              rows={6}
              maxLength={DESCRIPTION_LIMIT}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Share your experience at this place..."
            />

            <TagPicker
              tags={tags}
              selected={tagIds}
              onChange={setTagIds}
              max={MAX_POST_TAGS}
            />

            <div>
              <span className={labelClass}>Location</span>
              <PlacePill name={place.name} address={place.address} />
            </div>
          </div>

          <div className="mt-8 flex items-center justify-end gap-3">
            <Link
              href={`/posts/${postId}`}
              className={buttonClass({ variant: "ghost" })}
            >
              Cancel
            </Link>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Saving..." : "Save changes"}
            </Button>
          </div>
        </form>
      </Card>

      {isConfirming && (
        <ConfirmDialog
          title="Save changes"
          description="Please review your post before saving."
          confirmLabel="Save"
          pendingLabel="Saving..."
          cancelLabel="Go back"
          onConfirm={() => {
            setIsConfirming(false);
            void save();
          }}
          onClose={() => setIsConfirming(false)}
        >
          <dl className="space-y-4 text-sm">
            <div>
              <dt className="font-medium text-foreground">Title</dt>
              <dd className="mt-0.5 text-muted">{title}</dd>
            </div>
            <div>
              <dt className="font-medium text-foreground">Description</dt>
              <dd className="mt-0.5 whitespace-pre-wrap text-muted">
                {description}
              </dd>
            </div>
            {tagIds.length > 0 && (
              <div>
                <dt className="font-medium text-foreground">Tags</dt>
                <dd className="mt-1.5">
                  <TagList tags={tags.filter((tag) => tagIds.includes(tag.id))} />
                </dd>
              </div>
            )}
            <div>
              <dt className="font-medium text-foreground">Location</dt>
              <dd className="mt-0.5 text-muted">{place.name}</dd>
            </div>
          </dl>
        </ConfirmDialog>
      )}
    </>
  );
}
