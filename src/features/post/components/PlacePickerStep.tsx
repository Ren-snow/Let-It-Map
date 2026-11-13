"use client";

import { useCallback, useRef, useState } from "react";
import { Loader2 } from "lucide-react";
import {
  PlacePickerMap,
  type MapPick,
  type PanTarget,
} from "@/components/map/PlacePickerMap";
import { PlaceSearchBox } from "@/components/map/PlaceSearchBox";
import { radius } from "@/components/ui/tokens";
import { PlacePill } from "./PlacePill";
import { usePlaceLookup } from "@/hooks/usePlaceLookup";
import type { LatLng, PlaceDetails } from "@/types/common";

const PLACE_ZOOM = 17;

/**
 * Step 1 — name the place the post is about, then correct it on the map.
 *
 * There is no map until a place is settled: an empty map of nowhere asks a
 * question the author cannot answer. Once one arrives the map opens on it.
 *
 * Only a tap changes the choice — a label on the map for a named place, bare
 * ground for its address, which is what makes somewhere with no name
 * postable. Panning and zooming change nothing, so looking around costs
 * neither a mistake nor a lookup.
 */
export function PlacePickerStep({
  place,
  onSelect,
}: {
  place: PlaceDetails | null;
  onSelect: (place: PlaceDetails) => void;
}) {
  const { fetchPlace, lookUpAddress } = usePlaceLookup();
  const [isLooking, setIsLooking] = useState(false);
  const [panTarget, setPanTarget] = useState<PanTarget | null>(null);

  // Set once, when the first place arrives. <Map> reads its camera on mount,
  // so this doubles as "is there a map yet".
  const [mapOrigin, setMapOrigin] = useState<LatLng | null>(
    place ? { lat: place.lat, lng: place.lng } : null,
  );

  const panCount = useRef(0);
  const pickId = useRef(0);

  /** A searched place may be off screen, so the map follows it there. */
  const handleSearchPick = useCallback(
    (found: PlaceDetails) => {
      onSelect(found);
      const point = { lat: found.lat, lng: found.lng };
      panCount.current += 1;
      setPanTarget({ point, zoom: PLACE_ZOOM, token: panCount.current });
      setMapOrigin((current) => current ?? point);
    },
    [onSelect],
  );

  /** A tap is already in view, so the pin moves to it and the map stays put. */
  const handleMapPick = useCallback(
    async (pick: MapPick) => {
      const id = ++pickId.current;
      setIsLooking(true);

      const found =
        pick.kind === "place"
          ? await fetchPlace(pick.placeId)
          : await lookUpAddress(pick.point);

      if (id !== pickId.current) return; // A later tap already took over.

      setIsLooking(false);
      if (found) onSelect(found);
    },
    [fetchPlace, lookUpAddress, onSelect],
  );

  return (
    <div className="space-y-4">
      <PlaceSearchBox label="Find a place" placeholder="Name or address" onPick={handleSearchPick} />

      {mapOrigin && (
        <>
          <div className={`h-72 overflow-hidden border border-border bg-surface-alt sm:h-80 ${radius.panel}`}>
            <PlacePickerMap
              initialCenter={mapOrigin}
              initialZoom={PLACE_ZOOM}
              marker={place ? { lat: place.lat, lng: place.lng } : null}
              panTarget={panTarget}
              onPick={handleMapPick}
            />
          </div>

          <p className="px-1 text-xs text-faint">
            Tap the map to move the pin. Dragging only changes the view.
          </p>

          {isLooking ? (
            <div
              className={`flex items-center gap-3 border border-border px-4 py-3 text-sm text-muted ${radius.control}`}
            >
              <Loader2 className="h-4 w-4 shrink-0 animate-spin text-faint" />
              Looking up this spot...
            </div>
          ) : (
            place && (
              <PlacePill
                name={place.name}
                address={place.address}
                tone="selected"
              />
            )
          )}
        </>
      )}
    </div>
  );
}
