"use client";

import { useCallback } from "react";
import { useMapsLibrary } from "@vis.gl/react-google-maps";
import type { LatLng, PlaceDetails } from "@/types/common";

/**
 * Everything a location row needs but the name. These are all Essentials;
 * `displayName` alone would bill the request as Pro.
 */
const ESSENTIAL_FIELDS = ["id", "formattedAddress", "location"];

/**
 * Fetches a place's details as our own shape.
 *
 * Autocomplete already knows the name, so it passes one in and the request
 * stays Essentials. That matters most there: a details request that closes an
 * autocomplete session with any Pro field is billed at the top rate
 * (Enterprise + Atmosphere), whatever it asked for. A tapped label has no
 * name to hand over, so it pays for `displayName`.
 */
export async function fetchPlaceDetails(
  place: google.maps.places.Place,
  knownName?: string,
): Promise<PlaceDetails | null> {
  try {
    await place.fetchFields({
      fields: knownName ? ESSENTIAL_FIELDS : [...ESSENTIAL_FIELDS, "displayName"],
    });

    const location = place.location;
    if (!location) return null;

    return {
      placeId: place.id,
      name: knownName ?? place.displayName ?? "",
      address: place.formattedAddress ?? "",
      lat: location.lat(),
      lng: location.lng(),
    };
  } catch {
    return null;
  }
}

/**
 * Lookups already paid for, kept for as long as the tab is open, so tapping
 * the same label or the same spot again costs nothing. A point is keyed to
 * four decimals, about ten metres: two taps on one spot never land on the
 * same pixel, and the address back is the same either way.
 */
const placeCache = new Map<string, PlaceDetails>();
const addressCache = new Map<string, PlaceDetails>();

function pointKey({ lat, lng }: LatLng) {
  return `${lat.toFixed(4)},${lng.toFixed(4)}`;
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
      const cached = placeCache.get(placeId);
      if (cached) return cached;
      if (!placesLib) return null;

      const place = await fetchPlaceDetails(new placesLib.Place({ id: placeId }));
      if (place) placeCache.set(placeId, place);
      return place;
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
      const key = pointKey(point);
      const cached = addressCache.get(key);
      if (cached) return cached;
      if (!geocodingLib) return null;

      try {
        const { results } = await new geocodingLib.Geocoder().geocode({
          location: point,
        });
        const match = results[0];
        if (!match?.place_id) return null;

        const formatted = match.formatted_address;
        const location = match.geometry.location;

        const place = {
          placeId: match.place_id,
          // The street line reads as a name; the whole thing is the address.
          name: formatted.split(",")[0] || formatted,
          address: formatted,
          lat: location.lat(),
          lng: location.lng(),
        };
        // Kept under the snapped point as well, which is where the pin lands
        // and so where a second tap on the same place is aimed.
        addressCache.set(key, place);
        addressCache.set(pointKey(place), place);
        return place;
      } catch {
        return null;
      }
    },
    [geocodingLib],
  );

  return { fetchPlace, lookUpAddress };
}
