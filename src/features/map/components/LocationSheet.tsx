"use client";

import Link from "next/link";
import {
  Bookmark,
  ChevronRight,
  MapPinOff,
  Navigation,
  PenLine,
} from "lucide-react";
import { AuthGatedLink } from "@/features/auth";
import { BookmarkButton } from "@/features/bookmark";
import { VisitButton, type VisitState } from "@/features/visit";
import { AddToTripButton, type TripChoice } from "@/features/trip-picker";
import { buttonClass } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { radius } from "@/components/ui/tokens";
import { directionsUrl } from "@/lib/maps";
import { postCount } from "@/lib/format";
import { StreetViewPreview } from "./StreetView";
import { placeOf, type Selection } from "../types";
import type { Snap } from "../hooks/useBottomSheet";
import type { PlaceDetails } from "@/types/common";
import type { LocationWithPosts } from "@/server/location/types";

function createPostUrl(place: PlaceDetails) {
  const params = new URLSearchParams({
    placeId: place.placeId,
    name: place.name,
    address: place.address,
    lat: String(place.lat),
    lng: String(place.lng),
  });
  return `/posts/create?${params.toString()}`;
}

const ROW = `block w-full border border-border bg-background p-4 text-left transition-colors hover:bg-surface-alt ${radius.control}`;

export function LocationSheet({
  selection,
  isAuthenticated,
  savedIds,
  onSavedChange,
  visitStates,
  onVisitChange,
  trips,
  savedOnly,
  areaLocations,
  areaPostCount,
  onSelectLocation,
  snap,
  sheetStyle,
  isDragging,
  dragHandlers,
}: {
  selection: Selection | null;
  isAuthenticated: boolean;
  savedIds: Set<string>;
  onSavedChange: (locationId: string, saved: boolean) => void;
  visitStates: Map<string, VisitState>;
  onVisitChange: (locationId: string, state: VisitState) => void;
  trips: TripChoice[];
  /** The map is showing saved places only, so an empty area says so. */
  savedOnly: boolean;
  areaLocations: LocationWithPosts[];
  areaPostCount: number;
  onSelectLocation: (location: LocationWithPosts) => void;
  snap: Snap;
  sheetStyle: { height: string; transform: string };
  isDragging: boolean;
  dragHandlers: React.ComponentProps<"div">;
}) {
  const place = selection ? placeOf(selection) : null;
  const posts = selection?.kind === "saved" ? selection.location.posts : [];

  return (
    <section
      aria-label="Location details"
      style={{
        ...sheetStyle,
        transition: isDragging
          ? "none"
          : "transform 300ms cubic-bezier(0.16, 1, 0.3, 1)",
      }}
      className={`absolute inset-x-0 bottom-0 z-20 flex flex-col border-t border-border bg-surface shadow-[0_-8px_32px_rgba(0,0,0,0.12)] ${radius.sheet}`}
    >
      {/* Drag area — the content below scrolls on its own */}
      <div
        {...dragHandlers}
        className="shrink-0 cursor-grab touch-none px-5 pb-3 pt-2.5 active:cursor-grabbing"
      >
        <div className={`mx-auto h-1 w-9 bg-border ${radius.round}`} />

        {place ? (
          <div className="mt-3">
            <div className="flex items-start gap-3">
              <h2 className="min-w-0 flex-1 font-serif text-xl leading-tight">
                {place.name}
              </h2>
              {/* Whether you want to go and whether you have been describe the
                  place, so they sit by its name as toggles rather than among
                  the things to do. Only a place with a row has either; one
                  nobody has posted about has no id yet. Pressing one must not
                  also start a drag of the sheet they sit on. Keyed so a new
                  place starts from its own state rather than the last one's. */}
              {selection?.kind === "saved" && (
                <div
                  className="flex shrink-0 gap-2"
                  onPointerDown={(e) => e.stopPropagation()}
                >
                  <BookmarkButton
                    key={`saved-${selection.location.id}`}
                    appearance="icon"
                    locationId={selection.location.id}
                    initialSaved={savedIds.has(selection.location.id)}
                    isAuthenticated={isAuthenticated}
                    signInReturnTo={`/?place=${selection.location.id}`}
                    onChange={(saved) => onSavedChange(selection.location.id, saved)}
                  />
                  <VisitButton
                    key={`visit-${selection.location.id}`}
                    appearance="icon"
                    locationId={selection.location.id}
                    initialState={visitStates.get(selection.location.id) ?? "none"}
                    isAuthenticated={isAuthenticated}
                    signInReturnTo={`/?place=${selection.location.id}`}
                    onChange={(state) => onVisitChange(selection.location.id, state)}
                  />
                </div>
              )}
            </div>
            {/* Below the toggles rather than beside them, so a widened
                "Visited" never costs the address its width. */}
            <p className="mt-1 truncate text-sm text-muted">{place.address}</p>
          </div>
        ) : (
          <p className="mt-3 text-sm text-muted">
            {postCount(areaPostCount)} in this area
          </p>
        )}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-6">
        {place ? (
          <>
            <div className="flex gap-2">
              <AuthGatedLink
                href={createPostUrl(place)}
                isAuthenticated={isAuthenticated}
                className={buttonClass({ size: "sm", className: "flex-1" })}
              >
                <PenLine className="h-4 w-4" />
                {posts.length > 0 ? "Post here" : "Be the first"}
              </AuthGatedLink>
              {/* Any place can join a trip, posted about or not. Keyed so the
                  dialog never opens on the previous place. */}
              <AddToTripButton
                key={place.placeId}
                place={{
                  placeId: place.placeId,
                  name: place.name,
                  address: place.address,
                  latitude: place.lat,
                  longitude: place.lng,
                }}
                trips={trips}
                isAuthenticated={isAuthenticated}
                signInReturnTo={
                  selection?.kind === "saved"
                    ? `/?place=${selection.location.id}`
                    : "/"
                }
                className="flex-1"
              />
              <a
                href={directionsUrl(place.lat, place.lng)}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Directions"
                className={buttonClass({ variant: "outline", size: "sm" })}
              >
                <Navigation className="h-4 w-4" />
              </a>
            </div>


            {/* Street View — only worth offering once the sheet is open enough */}
            {snap !== "peek" && (
              <div className="mt-4">
                <StreetViewPreview
                  key={place.placeId}
                  lat={place.lat}
                  lng={place.lng}
                />
              </div>
            )}

            {posts.length > 0 ? (
              <>
                <h3 className="mt-5 text-sm font-semibold">
                  {postCount(posts.length)}
                </h3>
                <ul className="mt-2 space-y-2">
                  {posts.map((post) => (
                    <li key={post.id}>
                      <Link href={`/posts/${post.id}`} className={ROW}>
                        <p className="font-medium">{post.title}</p>
                        {post.userName && (
                          <p className="mt-1 text-sm text-muted">
                            by {post.userName}
                          </p>
                        )}
                      </Link>
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <EmptyState
                surface="plain"
                icon={PenLine}
                message="No posts here yet"
                hint="Yours would be the first"
              />
            )}
          </>
        ) : areaLocations.length > 0 ? (
          /* Nothing picked yet: the places currently on screen */
          <ul className="space-y-2">
            {areaLocations.map((areaLocation) => (
              <li key={areaLocation.id}>
                <button
                  type="button"
                  onClick={() => onSelectLocation(areaLocation)}
                  className={`${ROW} flex items-center gap-3`}
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{areaLocation.name}</p>
                    <p className="truncate text-sm text-muted">
                      {areaLocation.address}
                    </p>
                    <p className="mt-1 text-xs text-faint">
                      {postCount(areaLocation.posts.length)}
                    </p>
                  </div>
                  <ChevronRight className="h-4 w-4 shrink-0 text-faint" />
                </button>
              </li>
            ))}
          </ul>
        ) : savedOnly ? (
          <EmptyState
            surface="plain"
            icon={Bookmark}
            message="No saved places in view"
            hint="Save a place with “Want to go”, or zoom out"
          />
        ) : (
          <EmptyState
            surface="plain"
            icon={MapPinOff}
            message="No places in view"
            hint="Zoom out or pan to find posts"
          />
        )}
      </div>
    </section>
  );
}
