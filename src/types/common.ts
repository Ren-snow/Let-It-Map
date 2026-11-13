export type PaginatedResult<T> = {
  data: T[];
  total: number;
  page: number;
  totalPages: number;
};

/** A point on the earth. Structurally Google's LatLngLiteral, deliberately
 *  ours: our own signatures should not depend on their namespace. */
export type LatLng = {
  lat: number;
  lng: number;
};

/** A place as Google Places describes it, before it becomes a location row. */
export type PlaceDetails = {
  placeId: string;
  name: string;
  address: string;
  lat: number;
  lng: number;
};

/** One autocomplete suggestion, flattened out of the Places response. */
export type PlaceSuggestion = {
  placeId: string;
  mainText: string;
  secondaryText: string;
};
