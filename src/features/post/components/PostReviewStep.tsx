import { TagList } from "@/components/ui/TagList";
import { PlacePill } from "./PlacePill";
import type { PlaceDetails } from "@/types/common";
import type { Tag } from "@/server/tag/types";

type Draft = {
  place: PlaceDetails;
  title: string;
  description: string;
  tags: Tag[];
};

/** Step 3 — everything that is about to be published, in full. */
export function PostReviewStep({ draft }: { draft: Draft }) {
  return (
    <dl className="space-y-4">
      <div>
        <dt className="mb-1.5 text-sm font-medium text-foreground">Place</dt>
        <dd>
          <PlacePill name={draft.place.name} address={draft.place.address} />
        </dd>
      </div>
      <div>
        <dt className="mb-0.5 text-sm font-medium text-foreground">Title</dt>
        <dd className="text-sm text-muted">{draft.title}</dd>
      </div>
      <div>
        <dt className="mb-0.5 text-sm font-medium text-foreground">
          Description
        </dt>
        <dd className="whitespace-pre-wrap text-sm leading-relaxed text-muted">
          {draft.description}
        </dd>
      </div>
      {draft.tags.length > 0 && (
        <div>
          <dt className="mb-1.5 text-sm font-medium text-foreground">Tags</dt>
          <dd>
            <TagList tags={draft.tags} />
          </dd>
        </div>
      )}
    </dl>
  );
}
