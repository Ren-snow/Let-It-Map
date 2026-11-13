"use client";

import { useEffect, useRef, useState } from "react";
import { Search } from "lucide-react";
import { usePlacePredictions } from "@/hooks/usePlacePredictions";
import type { PlaceDetails } from "@/types/common";
import { fieldClass, labelClass } from "@/components/ui/TextField";

/**
 * Finds a place by name. Reporting one is a request to go there — what gets
 * picked is decided on the map.
 */
export function PlaceSearchInput({
  onPick,
}: {
  onPick: (place: PlaceDetails) => void;
}) {
  const [inputVal, setInputVal] = useState("");
  const [pickedName, setPickedName] = useState<string | null>(null);
  const [isDismissed, setIsDismissed] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // Nothing to suggest while the box still shows the name that was picked.
  const { predictions, clearPredictions, fetchDetails } = usePlacePredictions(
    inputVal,
    inputVal !== pickedName,
  );

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (!containerRef.current?.contains(e.target as Node)) setIsDismissed(true);
    }
    document.addEventListener("click", handleClick);
    return () => document.removeEventListener("click", handleClick);
  }, []);

  const isOpen = !isDismissed && predictions.length > 0;

  async function handleSelect(placeId: string) {
    const details = await fetchDetails(placeId);
    if (!details) return;
    setInputVal(details.name);
    setPickedName(details.name);
    setIsDismissed(true);
    clearPredictions();
    onPick(details);
  }

  return (
    <div ref={containerRef} className="relative">
      <label htmlFor="placeSearch" className={labelClass}>
        Find a place
      </label>
      <div className="relative">
        <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" />
        <input
          id="placeSearch"
          type="text"
          value={inputVal}
          onChange={(e) => {
            setInputVal(e.target.value);
            setIsDismissed(false);
          }}
          onFocus={() => setIsDismissed(false)}
          placeholder="Name or address"
          autoComplete="off"
          className={`${fieldClass} pl-11`}
        />
      </div>

      {isOpen && (
        <ul className="absolute left-0 right-0 z-30 mt-1 overflow-hidden rounded-xl border border-border bg-surface shadow-lg">
          {predictions.map((p) => (
            <li key={p.place_id}>
              <button
                type="button"
                onClick={() => handleSelect(p.place_id)}
                className="block w-full border-b border-border px-4 py-3 text-left text-sm transition-colors last:border-b-0 hover:bg-foreground/5"
              >
                <span className="font-medium text-foreground">
                  {p.structured_formatting.main_text}
                </span>
                <span className="ml-1.5 text-muted">
                  {p.structured_formatting.secondary_text}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
