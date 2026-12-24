"use client";

import { useEffect, useRef } from "react";
import { Map, AdvancedMarker, Pin, useMap, useMapsLibrary } from "@vis.gl/react-google-maps";
import type { MapEvent } from "@vis.gl/react-google-maps";
import { MapPicks, type MapPick } from "@/components/map/MapPicks";
import { placeOf, type Selection } from "../types";
import { densestCluster, minZoomFor } from "../geo";
import type { LatLng, PlaceDetails } from "@/types/common";
import type { LocationWithPosts } from "@/server/location/types";

const FALLBACK_CENTER = { lat: 20, lng: 0 };
const FALLBACK_ZOOM = 2;
const SINGLE_PIN_ZOOM = 14;
const SEARCH_ZOOM = 15;
const MAP_ID = process.env.NEXT_PUBLIC_GOOGLE_MAP_ID;

/**
 * Where the camera was when the map last settled. Module state, so it outlives
 * the screen: leaving for Posts and coming back reopens the map where it was
 * left instead of reframing the busiest neighbourhood from scratch. It lasts
 * for the page's lifetime, which is the span the reused map instance has too.
 */
let lastCamera: { center: LatLng; zoom: number } | null = null;

function isSelected(selection: Selection | null, location: LocationWithPosts) {
  return selection?.kind === "saved" && selection.location.id === location.id;
}

/**
 * Drives the camera from inside <Map>, where useMap() resolves the instance.
 * Renders nothing.
 */
function MapCamera({
  locations,
  selection,
  focus,
  skipOpeningFrame,
  bottomInset,
  onBoundsChange,
}: {
  locations: LocationWithPosts[];
  selection: Selection | null;
  focus: PlaceDetails | null;
  skipOpeningFrame: boolean;
  bottomInset: number;
  onBoundsChange: (bounds: google.maps.LatLngBoundsLiteral | null) => void;
}) {
  const map = useMap();
  const core = useMapsLibrary("core");
  // Arriving for one place, or coming back to a map already looked at, the
  // busiest neighbourhood is beside the point.
  const hasFitted = useRef(skipOpeningFrame || lastCamera !== null);

  // The sheet moves while dragging; read it without re-running the pan.
  const bottomInsetRef = useRef(bottomInset);
  useEffect(() => {
    bottomInsetRef.current = bottomInset;
  }, [bottomInset]);

  // A reused map has already settled, so no idle may follow its return; read
  // the area it shows now. A brand new one has no bounds yet and reports
  // through idle instead.
  useEffect(() => {
    const bounds = map?.getBounds();
    if (bounds) onBoundsChange(bounds.toJSON());
    // Once per map instance; the callback is a state setter.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map]);

  // Open on the busiest neighbourhood rather than on every pin at once.
  useEffect(() => {
    if (!map || !core || hasFitted.current || locations.length === 0) return;
    hasFitted.current = true;

    const cluster = densestCluster(locations);

    if (cluster.length === 1) {
      map.setCenter({ lat: cluster[0].latitude, lng: cluster[0].longitude });
      map.setZoom(SINGLE_PIN_ZOOM);
      return;
    }

    const bounds = new core.LatLngBounds();
    for (const location of cluster) {
      bounds.extend({ lat: location.latitude, lng: location.longitude });
    }
    // fitBounds does something arbitrary with an empty box rather than nothing.
    if (bounds.isEmpty()) return;

    map.fitBounds(bounds, {
      top: 88,
      right: 32,
      bottom: bottomInsetRef.current + 24,
      left: 32,
    });
  }, [map, core, locations]);

  // Lift the selected pin above the sheet.
  useEffect(() => {
    if (!map || !selection) return;
    const place = placeOf(selection);
    map.panTo({ lat: place.lat, lng: place.lng });
    map.panBy(0, bottomInsetRef.current / 2);
  }, [map, selection]);

  useEffect(() => {
    if (!map || !focus) return;
    map.panTo({ lat: focus.lat, lng: focus.lng });
    map.setZoom(SEARCH_ZOOM);
  }, [map, focus]);

  return null;
}

export function MapView({
  locations,
  selection,
  onSelect,
  onPick,
  focus,
  skipOpeningFrame = false,
  bottomInset,
  viewportHeight,
  onBoundsChange,
}: {
  locations: LocationWithPosts[];
  selection: Selection | null;
  onSelect: (location: LocationWithPosts) => void;
  onPick: (pick: MapPick) => void;
  focus: PlaceDetails | null;
  /** Leave the camera to `focus` rather than opening on the busiest area. */
  skipOpeningFrame?: boolean;
  bottomInset: number;
  /** Measured, so the zoom floor matches the frame this map actually has. */
  viewportHeight: number;
  onBoundsChange: (bounds: google.maps.LatLngBoundsLiteral | null) => void;
}) {
  // A place nobody has posted about yet, so it has no pin of its own.
  const pending = selection?.kind === "new" ? placeOf(selection) : null;

  return (
    <Map
      defaultCenter={lastCamera?.center ?? FALLBACK_CENTER}
      defaultZoom={lastCamera?.zoom ?? FALLBACK_ZOOM}
      // Keeps the Google map instance when the screen unmounts and hands it
      // back on return, so switching tabs does not rebuild the map and refetch
      // its tiles and styles each time.
      reuseMaps
      className="h-full w-full"
      gestureHandling="greedy"
      disableDefaultUI
      // The pool is shared with the smaller maps, so this is set, not assumed.
      zoomControl={false}
      /* Labels have to be clickable for MapPicks to hear a tap on one. */
      clickableIcons
      minZoom={minZoomFor(viewportHeight)}
      mapId={MAP_ID}
      // idle fires once the camera settles, so this does not run mid-gesture.
      onIdle={(e: MapEvent) => {
        const center = e.map.getCenter();
        const zoom = e.map.getZoom();
        if (center && zoom !== undefined) {
          lastCamera = { center: center.toJSON(), zoom };
        }
        onBoundsChange(e.map.getBounds()?.toJSON() ?? null);
      }}
    >
      <MapCamera
        locations={locations}
        selection={selection}
        focus={focus}
        skipOpeningFrame={skipOpeningFrame}
        bottomInset={bottomInset}
        onBoundsChange={onBoundsChange}
      />
      <MapPicks onPick={onPick} />

      {locations.map((location) => (
        <AdvancedMarker
          key={location.id}
          position={{ lat: location.latitude, lng: location.longitude }}
          onClick={() => onSelect(location)}
        >
          <Pin
            background={isSelected(selection, location) ? "#1B7A6E" : "#C1623A"}
            borderColor={isSelected(selection, location) ? "#15665C" : "#8B3A1F"}
            glyphColor="#FFF"
          />
        </AdvancedMarker>
      ))}

      {/* Hollow, because there is nothing here yet. */}
      {pending && (
        <AdvancedMarker position={{ lat: pending.lat, lng: pending.lng }}>
          <Pin background="#FFFFFF" borderColor="#A8A29E" glyphColor="#A8A29E" />
        </AdvancedMarker>
      )}
    </Map>
  );
}
