import type { LocationWithPosts } from "@/server/location/types";

/** Roughly a city's worth of ground: two pins further apart than this are not
 *  the same place as far as a first view is concerned. */
const CLUSTER_RADIUS_KM = 30;
const KM_PER_DEGREE_LATITUDE = 111;
/** The map is 256px square at zoom 0, and doubles with every level. */
const TILE_SIZE_PX = 256;

function distanceKm(a: LocationWithPosts, b: LocationWithPosts) {
  const northSouth = (a.latitude - b.latitude) * KM_PER_DEGREE_LATITUDE;
  // A degree of longitude shrinks towards the poles.
  const eastWest =
    (a.longitude - b.longitude) *
    KM_PER_DEGREE_LATITUDE *
    Math.cos((a.latitude * Math.PI) / 180);

  return Math.hypot(northSouth, eastWest);
}

/** Longitude ranges wrap at the antimeridian; latitude never does. */
export function isWithin(
  location: LocationWithPosts,
  bounds: google.maps.LatLngBoundsLiteral,
) {
  const { north, south, east, west } = bounds;
  const inLatitude = location.latitude >= south && location.latitude <= north;
  const inLongitude =
    west <= east
      ? location.longitude >= west && location.longitude <= east
      : location.longitude >= west || location.longitude <= east;

  return inLatitude && inLongitude;
}

/**
 * The locations around whichever one has the most posts near it.
 *
 * Framing every pin stops working as soon as posts span continents: fitting
 * New York and Tokyo pulls the camera back to the whole globe, where no pin
 * can be read, the map does not even fill the frame, and "posts in this area"
 * means the planet. Opening on the busiest neighbourhood keeps the first view
 * worth looking at, and it is read from the data rather than hardcoded — when
 * the posts move, so does the opening view.
 *
 * Scored by neighbourhood rather than by single pin, because five places with
 * two posts each is a livelier corner of the map than one place with four.
 * O(n²) over locations, which is the right trade while there are hundreds.
 */
export function densestCluster(
  locations: LocationWithPosts[],
): LocationWithPosts[] {
  if (locations.length === 0) return [];

  let centre = locations[0];
  let bestWeight = -1;

  for (const candidate of locations) {
    const weight = locations.reduce(
      (total, other) =>
        distanceKm(other, candidate) <= CLUSTER_RADIUS_KM
          ? total + other.posts.length
          : total,
      0,
    );

    if (weight > bestWeight) {
      bestWeight = weight;
      centre = candidate;
    }
  }

  return locations.filter(
    (location) => distanceKm(location, centre) <= CLUSTER_RADIUS_KM,
  );
}

/**
 * The zoom below which the world no longer fills the frame.
 *
 * Mercator stops at ±85°, so a map shorter than its container is drawn with
 * grey above and below it. Clamping to this means that gap cannot appear —
 * not on load, and not when someone pinches all the way out. Google will not
 * let the camera leave the world vertically once it fills the frame, so this
 * is also all that is needed: no latitude restriction, which is just as well,
 * since a longitude restriction of -180..180 is a zero-width range once
 * Google normalises both ends onto the same meridian.
 *
 * Rounded up to a whole level, because fractional zoom is only honoured on
 * vector maps and a floor that gets rounded down would let the gap back in.
 */
export function minZoomFor(viewportHeightPx: number): number | undefined {
  if (viewportHeightPx <= 0) return undefined;
  return Math.ceil(Math.log2(viewportHeightPx / TILE_SIZE_PX));
}
