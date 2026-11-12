"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api/client";
import { StepIndicator } from "./StepIndicator";
import { PlacePickerStep } from "./PlacePickerStep";
import { PostDetailsStep } from "./PostDetailsStep";
import { PostReviewStep } from "./PostReviewStep";
import {
  errorBoxClass,
  primaryButtonClass,
  secondaryButtonClass,
} from "./formStyles";
import type { PlaceDetails } from "@/types/common";

const LAST_STEP = 3;

/**
 * Place, then writing, then review.
 *
 * The step lives in state rather than the URL: stepping back must not lose the
 * draft, and a half-written post is nothing to share or bookmark. It also means
 * no step can be reached before the one it depends on.
 */
export function CreatePostFlow({
  initialPlace,
}: {
  initialPlace: PlaceDetails | null;
}) {
  const router = useRouter();
  // "Post here" on the map arrives with the place already chosen.
  const [step, setStep] = useState(initialPlace ? 2 : 1);
  const [place, setPlace] = useState(initialPlace);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isWritten = title.trim() !== "" && description.trim() !== "";
  const canGoOn = step === 1 ? place !== null : isWritten;

  async function publish() {
    if (!place) return;

    setIsSubmitting(true);
    setError(null);

    try {
      const response = await api.api.posts.$post({
        json: {
          title: title.trim(),
          description: description.trim(),
          location: {
            placeId: place.placeId,
            name: place.name,
            address: place.address,
            latitude: place.lat,
            longitude: place.lng,
          },
        },
      });

      if (!response.ok) {
        const body = (await response.json()) as { error?: string };
        setError(body.error ?? "Could not create the post");
        setIsSubmitting(false);
        return;
      }

      // The feed is a server component, so refresh before navigating to it.
      // isSubmitting stays true so the button cannot fire twice mid-navigation.
      router.push("/posts");
      router.refresh();
    } catch {
      setError("Could not reach the server. Please try again.");
      setIsSubmitting(false);
    }
  }

  return (
    <div>
      <StepIndicator current={step} />

      <div className="mt-8">
        {error && <div className={`mb-6 ${errorBoxClass}`}>{error}</div>}

        {step === 1 && <PlacePickerStep place={place} onSelect={setPlace} />}

        {step === 2 && place && (
          <PostDetailsStep
            place={place}
            title={title}
            description={description}
            onTitleChange={setTitle}
            onDescriptionChange={setDescription}
          />
        )}

        {step === 3 && place && (
          <PostReviewStep
            draft={{ place, title: title.trim(), description: description.trim() }}
          />
        )}
      </div>

      {/* Sticky above the tab bar, so the next action survives the keyboard. */}
      <div className="sticky bottom-nav -mx-5 mt-8 flex items-center gap-3 border-t border-border bg-background/90 px-5 py-4 backdrop-blur-xl">
        {step === 1 ? (
          <Link href="/posts" className={secondaryButtonClass}>
            Cancel
          </Link>
        ) : (
          <button
            type="button"
            onClick={() => setStep(step - 1)}
            className={secondaryButtonClass}
          >
            Back
          </button>
        )}

        {step < LAST_STEP ? (
          <button
            type="button"
            disabled={!canGoOn}
            onClick={() => setStep(step + 1)}
            className={`flex-1 ${primaryButtonClass}`}
          >
            Next
          </button>
        ) : (
          <button
            type="button"
            disabled={isSubmitting}
            onClick={() => void publish()}
            className={`flex-1 ${primaryButtonClass}`}
          >
            {isSubmitting ? "Publishing..." : "Publish"}
          </button>
        )}
      </div>
    </div>
  );
}
