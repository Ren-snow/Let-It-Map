"use client";

import { useEffect, useRef } from "react";
import { Map, AdvancedMarker, Pin, useMap } from "@vis.gl/react-google-maps";

const MAP_ID = process.env.NEXT_PUBLIC_GOOGLE_MAP_ID;

export type PanTarget = {
  point: google.maps.LatLngLiteral;
  zoom?: number;
  /** Bumped on every request, so panning twice to one place still moves. */
  token: number;
};

/** A tap on a label names a place; a tap on bare ground only gives a point. */
export type MapPick =
  | { kind: "place"; placeId: string }
  | { kind: "point"; point: google.maps.LatLngLiteral };

/**
 * Drives the camera from inside <Map>, where useMap() resolves the instance.
 * Renders nothing.
 */
function PickerCamera({
  panTarget,
  onPick,
}: {
  panTarget: PanTarget | null;
  onPick: (pick: MapPick) => void;
}) {
  const map = useMap();

  // The listener is attached once; the callback is read fresh when it fires.
  const handler = useRef(onPick);
  useEffect(() => {
    handler.current = onPick;
  }, [onPick]);

  useEffect(() => {
    if (!map || !panTarget) return;
    map.panTo(panTarget.point);
    if (panTarget.zoom !== undefined) map.setZoom(panTarget.zoom);
  }, [map, panTarget]);

  useEffect(() => {
    if (!map) return;

    const click = map.addListener(
      "click",
      (event: google.maps.MapMouseEvent | google.maps.IconMouseEvent) => {
        // Tapping a point-of-interest label hands us its place id directly.
        if ("placeId" in event && event.placeId) {
          event.stop(); // Suppress Google's own info window.
          handler.current({ kind: "place", placeId: event.placeId });
          return;
        }
        const latLng = event.latLng;
        if (!latLng) return;
        handler.current({
          kind: "point",
          point: { lat: latLng.lat(), lng: latLng.lng() },
        });
      },
    );

    return () => click.remove();
  }, [map]);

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
  initialCenter: google.maps.LatLngLiteral;
  initialZoom: number;
  marker: google.maps.LatLngLiteral | null;
  panTarget: PanTarget | null;
  onPick: (pick: MapPick) => void;
}) {
  return (
    <Map
      defaultCenter={initialCenter}
      defaultZoom={initialZoom}
      className="h-full w-full"
      gestureHandling="greedy"
      disableDefaultUI
      zoomControl
      clickableIcons
      mapId={MAP_ID}
    >
      <PickerCamera panTarget={panTarget} onPick={onPick} />

      {marker && (
        <AdvancedMarker position={marker}>
          <Pin background="#C1623A" borderColor="#8B3A1F" glyphColor="#FFF" />
        </AdvancedMarker>
      )}
    </Map>
  );
}
