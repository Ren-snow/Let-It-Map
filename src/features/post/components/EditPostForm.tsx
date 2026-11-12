"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api/client";
import { Modal } from "@/components/ui/Modal";
import { PlacePill } from "./PlacePill";
import {
  errorBoxClass,
  fieldClass,
  labelClass,
  primaryButtonClass,
  secondaryButtonClass,
} from "./formStyles";

/**
 * One screen, unlike creating a post: the place is already settled, so all
 * that is left is the text. The confirm step stays a modal for the same reason.
 */
export function EditPostForm({
  postId,
  initialValues,
  place,
}: {
  postId: string;
  initialValues: { title: string; description: string };
  place: { name: string; address: string };
}) {
  const router = useRouter();
  const [title, setTitle] = useState(initialValues.title);
  const [description, setDescription] = useState(initialValues.description);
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
        json: { title: title.trim(), description: description.trim() },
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
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setIsConfirming(true);
        }}
        className="rounded-2xl border border-border bg-surface p-6 sm:p-8"
      >
        {error && <div className={`mb-6 ${errorBoxClass}`}>{error}</div>}

        <div className="space-y-5">
          <div>
            <label htmlFor="title" className={labelClass}>
              Title
            </label>
            <input
              id="title"
              type="text"
              required
              maxLength={100}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Abbey Road Studios"
              className={fieldClass}
            />
          </div>

          <div>
            <label htmlFor="description" className={labelClass}>
              Description
            </label>
            <textarea
              id="description"
              required
              maxLength={2000}
              rows={6}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Share your experience at this place..."
              className={`${fieldClass} resize-none`}
            />
          </div>

          <div>
            <span className={labelClass}>Location</span>
            <PlacePill name={place.name} address={place.address} />
            <p className="mt-1.5 text-xs text-faint">
              The place cannot be changed. Create a new post to write about
              somewhere else.
            </p>
          </div>
        </div>

        <div className="mt-8 flex items-center justify-end gap-3">
          <Link href={`/posts/${postId}`} className={secondaryButtonClass}>
            Cancel
          </Link>
          <button
            type="submit"
            disabled={isSubmitting}
            className={primaryButtonClass}
          >
            {isSubmitting ? "Saving..." : "Save changes"}
          </button>
        </div>
      </form>

      {isConfirming && (
        <Modal onClose={() => setIsConfirming(false)}>
          <div className="px-8 py-10">
            <h3 className="text-center font-serif text-xl tracking-tight text-foreground">
              Save changes
            </h3>
            <p className="mt-2 text-center text-sm text-muted">
              Please review your post before saving.
            </p>

            <dl className="mt-6 space-y-4 text-sm">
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
              <div>
                <dt className="font-medium text-foreground">Location</dt>
                <dd className="mt-0.5 text-muted">{place.name}</dd>
              </div>
            </dl>

            <div className="mt-8 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setIsConfirming(false)}
                className={secondaryButtonClass}
              >
                Go Back
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsConfirming(false);
                  void save();
                }}
                className={primaryButtonClass}
              >
                Save
              </button>
            </div>
          </div>
        </Modal>
      )}
    </>
  );
}
