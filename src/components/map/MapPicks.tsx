"use client";

import { useEffect, useRef } from "react";
import { useMap } from "@vis.gl/react-google-maps";
import type { LatLng } from "@/types/common";

/**
 * A tap on the map. Tapping a point-of-interest label hands us its place id;
 * tapping bare ground gives only the point, which is still enough to find an
 * address for it.
 */
export type MapPick =
  | { kind: "place"; placeId: string; point: LatLng }
  | { kind: "point"; point: LatLng };

/**
 * Reports taps on the enclosing <Map>. Renders nothing, and must live inside
 * one — that is where useMap() resolves the instance.
 *
 * The map needs `clickableIcons` for the label case to fire at all.
 */
export function MapPicks({ onPick }: { onPick: (pick: MapPick) => void }) {
  const map = useMap();

  // The listener is attached once; the callback is read fresh when it fires.
  const handler = useRef(onPick);
  useEffect(() => {
    handler.current = onPick;
  }, [onPick]);

  useEffect(() => {
    if (!map) return;

    const click = map.addListener(
      "click",
      (event: google.maps.MapMouseEvent | google.maps.IconMouseEvent) => {
        const latLng = event.latLng;
        if (!latLng) return;

        const point = { lat: latLng.lat(), lng: latLng.lng() };

        if ("placeId" in event && event.placeId) {
          event.stop(); // Suppress Google's own info window.
          handler.current({ kind: "place", placeId: event.placeId, point });
          return;
        }
        handler.current({ kind: "point", point });
      },
    );

    return () => click.remove();
  }, [map]);

  return null;
}
