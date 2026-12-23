"use client";

import { useCallback } from "react";
import { useMapsLibrary } from "@vis.gl/react-google-maps";
import type { LatLng, PlaceDetails } from "@/types/common";

/** Everything a location row needs, and nothing that costs extra. */
const PLACE_FIELDS = ["id", "displayName", "formattedAddress", "location"];

/**
 * Fetches a place's details as our own shape. Shared with autocomplete, whose
 * places carry the session token that makes the keystrokes before them free.
 */
export async function fetchPlaceDetails(
  place: google.maps.places.Place,
): Promise<PlaceDetails | null> {
  try {
    await place.fetchFields({ fields: PLACE_FIELDS });

    const location = place.location;
    if (!location) return null;

    return {
      placeId: place.id,
      name: place.displayName ?? "",
      address: place.formattedAddress ?? "",
      lat: location.lat(),
      lng: location.lng(),
    };
  } catch {
    return null;
  }
}

/**
 * Turns what the map hands over into a place: an id when a label was tapped,
 * a point when bare ground was.
 *
 * Uses the current Places API — the Place class rather than PlacesService,
 * which Google closed to new projects in March 2025.
 */
export function usePlaceLookup() {
  const placesLib = useMapsLibrary("places");
  const geocodingLib = useMapsLibrary("geocoding");

  const fetchPlace = useCallback(
    async (placeId: string): Promise<PlaceDetails | null> => {
      if (!placesLib) return null;

      return fetchPlaceDetails(new placesLib.Place({ id: placeId }));
    },
    [placesLib],
  );

  /**
   * The address of a point, which is what makes somewhere with no name
   * postable. The coordinates come back snapped to the address Google
   * matched, not the raw point.
   */
  const lookUpAddress = useCallback(
    async (point: LatLng): Promise<PlaceDetails | null> => {
      if (!geocodingLib) return null;

      try {
        const { results } = await new geocodingLib.Geocoder().geocode({
          location: point,
        });
        const match = results[0];
        if (!match?.place_id) return null;

        const formatted = match.formatted_address;
        const location = match.geometry.location;

        return {
          placeId: match.place_id,
          // The street line reads as a name; the whole thing is the address.
          name: formatted.split(",")[0] || formatted,
          address: formatted,
          lat: location.lat(),
          lng: location.lng(),
        };
      } catch {
        return null;
      }
    },
    [geocodingLib],
  );

  return { fetchPlace, lookUpAddress };
}
