"use client";

import { useEffect, useRef, useState } from "react";
import { Search, X } from "lucide-react";
import { usePlaceSearch } from "@/hooks/usePlaceSearch";
import { usePlaceLookup } from "@/hooks/usePlaceLookup";
import { fieldClass, labelClass } from "@/components/ui/TextField";
import { radius } from "@/components/ui/tokens";
import type { PlaceDetails } from "@/types/common";

/**
 * `field` sits in a form; `overlay` floats on the map, where it has to carry
 * its own background and a way to clear itself.
 */
const APPEARANCE = {
  field: {
    input: fieldClass,
    list: `border border-border bg-surface shadow-lg ${radius.control}`,
  },
  overlay: {
    input: `w-full border border-border/50 bg-background/90 py-3 pl-11 pr-10 text-sm shadow-lg backdrop-blur-xl placeholder:text-faint focus:border-accent focus:outline-none ${radius.panel}`,
    list: `border border-border bg-surface shadow-xl ${radius.panel}`,
  },
} as const;

/**
 * Finds a place by name and reports the whole thing, resolved.
 *
 * The only place search in the app — the map screen and the create flow both
 * come through here, which is why the chrome is a prop and not a fork.
 */
export function PlaceSearchBox({
  onPick,
  id = "placeSearch",
  label,
  placeholder = "Search for a place",
  appearance = "field",
}: {
  onPick: (place: PlaceDetails) => void;
  id?: string;
  /** Rendered as a <label> when given; otherwise the placeholder carries it. */
  label?: string;
  placeholder?: string;
  appearance?: keyof typeof APPEARANCE;
}) {
  const [query, setQuery] = useState("");
  const [pickedLabel, setPickedLabel] = useState<string | null>(null);
  const [isDismissed, setIsDismissed] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // Nothing to suggest while the box still shows the name that was picked.
  const { suggestions, clearSuggestions } = usePlaceSearch(
    query,
    query !== pickedLabel,
  );
  const { fetchPlace } = usePlaceLookup();

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (!containerRef.current?.contains(e.target as Node)) setIsDismissed(true);
    }
    document.addEventListener("click", handleClick);
    return () => document.removeEventListener("click", handleClick);
  }, []);

  const style = APPEARANCE[appearance];
  const isOpen = !isDismissed && suggestions.length > 0;

  async function handlePick(placeId: string, pickedText: string) {
    const place = await fetchPlace(placeId);
    if (!place) return;

    setQuery(pickedText);
    setPickedLabel(pickedText);
    setIsDismissed(true);
    clearSuggestions();
    onPick(place);
  }

  function clear() {
    setQuery("");
    setPickedLabel(null);
    clearSuggestions();
  }

  return (
    <div ref={containerRef} className="relative">
      {label && (
        <label htmlFor={id} className={labelClass}>
          {label}
        </label>
      )}

      <div className="relative">
        <Search
          className={`pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 ${
            appearance === "overlay" ? "text-muted" : "text-faint"
          }`}
        />
        <input
          id={id}
          type="text"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setIsDismissed(false);
          }}
          onFocus={() => setIsDismissed(false)}
          placeholder={placeholder}
          autoComplete="off"
          aria-label={label ?? placeholder}
          className={`${style.input} ${appearance === "field" ? "pl-11" : ""}`.trimEnd()}
        />
        {appearance === "overlay" && query && (
          <button
            type="button"
            onClick={clear}
            aria-label="Clear search"
            className={`absolute right-3 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center text-muted transition-colors hover:bg-foreground/5 ${radius.round}`}
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {isOpen && (
        <ul
          className={`absolute inset-x-0 top-full z-30 mt-2 overflow-hidden ${style.list}`}
        >
          {suggestions.map((suggestion) => (
            <li key={suggestion.placeId}>
              <button
                type="button"
                onClick={() =>
                  handlePick(suggestion.placeId, suggestion.mainText)
                }
                className="block w-full border-b border-border px-4 py-3 text-left text-sm transition-colors last:border-b-0 hover:bg-foreground/5"
              >
                <span className="font-medium text-foreground">
                  {suggestion.mainText}
                </span>
                {suggestion.secondaryText && (
                  <span className="ml-1.5 text-muted">
                    {suggestion.secondaryText}
                  </span>
                )}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
