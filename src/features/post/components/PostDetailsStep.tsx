"use client";

import { PlacePill } from "./PlacePill";
import { fieldClass, labelClass } from "./formStyles";
import type { PlaceDetails } from "@/types/common";

const DESCRIPTION_LIMIT = 2000;

/** Step 2 — the place is settled, so this step is only about the writing. */
export function PostDetailsStep({
  place,
  title,
  description,
  onTitleChange,
  onDescriptionChange,
}: {
  place: PlaceDetails;
  title: string;
  description: string;
  onTitleChange: (value: string) => void;
  onDescriptionChange: (value: string) => void;
}) {
  return (
    <div className="space-y-5">
      <PlacePill name={place.name} address={place.address} />

      <div>
        <label htmlFor="title" className={labelClass}>
          Title
        </label>
        <input
          id="title"
          type="text"
          value={title}
          onChange={(e) => onTitleChange(e.target.value)}
          maxLength={100}
          placeholder="e.g. Walked the crossing at 7am"
          className={fieldClass}
        />
      </div>

      <div>
        <label htmlFor="description" className={labelClass}>
          Description
        </label>
        <textarea
          id="description"
          value={description}
          onChange={(e) => onDescriptionChange(e.target.value)}
          maxLength={DESCRIPTION_LIMIT}
          rows={7}
          placeholder="Share your experience at this place..."
          className={`${fieldClass} resize-none`}
        />
        <p className="mt-1.5 text-right text-xs text-faint">
          {description.length} / {DESCRIPTION_LIMIT}
        </p>
      </div>
    </div>
  );
}
