"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { Bookmark, Plus } from "lucide-react";
import { AuthGatedLink } from "@/features/auth";
import { visitState, type VisitState } from "@/features/visit";
import type { TripChoice } from "@/features/trip-picker";
import { PlaceSearchBox } from "@/components/map/PlaceSearchBox";
import type { MapPick } from "@/components/map/MapPicks";
import { radius } from "@/components/ui/tokens";
import { usePlaceLookup } from "@/hooks/usePlaceLookup";
import { MapView } from "./MapView";
import { LocationSheet } from "./LocationSheet";
import { useBottomSheet } from "../hooks/useBottomSheet";
import { placeOf, type Selection } from "../types";
import { isWithin } from "../geo";
import type { PlaceDetails } from "@/types/common";
import type { LocationWithPosts } from "@/server/location/types";

export function MapExplorer({
  locations,
  isAuthenticated,
  savedIds: initialSavedIds,
  visits,
  trips,
  initialLocationId,
}: {
  locations: LocationWithPosts[];
  isAuthenticated: boolean;
  /** Locations the viewer wants to go to. Empty when signed out. */
  savedIds: string[];
  /** Places the viewer has been, marked or posted about. Empty when signed out. */
  visits: { id: string; byPost: boolean }[];
  /** The viewer's trips, for "Add to trip". Empty when signed out. */
  trips: TripChoice[];
  /** Opened and centred on arrival, as a link from the saved list asks. */
  initialLocationId?: string;
}) {
  const initialLocation = locations.find((l) => l.id === initialLocationId);

  const containerRef = useRef<HTMLDivElement>(null);
  const [viewportHeight, setViewportHeight] = useState(0);
  const [selection, setSelection] = useState<Selection | null>(
    initialLocation ? { kind: "saved", location: initialLocation } : null,
  );
  const [focus, setFocus] = useState<PlaceDetails | null>(
    initialLocation ? placeOf({ kind: "saved", location: initialLocation }) : null,
  );
  const [bounds, setBounds] = useState<google.maps.LatLngBoundsLiteral | null>(
    null,
  );
  // Kept here rather than re-fetched, so saving a place in the sheet moves it
  // in or out of the "Saved" filter at once.
  const [savedIds, setSavedIds] = useState(() => new Set(initialSavedIds));
  const [savedOnly, setSavedOnly] = useState(false);
  // Kept for the same reason: a place reopened in the sheet should remember
  // the tap made on it a moment ago.
  const [visitStates, setVisitStates] = useState(
    () => new Map<string, VisitState>(visits.map((v) => [v.id, visitState(v)])),
  );

  const sheet = useBottomSheet(viewportHeight, initialLocation ? "half" : "peek");
  const { fetchPlace, lookUpAddress } = usePlaceLookup();

  // Measured before the first paint rather than waiting for the observer's
  // first report, so the sheet and the FAB start where they belong.
  useLayoutEffect(() => {
    const element = containerRef.current;
    if (!element) return;
    setViewportHeight(element.getBoundingClientRect().height);
    const observer = new ResizeObserver(([entry]) =>
      setViewportHeight(entry.contentRect.height),
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  function selectLocation(location: LocationWithPosts) {
    setSelection({ kind: "saved", location });
    sheet.setSnap("half");
  }

  /**
   * Any place at all, whether or not anyone has written about it. A place we
   * already have posts for opens as itself rather than as a stranger.
   */
  function selectPlace(place: PlaceDetails) {
    const match = locations.find((l) => l.placeId === place.placeId);
    if (match) {
      selectLocation(match);
      return;
    }
    setSelection({ kind: "new", place });
    sheet.setSnap("half");
  }

  function handleSearch(place: PlaceDetails) {
    setFocus(place);
    selectPlace(place);
  }

  /** A tap names a place, or hands over ground we can find the address of. */
  async function handlePick(pick: MapPick) {
    // A label for a place we have posts about is answered from our own rows:
    // looking it up first would bill a details request to learn nothing.
    if (pick.kind === "place") {
      const match = locations.find((l) => l.placeId === pick.placeId);
      if (match) {
        selectLocation(match);
        return;
      }
    }

    const place =
      pick.kind === "place"
        ? await fetchPlace(pick.placeId)
        : await lookUpAddress(pick.point);

    if (place) selectPlace(place);
  }

  function handleVisitChange(locationId: string, state: VisitState) {
    setVisitStates((current) => new Map(current).set(locationId, state));
  }

  function handleSavedChange(locationId: string, saved: boolean) {
    setSavedIds((current) => {
      const next = new Set(current);
      if (saved) next.add(locationId);
      else next.delete(locationId);
      return next;
    });
  }

  // Dragging the sheet down to peek means "I'm done with this place".
  const activeSelection = sheet.snap === "peek" ? null : selection;

  const shownLocations = savedOnly
    ? locations.filter((location) => savedIds.has(location.id))
    : locations;

  // What the map is actually showing right now — this is the "area".
  const visibleLocations = bounds
    ? shownLocations.filter((location) => isWithin(location, bounds))
    : shownLocations;

  const areaPostCount = visibleLocations.reduce(
    (total, location) => total + location.posts.length,
    0,
  );

  return (
    <div ref={containerRef} className="relative h-full w-full overflow-hidden">
      <div className="absolute inset-0">
        <MapView
          locations={shownLocations}
          selection={activeSelection}
          onSelect={selectLocation}
          onPick={(pick) => void handlePick(pick)}
          focus={focus}
          skipOpeningFrame={!!initialLocation}
          bottomInset={sheet.visibleHeight}
          viewportHeight={viewportHeight}
          onBoundsChange={setBounds}
        />
      </div>

      {/* Floats over the map; the pointer passes through the gutter beside it.
          With the sheet fully open there is no map left to search, so the bar
          lifts away; inert keeps it from taking taps or focus while it is gone. */}
      <div
        inert={sheet.snap === "full"}
        className={`pointer-events-none absolute inset-x-0 top-0 z-30 p-3 transition-[opacity,transform] duration-300 ease-out ${
          sheet.snap === "full" ? "-translate-y-4 opacity-0" : "opacity-100"
        }`}
      >
        <div className="pointer-events-auto mx-auto max-w-xl">
          <PlaceSearchBox
            id="mapSearch"
            appearance="overlay"
            onPick={handleSearch}
          />
        </div>

        {/* Only someone signed in has anything saved to filter by. */}
        {isAuthenticated && (
          <div className="mx-auto mt-2 flex max-w-xl">
            <button
              type="button"
              aria-pressed={savedOnly}
              onClick={() => setSavedOnly(!savedOnly)}
              className={`pointer-events-auto inline-flex cursor-pointer items-center gap-1.5 border px-3 py-1.5 text-xs font-medium shadow-sm transition-colors ${radius.control} ${
                savedOnly
                  ? "border-accent bg-accent text-white"
                  : "border-border bg-surface text-foreground hover:bg-surface-alt"
              }`}
            >
              <Bookmark className={`h-3.5 w-3.5 ${savedOnly ? "fill-current" : ""}`} />
              Saved
              <span className="tabular-nums opacity-70">{savedIds.size}</span>
            </button>
          </div>
        )}
      </div>

      {/* Primary action, kept above the sheet and out of the way when it is open */}
      <AuthGatedLink
        href="/posts/create"
        isAuthenticated={isAuthenticated}
        aria-label="Create a post"
        style={{
          bottom: sheet.aboveSheet(16),
          transition: sheet.isDragging
            ? "none"
            : "bottom 300ms cubic-bezier(0.16, 1, 0.3, 1), opacity 200ms",
        }}
        className={`absolute right-4 z-10 flex h-14 w-14 items-center justify-center bg-accent text-white shadow-lg shadow-accent/25 transition-colors hover:bg-accent-hover ${radius.round} ${
          sheet.snap === "full" ? "pointer-events-none opacity-0" : "opacity-100"
        }`}
      >
        <Plus className="h-6 w-6" />
      </AuthGatedLink>

      <LocationSheet
        selection={activeSelection}
        isAuthenticated={isAuthenticated}
        savedIds={savedIds}
        onSavedChange={handleSavedChange}
        visitStates={visitStates}
        trips={trips}
        onVisitChange={handleVisitChange}
        savedOnly={savedOnly}
        areaLocations={visibleLocations}
        areaPostCount={areaPostCount}
        onSelectLocation={selectLocation}
        snap={sheet.snap}
        sheetStyle={sheet.sheetStyle}
        isDragging={sheet.isDragging}
        dragHandlers={sheet.dragHandlers}
      />
    </div>
  );
}
