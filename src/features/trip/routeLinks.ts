type Point = { placeId: string; latitude: number; longitude: number };

/**
 * Google Maps on a phone's browser takes at most three waypoints, so a day
 * longer than five places opens as several legs, each starting where the last
 * one ended.
 */
const PLACES_PER_LEG = 5;

function coords(point: Point) {
  return `${point.latitude},${point.longitude}`;
}

/**
 * Walking directions through a day's places, in order. Place ids ride along
 * with the coordinates, so Maps opens on the named place rather than the
 * nearest address to a dot.
 */
export function dayRouteLinks(points: Point[]): string[] {
  if (points.length === 0) return [];

  if (points.length === 1) {
    const params = new URLSearchParams({
      api: "1",
      destination: coords(points[0]),
      destination_place_id: points[0].placeId,
    });
    return [`https://www.google.com/maps/dir/?${params}`];
  }

  const links: string[] = [];
  for (let start = 0; start < points.length - 1; start += PLACES_PER_LEG - 1) {
    const leg = points.slice(start, start + PLACES_PER_LEG);
    const [origin, ...rest] = leg;
    const destination = rest[rest.length - 1];
    const waypoints = rest.slice(0, -1);

    const params = new URLSearchParams({
      api: "1",
      travelmode: "walking",
      origin: coords(origin),
      origin_place_id: origin.placeId,
      destination: coords(destination),
      destination_place_id: destination.placeId,
    });
    if (waypoints.length > 0) {
      params.set("waypoints", waypoints.map(coords).join("|"));
      params.set("waypoint_place_ids", waypoints.map((p) => p.placeId).join("|"));
    }
    links.push(`https://www.google.com/maps/dir/?${params}`);
  }
  return links;
}

/** "45 min", "1 h", "1 h 30 min". */
export function stayLabel(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours === 0) return `${rest} min`;
  return rest === 0 ? `${hours} h` : `${hours} h ${rest} min`;
}

export const STAY_OPTIONS = [15, 30, 45, 60, 90, 120, 180, 240];

export function dayCount(count: number): string {
  return count === 1 ? "1 day" : `${count} days`;
}
