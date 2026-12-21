import { auth } from "@/lib/auth";
import { listMapPins } from "@/lib/cache";
import * as bookmarkService from "@/server/bookmark/service";
import * as visitService from "@/server/visit/service";
import * as tripService from "@/server/trip/service";
import { MapProvider } from "@/components/map/MapProvider";
import { MapExplorer } from "../components/MapExplorer";

export type MapScreenProps = {
  /** `place` opens the map on one location, as the saved list links do. */
  searchParams: Promise<{ place?: string }>;
};

/**
 * Launch screen. The map is the background layer; everything else floats on it.
 */
export async function MapScreen({ searchParams }: MapScreenProps) {
  const [locations, session, { place }] = await Promise.all([
    listMapPins(),
    auth(),
    searchParams,
  ]);

  const userId = session?.user?.id;
  const [savedIds, visits, trips] = userId
    ? await Promise.all([
        bookmarkService.listLocationIds(userId),
        visitService.listByUser(userId),
        tripService.listByUser(userId),
      ])
    : [[], [], []];

  return (
    <div className="h-[var(--app-height)] w-full">
      <MapProvider>
        <MapExplorer
          locations={locations}
          isAuthenticated={!!userId}
          savedIds={savedIds}
          visits={visits.map(({ id, byPost }) => ({ id, byPost }))}
          trips={trips.map(({ id, title, stopCount }) => ({ id, title, stopCount }))}
          initialLocationId={place}
        />
      </MapProvider>
    </div>
  );
}
