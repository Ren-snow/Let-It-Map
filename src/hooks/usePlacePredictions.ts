"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useMapsLibrary } from "@vis.gl/react-google-maps";
import { usePlaceLookup } from "./usePlaceLookup";

const DEBOUNCE_MS = 300;

/**
 * Google Places autocomplete. Debounces the query and resolves the full
 * details of a picked prediction. Knows nothing about posts or locations.
 */
export function usePlacePredictions(query: string, enabled = true) {
  const placesLib = useMapsLibrary("places");
  const autocompleteService =
    useRef<google.maps.places.AutocompleteService | null>(null);
  const [predictions, setPredictions] = useState<
    google.maps.places.AutocompletePrediction[]
  >([]);
  const { fetchDetails } = usePlaceLookup();

  useEffect(() => {
    if (!placesLib) return;
    autocompleteService.current = new placesLib.AutocompleteService();
  }, [placesLib]);

  useEffect(() => {
    if (!enabled || !query.trim()) return;

    const timer = setTimeout(() => {
      autocompleteService.current?.getPlacePredictions(
        { input: query },
        (results) => setPredictions(results ?? []),
      );
    }, DEBOUNCE_MS);

    return () => clearTimeout(timer);
  }, [query, enabled, placesLib]);

  const clearPredictions = useCallback(() => setPredictions([]), []);

  // Stale results must not outlive the query that produced them.
  const visible = enabled && query.trim() ? predictions : [];

  return { predictions: visible, clearPredictions, fetchDetails };
}
