import { auth } from "@/lib/auth";
import { listMapPins } from "@/lib/cache";
import * as bookmarkService from "@/server/bookmark/service";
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
  const savedIds = userId ? await bookmarkService.listLocationIds(userId) : [];

  return (
    <div className="h-[var(--app-height)] w-full">
      <MapProvider>
        <MapExplorer
          locations={locations}
          isAuthenticated={!!userId}
          savedIds={savedIds}
          initialLocationId={place}
        />
      </MapProvider>
    </div>
  );
}
