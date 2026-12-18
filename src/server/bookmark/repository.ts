import { and, count, desc, eq } from "drizzle-orm";
import { locationBookmarks, locations, posts } from "@/server/db/schema";
import type { DbClient } from "@/server/transaction";
import type { SavedLocation } from "./types";

/** Postgres' code for a foreign key pointing at nothing. */
const FOREIGN_KEY_VIOLATION = "23503";

function isForeignKeyViolation(error: unknown) {
  const cause = (error as { cause?: { code?: string } }).cause;
  return cause?.code === FOREIGN_KEY_VIOLATION;
}

/** Saving twice is absorbed; false means the location does not exist. */
export async function insert(
  dbc: DbClient,
  userId: string,
  locationId: string,
): Promise<boolean> {
  try {
    await dbc
      .insert(locationBookmarks)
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
    .delete(locationBookmarks)
    .where(
      and(
        eq(locationBookmarks.userId, userId),
        eq(locationBookmarks.locationId, locationId),
      ),
    );
}

export async function findLocationIds(
  dbc: DbClient,
  userId: string,
): Promise<string[]> {
  const rows = await dbc
    .select({ locationId: locationBookmarks.locationId })
    .from(locationBookmarks)
    .where(eq(locationBookmarks.userId, userId));

  return rows.map((row) => row.locationId);
}

export async function isSaved(
  dbc: DbClient,
  userId: string,
  locationId: string,
): Promise<boolean> {
  const [row] = await dbc
    .select({ locationId: locationBookmarks.locationId })
    .from(locationBookmarks)
    .where(
      and(
        eq(locationBookmarks.userId, userId),
        eq(locationBookmarks.locationId, locationId),
      ),
    )
    .limit(1);

  return !!row;
}

/** Most recently saved first. A left join, so a place whose posts were all
 *  deleted still shows up with a count of none rather than vanishing. */
export async function findByUser(
  dbc: DbClient,
  userId: string,
): Promise<SavedLocation[]> {
  return dbc
    .select({
      id: locations.id,
      name: locations.name,
      address: locations.address,
      postCount: count(posts.id),
      savedAt: locationBookmarks.createdAt,
    })
    .from(locationBookmarks)
    .innerJoin(locations, eq(locationBookmarks.locationId, locations.id))
    .leftJoin(posts, eq(posts.locationId, locations.id))
    .where(eq(locationBookmarks.userId, userId))
    .groupBy(locations.id, locationBookmarks.createdAt)
    .orderBy(desc(locationBookmarks.createdAt));
}

export async function countByUser(
  dbc: DbClient,
  userId: string,
): Promise<number> {
  const [row] = await dbc
    .select({ total: count() })
    .from(locationBookmarks)
    .where(eq(locationBookmarks.userId, userId));

  return row.total;
}
