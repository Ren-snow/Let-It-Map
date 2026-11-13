"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useMapsLibrary } from "@vis.gl/react-google-maps";
import type { PlaceSuggestion } from "@/types/common";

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
 * Keystrokes are grouped under one session token until a pick is made, which
 * is how the new API expects to be billed.
 */
export function usePlaceSearch(query: string, enabled = true) {
  const placesLib = useMapsLibrary("places");
  const [suggestions, setSuggestions] = useState<PlaceSuggestion[]>([]);
  const session = useRef<google.maps.places.AutocompleteSessionToken | null>(
    null,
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
        if (!cancelled) setSuggestions(found.flatMap(toSuggestion));
      } catch {
        if (!cancelled) setSuggestions([]);
      }
    }, DEBOUNCE_MS);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query, enabled, placesLib]);

  /** Call on picking one: the session is over, and so is its token. */
  const clearSuggestions = useCallback(() => {
    setSuggestions([]);
    session.current = null;
  }, []);

  // Stale results must not outlive the query that produced them.
  const visible = enabled && query.trim() ? suggestions : [];

  return { suggestions: visible, clearSuggestions };
}
