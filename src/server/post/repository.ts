import { and, asc, count, desc, eq, inArray } from "drizzle-orm";
import {
  locations,
  postTags,
  posts,
  tags as tagTable,
  users,
} from "@/server/db/schema";
import type { DbClient } from "@/server/transaction";
import type { Tag } from "@/server/tag/types";
import type { PostDetail, PostWithDetails } from "./types";

const listColumns = {
  id: posts.id,
  title: posts.title,
  description: posts.description,
  createdAt: posts.createdAt,
  updatedAt: posts.updatedAt,
  userId: users.id,
  userName: users.name,
  userImage: users.image,
  locationName: locations.name,
  locationAddress: locations.address,
};

type ListRow = {
  id: string;
  title: string;
  description: string;
  createdAt: Date;
  updatedAt: Date;
  userId: string;
  userName: string | null;
  userImage: string | null;
  locationName: string;
  locationAddress: string;
};

function toPostWithDetails(row: ListRow, tags: Tag[]): PostWithDetails {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    user: { id: row.userId, name: row.userName, image: row.userImage },
    location: { name: row.locationName, address: row.locationAddress },
    tags,
  };
}

/**
 * Tags for several posts in one query, grouped by post.
 *
 * Joining them into the list query instead would repeat each post once per tag
 * and make LIMIT count tag rows rather than posts, quietly shortening the page.
 */
async function findTagsByPost(
  dbc: DbClient,
  postIds: string[],
): Promise<Map<string, Tag[]>> {
  const byPost = new Map<string, Tag[]>();
  if (postIds.length === 0) return byPost;

  const rows = await dbc
    .select({
      postId: postTags.postId,
      id: tagTable.id,
      slug: tagTable.slug,
      name: tagTable.name,
    })
    .from(postTags)
    .innerJoin(tagTable, eq(postTags.tagId, tagTable.id))
    .where(inArray(postTags.postId, postIds))
    // Seeded order, so chips read the same way everywhere.
    .orderBy(asc(tagTable.sortOrder));

  for (const row of rows) {
    const list = byPost.get(row.postId);
    const tag = { id: row.id, slug: row.slug, name: row.name };
    if (list) list.push(tag);
    else byPost.set(row.postId, [tag]);
  }

  return byPost;
}

export async function findMany(
  dbc: DbClient,
  params: { limit: number; offset: number; userId?: string },
): Promise<PostWithDetails[]> {
  const rows = await dbc
    .select(listColumns)
    .from(posts)
    .innerJoin(users, eq(posts.userId, users.id))
    .innerJoin(locations, eq(posts.locationId, locations.id))
    .where(params.userId ? eq(posts.userId, params.userId) : undefined)
    .orderBy(desc(posts.createdAt))
    .limit(params.limit)
    .offset(params.offset);

  const tagsByPost = await findTagsByPost(dbc, rows.map((row) => row.id));

  return rows.map((row) => toPostWithDetails(row, tagsByPost.get(row.id) ?? []));
}

export async function countAll(
  dbc: DbClient,
  params: { userId?: string },
): Promise<number> {
  const [row] = await dbc
    .select({ total: count() })
    .from(posts)
    .where(params.userId ? eq(posts.userId, params.userId) : undefined);

  return row.total;
}

export async function findById(
  dbc: DbClient,
  id: string,
): Promise<PostDetail | null> {
  const [row] = await dbc
    .select({
      ...listColumns,
      locationId: locations.id,
      placeId: locations.placeId,
      latitude: locations.latitude,
      longitude: locations.longitude,
    })
    .from(posts)
    .innerJoin(users, eq(posts.userId, users.id))
    .innerJoin(locations, eq(posts.locationId, locations.id))
    .where(eq(posts.id, id))
    .limit(1);

  if (!row) return null;

  const tagsByPost = await findTagsByPost(dbc, [row.id]);

  return {
    ...toPostWithDetails(row, tagsByPost.get(row.id) ?? []),
    location: {
      id: row.locationId,
      placeId: row.placeId,
      name: row.locationName,
      address: row.locationAddress,
      latitude: Number(row.latitude),
      longitude: Number(row.longitude),
    },
  };
}

export async function insert(
  dbc: DbClient,
  values: {
    userId: string;
    locationId: string;
    title: string;
    description: string;
  },
): Promise<{ id: string }> {
  const [row] = await dbc
    .insert(posts)
    .values(values)
    .returning({ id: posts.id });

  return { id: row.id };
}

/**
 * Ownership is part of the WHERE clause rather than a separate read, so there
 * is no window between checking and writing. No match means either the post is
 * gone or it belongs to somebody else — the caller decides what that means.
 */
export async function updateOwned(
  dbc: DbClient,
  params: {
    id: string;
    userId: string;
    values: { title: string; description: string };
  },
): Promise<{ id: string } | null> {
  const [row] = await dbc
    .update(posts)
    .set({ ...params.values, updatedAt: new Date() })
    .where(and(eq(posts.id, params.id), eq(posts.userId, params.userId)))
    .returning({ id: posts.id });

  return row ?? null;
}

export async function deleteOwned(
  dbc: DbClient,
  params: { id: string; userId: string },
): Promise<{ id: string } | null> {
  const [row] = await dbc
    .delete(posts)
    .where(and(eq(posts.id, params.id), eq(posts.userId, params.userId)))
    .returning({ id: posts.id });

  return row ?? null;
}

/**
 * Sets a post's tags to exactly this list. Replacing rather than diffing keeps
 * the caller from having to know what was there before; the whole thing runs
 * inside the post's own transaction, so a reader never sees the empty moment.
 */
export async function replaceTags(
  dbc: DbClient,
  postId: string,
  tagIds: string[],
): Promise<void> {
  await dbc.delete(postTags).where(eq(postTags.postId, postId));
  if (tagIds.length === 0) return;

  await dbc
    .insert(postTags)
    .values(tagIds.map((tagId) => ({ postId, tagId })))
    .onConflictDoNothing();
}
