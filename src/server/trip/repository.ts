import { and, asc, count, countDistinct, desc, eq, inArray, max } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { locations, trips, tripStops, users } from "@/server/db/schema";
import type { DbClient } from "@/server/transaction";
import type {
  PublicTripSummary,
  TripDetail,
  TripStop,
  TripSummary,
} from "./types";

export async function insert(
  dbc: DbClient,
  values: {
    userId: string;
    title: string;
    description?: string | null;
    forkedFromId?: string;
  },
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
      visibility: trips.visibility,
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

/** Sharing stamps the moment; making it private again clears it. */
export async function setVisibilityOwned(
  dbc: DbClient,
  params: { id: string; userId: string; visibility: "private" | "public" },
): Promise<{ id: string } | null> {
  const [row] = await dbc
    .update(trips)
    .set({
      visibility: params.visibility,
      publishedAt: params.visibility === "public" ? new Date() : null,
    })
    .where(and(eq(trips.id, params.id), eq(trips.userId, params.userId)))
    .returning({ id: trips.id });
  return row ?? null;
}

const source = alias(trips, "source");
const sourceAuthor = alias(users, "source_author");

/**
 * The trip, its author, and the trip it was copied from with that trip's
 * visibility — whether the viewer may see the source is the service's call.
 */
export async function find(dbc: DbClient, id: string) {
  const [row] = await dbc
    .select({
      id: trips.id,
      userId: trips.userId,
      title: trips.title,
      description: trips.description,
      visibility: trips.visibility,
      publishedAt: trips.publishedAt,
      updatedAt: trips.updatedAt,
      authorName: users.name,
      authorImage: users.image,
      sourceId: source.id,
      sourceTitle: source.title,
      sourceUserId: source.userId,
      sourceVisibility: source.visibility,
      sourceAuthorName: sourceAuthor.name,
    })
    .from(trips)
    .innerJoin(users, eq(trips.userId, users.id))
    .leftJoin(source, eq(trips.forkedFromId, source.id))
    .leftJoin(sourceAuthor, eq(source.userId, sourceAuthor.id))
    .where(eq(trips.id, id))
    .limit(1);
  if (!row) return null;

  const trip: Omit<TripDetail, "stops" | "forkedFrom"> = {
    id: row.id,
    userId: row.userId,
    title: row.title,
    description: row.description,
    visibility: row.visibility,
    publishedAt: row.publishedAt,
    updatedAt: row.updatedAt,
    author: { id: row.userId, name: row.authorName, image: row.authorImage },
  };
  const forkedFrom = row.sourceId
    ? {
        id: row.sourceId,
        title: row.sourceTitle!,
        userId: row.sourceUserId!,
        visibility: row.sourceVisibility!,
        authorName: row.sourceAuthorName,
      }
    : null;
  return { trip, forkedFrom };
}

/** Shared trips, most recently shared first. */
export async function findPublic(
  dbc: DbClient,
  params: { limit: number; offset: number },
): Promise<Omit<PublicTripSummary, "placeNames">[]> {
  const rows = await dbc
    .select({
      id: trips.id,
      title: trips.title,
      stopCount: count(tripStops.id),
      dayCount: countDistinct(tripStops.day),
      publishedAt: trips.publishedAt,
      authorId: users.id,
      authorName: users.name,
      authorImage: users.image,
    })
    .from(trips)
    .innerJoin(users, eq(trips.userId, users.id))
    .leftJoin(tripStops, eq(tripStops.tripId, trips.id))
    .where(eq(trips.visibility, "public"))
    .groupBy(trips.id, users.id)
    .orderBy(desc(trips.publishedAt), desc(trips.id))
    .limit(params.limit)
    .offset(params.offset);

  return rows.map((row) => ({
    id: row.id,
    title: row.title,
    stopCount: row.stopCount,
    dayCount: row.dayCount,
    // Shared rows always carry the stamp; the column is nullable for private ones.
    publishedAt: row.publishedAt!,
    author: { id: row.authorId, name: row.authorName, image: row.authorImage },
  }));
}

export async function countPublic(dbc: DbClient): Promise<number> {
  const [row] = await dbc
    .select({ total: count() })
    .from(trips)
    .where(eq(trips.visibility, "public"));
  return row.total;
}

/**
 * Place names in route order for several trips at once, beside the list
 * query rather than joined into it, so LIMIT keeps counting trips.
 */
export async function findPlaceNames(
  dbc: DbClient,
  tripIds: string[],
): Promise<Map<string, string[]>> {
  const names = new Map<string, string[]>();
  if (tripIds.length === 0) return names;

  const rows = await dbc
    .select({ tripId: tripStops.tripId, name: locations.name })
    .from(tripStops)
    .innerJoin(locations, eq(tripStops.locationId, locations.id))
    .where(inArray(tripStops.tripId, tripIds))
    .orderBy(asc(tripStops.tripId), asc(tripStops.day), asc(tripStops.position));

  for (const row of rows) {
    names.set(row.tripId, [...(names.get(row.tripId) ?? []), row.name]);
  }
  return names;
}

/** A trip's stops as rows, ready to write into another trip. */
export async function findStopRows(dbc: DbClient, tripId: string) {
  return dbc
    .select({
      locationId: tripStops.locationId,
      day: tripStops.day,
      position: tripStops.position,
      note: tripStops.note,
    })
    .from(tripStops)
    .where(eq(tripStops.tripId, tripId))
    .orderBy(asc(tripStops.day), asc(tripStops.position));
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
