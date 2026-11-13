"use client";

import { TextField } from "@/components/ui/TextField";
import { TextArea } from "@/components/ui/TextArea";
import { PlacePill } from "./PlacePill";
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

      <TextField
        id="title"
        label="Title"
        value={title}
        onChange={(e) => onTitleChange(e.target.value)}
        maxLength={100}
        placeholder="e.g. Walked the crossing at 7am"
      />

      <TextArea
        id="description"
        label="Description"
        value={description}
        onChange={(e) => onDescriptionChange(e.target.value)}
        maxLength={DESCRIPTION_LIMIT}
        rows={7}
        placeholder="Share your experience at this place..."
      />
    </div>
  );
}
