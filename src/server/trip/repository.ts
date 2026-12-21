import { and, asc, count, countDistinct, desc, eq, max } from "drizzle-orm";
import { locations, trips, tripStops } from "@/server/db/schema";
import type { DbClient } from "@/server/transaction";
import type { TripDetail, TripStop, TripSummary } from "./types";

export async function insert(
  dbc: DbClient,
  values: { userId: string; title: string },
): Promise<{ id: string }> {
  const [row] = await dbc
    .insert(trips)
    .values(values)
    .returning({ id: trips.id });
  return row;
}

export async function updateOwned(
  dbc: DbClient,
  params: {
    id: string;
    userId: string;
    values: { title: string; description: string | null };
  },
): Promise<{ id: string } | null> {
  const [row] = await dbc
    .update(trips)
    .set({ ...params.values, updatedAt: new Date() })
    .where(and(eq(trips.id, params.id), eq(trips.userId, params.userId)))
    .returning({ id: trips.id });
  return row ?? null;
}

/**
 * Marks the trip as changed, and only if it is this person's. Stop writes go
 * through here first, so the owner check and the timestamp are one statement.
 */
export async function touchOwned(
  dbc: DbClient,
  params: { id: string; userId: string },
): Promise<{ id: string } | null> {
  const [row] = await dbc
    .update(trips)
    .set({ updatedAt: new Date() })
    .where(and(eq(trips.id, params.id), eq(trips.userId, params.userId)))
    .returning({ id: trips.id });
  return row ?? null;
}

export async function deleteOwned(
  dbc: DbClient,
  params: { id: string; userId: string },
): Promise<{ id: string } | null> {
  const [row] = await dbc
    .delete(trips)
    .where(and(eq(trips.id, params.id), eq(trips.userId, params.userId)))
    .returning({ id: trips.id });
  return row ?? null;
}

/** Most recently changed first, so the trip being planned stays on top. */
export async function findByUser(
  dbc: DbClient,
  userId: string,
): Promise<TripSummary[]> {
  return dbc
    .select({
      id: trips.id,
      title: trips.title,
      stopCount: count(tripStops.id),
      dayCount: countDistinct(tripStops.day),
      updatedAt: trips.updatedAt,
    })
    .from(trips)
    .leftJoin(tripStops, eq(tripStops.tripId, trips.id))
    .where(eq(trips.userId, userId))
    .groupBy(trips.id)
    .orderBy(desc(trips.updatedAt), desc(trips.id));
}

export async function find(
  dbc: DbClient,
  id: string,
): Promise<Omit<TripDetail, "stops"> | null> {
  const [row] = await dbc
    .select({
      id: trips.id,
      userId: trips.userId,
      title: trips.title,
      description: trips.description,
      visibility: trips.visibility,
      updatedAt: trips.updatedAt,
    })
    .from(trips)
    .where(eq(trips.id, id))
    .limit(1);
  return row ?? null;
}

export async function findStops(
  dbc: DbClient,
  tripId: string,
): Promise<TripStop[]> {
  const rows = await dbc
    .select({
      id: tripStops.id,
      day: tripStops.day,
      position: tripStops.position,
      stayMinutes: tripStops.stayMinutes,
      note: tripStops.note,
      locationId: locations.id,
      placeId: locations.placeId,
      name: locations.name,
      address: locations.address,
      latitude: locations.latitude,
      longitude: locations.longitude,
    })
    .from(tripStops)
    .innerJoin(locations, eq(tripStops.locationId, locations.id))
    .where(eq(tripStops.tripId, tripId))
    .orderBy(asc(tripStops.day), asc(tripStops.position));

  return rows.map((row) => ({
    id: row.id,
    day: row.day,
    position: row.position,
    stayMinutes: row.stayMinutes,
    note: row.note,
    location: {
      id: row.locationId,
      placeId: row.placeId,
      name: row.name,
      address: row.address,
      latitude: Number(row.latitude),
      longitude: Number(row.longitude),
    },
  }));
}

type StopRow = {
  locationId: string;
  day: number;
  position: number;
  stayMinutes: number | null;
  note: string | null;
};

/**
 * Sets a trip's stops to exactly this list. Replacing rather than diffing is
 * what lets the editor send its whole state; inside the caller's transaction,
 * a reader never sees the trip empty.
 */
export async function replaceStops(
  dbc: DbClient,
  tripId: string,
  stops: StopRow[],
): Promise<void> {
  await dbc.delete(tripStops).where(eq(tripStops.tripId, tripId));
  if (stops.length > 0) {
    await dbc.insert(tripStops).values(stops.map((stop) => ({ ...stop, tripId })));
  }
}

export async function insertStop(
  dbc: DbClient,
  tripId: string,
  stop: StopRow,
): Promise<void> {
  await dbc.insert(tripStops).values({ ...stop, tripId });
}

/** How full the trip is, and which day is its last. */
export async function stopStats(
  dbc: DbClient,
  tripId: string,
): Promise<{ total: number; lastDay: number | null }> {
  const [row] = await dbc
    .select({ total: count(), lastDay: max(tripStops.day) })
    .from(tripStops)
    .where(eq(tripStops.tripId, tripId));
  return row;
}

export async function countOnDay(
  dbc: DbClient,
  tripId: string,
  day: number,
): Promise<number> {
  const [row] = await dbc
    .select({ total: count() })
    .from(tripStops)
    .where(and(eq(tripStops.tripId, tripId), eq(tripStops.day, day)));
  return row.total;
}
