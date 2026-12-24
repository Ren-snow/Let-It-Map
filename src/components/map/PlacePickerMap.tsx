"use client";

import { useEffect } from "react";
import { Map, AdvancedMarker, Pin, useMap } from "@vis.gl/react-google-maps";
import { MapPicks, type MapPick } from "./MapPicks";
import type { LatLng } from "@/types/common";

const MAP_ID = process.env.NEXT_PUBLIC_GOOGLE_MAP_ID;

export type PanTarget = {
  point: LatLng;
  zoom?: number;
  /** Bumped on every request, so panning twice to one place still moves. */
  token: number;
};

/**
 * Drives the camera from inside <Map>, where useMap() resolves the instance.
 * Renders nothing.
 */
function PickerCamera({ panTarget }: { panTarget: PanTarget | null }) {
  const map = useMap();

  useEffect(() => {
    if (!map || !panTarget) return;
    map.panTo(panTarget.point);
    if (panTarget.zoom !== undefined) map.setZoom(panTarget.zoom);
  }, [map, panTarget]);

  return null;
}

/**
 * A map that changes the choice only when it is tapped.
 *
 * Panning and zooming move the view and nothing else, so looking around is
 * free. The pin sits on the chosen ground and travels with it.
 */
export function PlacePickerMap({
  initialCenter,
  initialZoom,
  marker,
  panTarget,
  onPick,
}: {
  initialCenter: LatLng;
  initialZoom: number;
  marker: LatLng | null;
  panTarget: PanTarget | null;
  onPick: (pick: MapPick) => void;
}) {
  return (
    <Map
      defaultCenter={initialCenter}
      defaultZoom={initialZoom}
      className="h-full w-full"
      // Every map shares one pool of Google instances (`reuseMaps`), and an
      // option left unset keeps whatever the last map using it had.
      reuseMaps
      gestureHandling="greedy"
      disableDefaultUI
      zoomControl
      clickableIcons
      minZoom={null}
      mapId={MAP_ID}
    >
      <PickerCamera panTarget={panTarget} />
      <MapPicks onPick={onPick} />

      {marker && (
        <AdvancedMarker position={marker}>
          <Pin background="#C1623A" borderColor="#8B3A1F" glyphColor="#FFF" />
        </AdvancedMarker>
      )}
    </Map>
  );
}
