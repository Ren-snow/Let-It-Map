import { and, eq, min } from "drizzle-orm";
import { locationVisits, locations, posts } from "@/server/db/schema";
import type { DbClient } from "@/server/transaction";
import type { VisitedLocation } from "./types";

/** Postgres' code for a foreign key pointing at nothing. */
const FOREIGN_KEY_VIOLATION = "23503";

function isForeignKeyViolation(error: unknown) {
  const cause = (error as { cause?: { code?: string } }).cause;
  return cause?.code === FOREIGN_KEY_VIOLATION;
}

/** Marking twice is absorbed; false means the location does not exist. */
export async function insert(
  dbc: DbClient,
  userId: string,
  locationId: string,
): Promise<boolean> {
  try {
    await dbc
      .insert(locationVisits)
      .values({ userId, locationId })
      .onConflictDoNothing();
    return true;
  } catch (error) {
    if (isForeignKeyViolation(error)) return false;
    throw error;
  }
}

export async function remove(
  dbc: DbClient,
  userId: string,
  locationId: string,
): Promise<void> {
  await dbc
    .delete(locationVisits)
    .where(
      and(
        eq(locationVisits.userId, userId),
        eq(locationVisits.locationId, locationId),
      ),
    );
}

const placeColumns = {
  id: locations.id,
  name: locations.name,
  address: locations.address,
};

/** The places someone marked by hand. */
export async function findMarked(
  dbc: DbClient,
  userId: string,
  locationId?: string,
): Promise<Omit<VisitedLocation, "byPost">[]> {
  return dbc
    .select({ ...placeColumns, visitedAt: locationVisits.visitedAt })
    .from(locationVisits)
    .innerJoin(locations, eq(locationVisits.locationId, locations.id))
    .where(
      and(
        eq(locationVisits.userId, userId),
        locationId ? eq(locationVisits.locationId, locationId) : undefined,
      ),
    );
}

/** The places someone has written about, dated by their first post there. */
export async function findPosted(
  dbc: DbClient,
  userId: string,
  locationId?: string,
): Promise<Omit<VisitedLocation, "byPost">[]> {
  const rows = await dbc
    .select({ ...placeColumns, visitedAt: min(posts.createdAt) })
    .from(posts)
    .innerJoin(locations, eq(posts.locationId, locations.id))
    .where(
      and(
        eq(posts.userId, userId),
        locationId ? eq(posts.locationId, locationId) : undefined,
      ),
    )
    .groupBy(locations.id);

  // min() is typed nullable, but a group exists only because a post does.
  return rows.map((row) => ({ ...row, visitedAt: row.visitedAt! }));
}
