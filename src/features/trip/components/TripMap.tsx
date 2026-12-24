"use client";

import { useEffect } from "react";
import { AdvancedMarker, Map, useMap } from "@vis.gl/react-google-maps";
import { radius } from "@/components/ui/tokens";

const MAP_ID = process.env.NEXT_PUBLIC_GOOGLE_MAP_ID;
/** Close enough to read the streets when a trip has a single place. */
const SINGLE_PLACE_ZOOM = 15;

type Point = { id: string; number: number; latitude: number; longitude: number };

/** Frames every stop once the map exists, padded so no pin sits on the edge. */
function FitToStops({ points }: { points: Point[] }) {
  const map = useMap();

  useEffect(() => {
    if (!map || points.length < 2) return;
    const bounds = new google.maps.LatLngBounds();
    for (const point of points) {
      bounds.extend({ lat: point.latitude, lng: point.longitude });
    }
    map.fitBounds(bounds, 48);
  }, [map, points]);

  return null;
}

/**
 * The trip at a glance: one numbered pin per stop, numbered as the list below
 * it is, so the two can be read against each other.
 */
export function TripMap({ points }: { points: Point[] }) {
  const first = points[0];

  return (
    <Map
      defaultCenter={{ lat: first.latitude, lng: first.longitude }}
      defaultZoom={SINGLE_PLACE_ZOOM}
      className="h-full w-full"
      // Every map shares one pool of Google instances (`reuseMaps`), and an
      // option left unset keeps whatever the last map using it had.
      reuseMaps
      gestureHandling="cooperative"
      disableDefaultUI
      zoomControl={false}
      clickableIcons={false}
      minZoom={null}
      mapId={MAP_ID}
    >
      <FitToStops points={points} />
      {points.map((point) => (
        <AdvancedMarker
          key={point.id}
          position={{ lat: point.latitude, lng: point.longitude }}
          title={`Stop ${point.number}`}
        >
          <span
            className={`flex h-7 min-w-7 items-center justify-center border-2 border-white bg-accent px-1.5 text-xs font-semibold text-white shadow-md ${radius.round}`}
          >
            {point.number}
          </span>
        </AdvancedMarker>
      ))}
    </Map>
  );
}
