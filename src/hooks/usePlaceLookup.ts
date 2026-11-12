"use client";

import { useCallback, useEffect, useRef } from "react";
import { useMapsLibrary } from "@vis.gl/react-google-maps";
import type { PlaceDetails } from "@/types/common";

/**
 * Turns what the map hands over into a place: an id when a label was tapped,
 * a point when bare ground was.
 *
 * Still on the legacy PlacesService: the rest of the app uses it, and a
 * half-migrated codebase is worse than a consistent one. Migrating to
 * Place/AutocompleteSuggestion is a job for all of it at once.
 */
export function usePlaceLookup() {
  const placesLib = useMapsLibrary("places");
  const geocodingLib = useMapsLibrary("geocoding");
  const places = useRef<google.maps.places.PlacesService | null>(null);
  const geocoder = useRef<google.maps.Geocoder | null>(null);

  useEffect(() => {
    if (!placesLib) return;
    places.current = new placesLib.PlacesService(document.createElement("div"));
  }, [placesLib]);

  useEffect(() => {
    if (!geocodingLib) return;
    geocoder.current = new geocodingLib.Geocoder();
  }, [geocodingLib]);

  const fetchDetails = useCallback(
    (placeId: string) =>
      new Promise<PlaceDetails | null>((resolve) => {
        if (!places.current) {
          resolve(null);
          return;
        }
        places.current.getDetails(
          {
            placeId,
            fields: ["place_id", "name", "geometry", "formatted_address"],
          },
          (place) => {
            const location = place?.geometry?.location;
            if (!location) {
              resolve(null);
              return;
            }
            resolve({
              placeId,
              name: place?.name ?? "",
              address: place?.formatted_address ?? "",
              lat: location.lat(),
              lng: location.lng(),
            });
          },
        );
      }),
    [],
  );

  /**
   * The address of a point, which is what makes somewhere with no name
   * postable. The coordinates come back snapped to the address Google
   * matched, not the raw point.
   */
  const lookUpAddress = useCallback(
    (point: google.maps.LatLngLiteral) =>
      new Promise<PlaceDetails | null>((resolve) => {
        if (!geocoder.current) {
          resolve(null);
          return;
        }
        geocoder.current.geocode({ location: point }, (results) => {
          const match = results?.[0];
          const location = match?.geometry?.location;
          if (!match?.place_id || !location) {
            resolve(null);
            return;
          }
          const formatted = match.formatted_address;
          resolve({
            placeId: match.place_id,
            // The street line reads as a name; the whole thing is the address.
            name: formatted.split(",")[0] || formatted,
            address: formatted,
            lat: location.lat(),
            lng: location.lng(),
          });
        });
      }),
    [],
  );

  return { fetchDetails, lookUpAddress };
}
