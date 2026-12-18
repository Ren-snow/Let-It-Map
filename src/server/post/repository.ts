import { and, asc, count, desc, eq, exists, gte, inArray, sql } from "drizzle-orm";
import {
  locations,
  postLikes,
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

type Likes = { likeCount: number; isLiked: boolean };

const NO_LIKES: Likes = { likeCount: 0, isLiked: false };

function toPostWithDetails(
  row: ListRow,
  tags: Tag[],
  likes: Likes,
): PostWithDetails {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    user: { id: row.userId, name: row.userName, image: row.userImage },
    location: { name: row.locationName, address: row.locationAddress },
    tags,
    ...likes,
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
      category: tagTable.category,
    })
    .from(postTags)
    .innerJoin(tagTable, eq(postTags.tagId, tagTable.id))
    .where(inArray(postTags.postId, postIds))
    // Seeded order, so chips read the same way everywhere.
    .orderBy(asc(tagTable.sortOrder));

  for (const row of rows) {
    const { postId, ...tag } = row;
    const list = byPost.get(postId);
    if (list) list.push(tag);
    else byPost.set(postId, [tag]);
  }

  return byPost;
}

/**
 * Like counts, and whether the viewer is among them, for several posts in one
 * grouped query. A second query for the same reason the tags are one.
 */
async function findLikesByPost(
  dbc: DbClient,
  postIds: string[],
  viewerId: string | undefined,
): Promise<Map<string, Likes>> {
  const byPost = new Map<string, Likes>();
  if (postIds.length === 0) return byPost;

  const rows = await dbc
    .select({
      postId: postLikes.postId,
      likeCount: count(),
      isLiked: viewerId
        ? sql<boolean>`bool_or(${postLikes.userId} = ${viewerId})`
        : sql<boolean>`false`,
    })
    .from(postLikes)
    .where(inArray(postLikes.postId, postIds))
    .groupBy(postLikes.postId);

  for (const { postId, ...likes } of rows) byPost.set(postId, likes);

  return byPost;
}

/** What the post list can be narrowed by. Every field is optional and they combine. */
export type PostListFilter = {
  userId?: string;
  /** Only posts this person has liked, most recently liked first. */
  likedBy?: string;
  /** Posted at or after this moment. */
  since?: Date;
  /** Each group is a set of alternatives; a post must match every group. */
  tagGroups?: string[][];
};

/**
 * One WHERE for both the page and its count, so the two can never disagree
 * about which posts are in the list.
 *
 * Tags are tested with EXISTS rather than a join for the same reason the tags
 * themselves come back in a second query: a join repeats the post per tag.
 */
function listWhere(dbc: DbClient, filter: PostListFilter) {
  return and(
    filter.userId ? eq(posts.userId, filter.userId) : undefined,
    filter.likedBy
      ? exists(
          dbc
            .select({ one: sql`1` })
            .from(postLikes)
            .where(
              and(
                eq(postLikes.postId, posts.id),
                eq(postLikes.userId, filter.likedBy),
              ),
            ),
        )
      : undefined,
    filter.since ? gte(posts.createdAt, filter.since) : undefined,
    ...(filter.tagGroups ?? []).map((tagIds) =>
      exists(
        dbc
          .select({ one: sql`1` })
          .from(postTags)
          .where(
            and(eq(postTags.postId, posts.id), inArray(postTags.tagId, tagIds)),
          ),
      ),
    ),
  );
}

export async function findMany(
  dbc: DbClient,
  params: PostListFilter & {
    limit: number;
    offset: number;
    /** Who is looking, for isLiked. Not a filter. */
    viewerId?: string;
  },
): Promise<PostWithDetails[]> {
  // The liked list reads in the order things were liked, which is the order
  // someone remembers them in; every other list reads newest post first.
  const order = params.likedBy
    ? desc(
        sql`(select ${postLikes.createdAt} from ${postLikes} where ${postLikes.postId} = ${posts.id} and ${postLikes.userId} = ${params.likedBy})`,
      )
    : desc(posts.createdAt);

  const rows = await dbc
    .select(listColumns)
    .from(posts)
    .innerJoin(users, eq(posts.userId, users.id))
    .innerJoin(locations, eq(posts.locationId, locations.id))
    .where(listWhere(dbc, params))
    .orderBy(order, desc(posts.id))
    .limit(params.limit)
    .offset(params.offset);

  const ids = rows.map((row) => row.id);
  const [tagsByPost, likesByPost] = await Promise.all([
    findTagsByPost(dbc, ids),
    findLikesByPost(dbc, ids, params.viewerId),
  ]);

  return rows.map((row) =>
    toPostWithDetails(
      row,
      tagsByPost.get(row.id) ?? [],
      likesByPost.get(row.id) ?? NO_LIKES,
    ),
  );
}

export async function countAll(
  dbc: DbClient,
  filter: PostListFilter,
): Promise<number> {
  const [row] = await dbc
    .select({ total: count() })
    .from(posts)
    .where(listWhere(dbc, filter));

  return row.total;
}

export async function findById(
  dbc: DbClient,
  id: string,
  viewerId?: string,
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

  const [tagsByPost, likesByPost] = await Promise.all([
    findTagsByPost(dbc, [row.id]),
    findLikesByPost(dbc, [row.id], viewerId),
  ]);

  return {
    ...toPostWithDetails(
      row,
      tagsByPost.get(row.id) ?? [],
      likesByPost.get(row.id) ?? NO_LIKES,
    ),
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
