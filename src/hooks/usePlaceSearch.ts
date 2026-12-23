"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useMapsLibrary } from "@vis.gl/react-google-maps";
import type { PlaceDetails, PlaceSuggestion } from "@/types/common";
import { fetchPlaceDetails } from "./usePlaceLookup";

const DEBOUNCE_MS = 300;

function toSuggestion(
  suggestion: google.maps.places.AutocompleteSuggestion,
): PlaceSuggestion[] {
  const prediction = suggestion.placePrediction;
  if (!prediction?.placeId) return [];

  return [
    {
      placeId: prediction.placeId,
      mainText: prediction.mainText?.text ?? prediction.text.text,
      secondaryText: prediction.secondaryText?.text ?? "",
    },
  ];
}

/**
 * Place autocomplete, debounced, as our own flat suggestions rather than
 * Google's shapes — callers should not have to know about `structured_format`.
 *
 * Uses the current Places API (AutocompleteSuggestion), not the
 * AutocompleteService that Google closed to new projects in March 2025.
 * Keystrokes are grouped under one session token, and the pick fetches its
 * details through the same token (`toPlace()`), which closes the session: the
 * requests before it are then free and only the details are billed. Fetching
 * the details by id instead would abandon the session and bill every request.
 */
export function usePlaceSearch(query: string, enabled = true) {
  const placesLib = useMapsLibrary("places");
  const [suggestions, setSuggestions] = useState<PlaceSuggestion[]>([]);
  const session = useRef<google.maps.places.AutocompleteSessionToken | null>(
    null,
  );
  // The predictions behind the visible suggestions, which hold the token.
  const predictions = useRef(
    new Map<string, google.maps.places.PlacePrediction>(),
  );

  useEffect(() => {
    if (!placesLib || !enabled || !query.trim()) return;

    let cancelled = false;
    const timer = setTimeout(async () => {
      session.current ??= new placesLib.AutocompleteSessionToken();

      try {
        const { suggestions: found } =
          await placesLib.AutocompleteSuggestion.fetchAutocompleteSuggestions({
            input: query,
            sessionToken: session.current,
          });
        if (cancelled) return;
        predictions.current = new Map(
          found.flatMap(({ placePrediction }) =>
            placePrediction ? [[placePrediction.placeId, placePrediction]] : [],
          ),
        );
        setSuggestions(found.flatMap(toSuggestion));
      } catch {
        if (!cancelled) setSuggestions([]);
      }
    }, DEBOUNCE_MS);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query, enabled, placesLib]);

  /** Ends the session without a pick, e.g. when the box is cleared. */
  const clearSuggestions = useCallback(() => {
    setSuggestions([]);
    predictions.current = new Map();
    session.current = null;
  }, []);

  /** Resolves a suggestion to its place, closing the session it belongs to. */
  const pickSuggestion = useCallback(
    async (placeId: string): Promise<PlaceDetails | null> => {
      const prediction = predictions.current.get(placeId);
      if (!prediction) return null;

      const place = await fetchPlaceDetails(prediction.toPlace());
      if (place) clearSuggestions();
      return place;
    },
    [clearSuggestions],
  );

  // Stale results must not outlive the query that produced them.
  const visible = enabled && query.trim() ? suggestions : [];

  return { suggestions: visible, clearSuggestions, pickSuggestion };
}
