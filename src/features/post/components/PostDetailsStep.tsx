"use client";

import { TextField } from "@/components/ui/TextField";
import { TextArea } from "@/components/ui/TextArea";
import { TagPicker } from "@/components/ui/TagPicker";
import { MAX_POST_TAGS } from "@/server/schema/post";
import { PlacePill } from "./PlacePill";
import type { PlaceDetails } from "@/types/common";
import type { Tag } from "@/server/tag/types";

const DESCRIPTION_LIMIT = 2000;

/**
 * Step 2 — the place is settled, so this step is the writing and the tags.
 *
 * Tags sit here rather than in a step of their own: an extra screen would cost
 * everybody a tap, including the people who skip tagging altogether.
 */
export function PostDetailsStep({
  place,
  title,
  description,
  tags,
  selectedTagIds,
  onTitleChange,
  onDescriptionChange,
  onTagsChange,
}: {
  place: PlaceDetails;
  title: string;
  description: string;
  tags: Tag[];
  selectedTagIds: string[];
  onTitleChange: (value: string) => void;
  onDescriptionChange: (value: string) => void;
  onTagsChange: (tagIds: string[]) => void;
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

      <TagPicker
        tags={tags}
        selected={selectedTagIds}
        onChange={onTagsChange}
        max={MAX_POST_TAGS}
      />
    </div>
  );
}
