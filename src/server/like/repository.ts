import { and, count, eq } from "drizzle-orm";
import { postLikes } from "@/server/db/schema";
import type { DbClient } from "@/server/transaction";

/** Postgres' code for a foreign key pointing at nothing. */
const FOREIGN_KEY_VIOLATION = "23503";

function isForeignKeyViolation(error: unknown) {
  const cause = (error as { cause?: { code?: string } }).cause;
  return cause?.code === FOREIGN_KEY_VIOLATION;
}

/**
 * Liking twice is not an error, so a repeat is absorbed. Returns false when
 * the post does not exist, which the foreign key reports in the same round
 * trip a separate existence check would have cost.
 */
export async function insert(
  dbc: DbClient,
  userId: string,
  postId: string,
): Promise<boolean> {
  try {
    await dbc.insert(postLikes).values({ userId, postId }).onConflictDoNothing();
    return true;
  } catch (error) {
    if (isForeignKeyViolation(error)) return false;
    throw error;
  }
}

/** Unliking something never liked is the same outcome, so it is not an error. */
export async function remove(
  dbc: DbClient,
  userId: string,
  postId: string,
): Promise<void> {
  await dbc
    .delete(postLikes)
    .where(and(eq(postLikes.userId, userId), eq(postLikes.postId, postId)));
}

export async function countForPost(
  dbc: DbClient,
  postId: string,
): Promise<number> {
  const [row] = await dbc
    .select({ total: count() })
    .from(postLikes)
    .where(eq(postLikes.postId, postId));

  return row.total;
}

export async function countByUser(
  dbc: DbClient,
  userId: string,
): Promise<number> {
  const [row] = await dbc
    .select({ total: count() })
    .from(postLikes)
    .where(eq(postLikes.userId, userId));

  return row.total;
}
