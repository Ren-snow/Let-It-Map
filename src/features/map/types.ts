import type { LocationWithPosts } from "@/server/location/types";
import type { PlaceDetails } from "@/types/common";

/**
 * What the sheet is showing.
 *
 * A place the database has a row for, or one it does not. The second is why
 * this is a union rather than a location with an empty `posts` array: a place
 * nobody has written about yet has no id, and pretending otherwise would let
 * a caller link to a row that is not there.
 */
export type Selection =
  | { kind: "saved"; location: LocationWithPosts }
  | { kind: "new"; place: PlaceDetails };

/** The fields both kinds have, so the map and the sheet read one shape. */
export function placeOf(selection: Selection): PlaceDetails {
  if (selection.kind === "new") return selection.place;

  const { placeId, name, address, latitude, longitude } = selection.location;
  return { placeId, name, address, lat: latitude, lng: longitude };
}
