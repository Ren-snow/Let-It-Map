"use client";

import Link from "next/link";
import { ChevronRight, MapPinOff, Navigation, PenLine } from "lucide-react";
import { AuthGatedLink } from "@/features/auth";
import { buttonClass } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { radius } from "@/components/ui/tokens";
import { directionsUrl } from "@/lib/maps";
import { StreetView } from "./StreetView";
import type { Snap } from "../hooks/useBottomSheet";
import type { LocationWithPosts } from "@/server/location/types";

function createPostUrl(location: LocationWithPosts) {
  const params = new URLSearchParams({
    placeId: location.placeId,
    name: location.name,
    address: location.address,
    lat: String(location.latitude),
    lng: String(location.longitude),
  });
  return `/posts/create?${params.toString()}`;
}

function postCountLabel(count: number) {
  return count === 1 ? "1 post" : `${count} posts`;
}

const ROW = `block w-full border border-border bg-background p-4 text-left transition-colors hover:bg-surface-alt ${radius.control}`;

export function LocationSheet({
  location,
  isAuthenticated,
  areaLocations,
  areaPostCount,
  onSelectLocation,
  snap,
  sheetHeight,
  translate,
  isDragging,
  dragHandlers,
}: {
  location: LocationWithPosts | null;
  isAuthenticated: boolean;
  areaLocations: LocationWithPosts[];
  areaPostCount: number;
  onSelectLocation: (location: LocationWithPosts) => void;
  snap: Snap;
  sheetHeight: number;
  translate: number;
  isDragging: boolean;
  dragHandlers: React.ComponentProps<"div">;
}) {
  return (
    <section
      aria-label="Location details"
      style={{
        height: sheetHeight,
        transform: `translateY(${translate}px)`,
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

        {location ? (
          <div className="mt-3">
            <h2 className="font-serif text-xl leading-tight">{location.name}</h2>
            <p className="mt-1 truncate text-sm text-muted">{location.address}</p>
          </div>
        ) : (
          <p className="mt-3 text-sm text-muted">
            {postCountLabel(areaPostCount)} in this area
          </p>
        )}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-6">
        {location ? (
          <>
            <div className="flex gap-2">
              <AuthGatedLink
                href={createPostUrl(location)}
                isAuthenticated={isAuthenticated}
                className={buttonClass({ size: "sm", className: "flex-1" })}
              >
                <PenLine className="h-4 w-4" />
                Post here
              </AuthGatedLink>
              <a
                href={directionsUrl(location.latitude, location.longitude)}
                target="_blank"
                rel="noopener noreferrer"
                className={buttonClass({
                  variant: "outline",
                  size: "sm",
                  className: "flex-1",
                })}
              >
                <Navigation className="h-4 w-4" />
                Directions
              </a>
            </div>

            {/* Street View — only worth rendering once the sheet is open enough */}
            {snap !== "peek" && (
              <div className={`mt-4 h-44 overflow-hidden ${radius.control}`}>
                <StreetView lat={location.latitude} lng={location.longitude} />
              </div>
            )}

            <h3 className="mt-5 text-sm font-semibold">
              {postCountLabel(location.posts.length)}
            </h3>
            <ul className="mt-2 space-y-2">
              {location.posts.map((post) => (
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
                      {postCountLabel(areaLocation.posts.length)}
                    </p>
                  </div>
                  <ChevronRight className="h-4 w-4 shrink-0 text-faint" />
                </button>
              </li>
            ))}
          </ul>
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
