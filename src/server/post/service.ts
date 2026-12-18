import { dbClient, withTransaction } from "@/server/transaction";
import { ForbiddenError } from "@/server/errors";
import type {
  CreatePostInput,
  PostSince,
  UpdatePostInput,
} from "@/server/schema/post";
import type { PaginatedResult } from "@/types/common";
import * as locationService from "@/server/location/service";
import * as tagService from "@/server/tag/service";
import type { Tag } from "@/server/tag/types";
import * as postRepo from "./repository";
import type { PostDetail, PostWithDetails } from "./types";

const DEFAULT_PAGE_SIZE = 20;

/** Postgres rejects a malformed uuid outright, so screen it before querying. */
const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Tags on one axis are alternatives, tags on different axes are all required:
 * John and Paul means either of them, John and Early Years means both. Either
 * rule alone fails one of those — all-OR grows the list as you narrow it, and
 * all-AND empties it the moment you pick two people.
 */
function groupByAxis(tags: Tag[]): string[][] {
  const groups = new Map<string | null, string[]>();

  for (const tag of tags) {
    const group = groups.get(tag.category);
    if (group) group.push(tag.id);
    else groups.set(tag.category, [tag.id]);
  }

  return [...groups.values()];
}

function sinceDate(since: PostSince): Date {
  const date = new Date();
  if (since === "week") date.setDate(date.getDate() - 7);
  else if (since === "month") date.setMonth(date.getMonth() - 1);
  else date.setFullYear(date.getFullYear() - 1);
  return date;
}

export async function list({
  page = 1,
  pageSize = DEFAULT_PAGE_SIZE,
  userId,
  likedBy,
  viewerId,
  tags = [],
  since,
}: {
  page?: number;
  pageSize?: number;
  /** Only this author's posts. */
  userId?: string;
  /** Only posts this person has liked. */
  likedBy?: string;
  /** Who is looking, so each post can say whether they have liked it. */
  viewerId?: string;
  /** Rows from the vocabulary, so their axes are already known. */
  tags?: Tag[];
  since?: PostSince;
}): Promise<PaginatedResult<PostWithDetails>> {
  const filter = {
    userId,
    likedBy,
    since: since ? sinceDate(since) : undefined,
    tagGroups: groupByAxis(tags),
  };

  const [data, total] = await Promise.all([
    postRepo.findMany(dbClient, {
      ...filter,
      viewerId,
      limit: pageSize,
      offset: (page - 1) * pageSize,
    }),
    postRepo.countAll(dbClient, filter),
  ]);

  return { data, total, page, totalPages: Math.ceil(total / pageSize) };
}

/** How many posts someone has written, for a summary that links to the list. */
export async function countByAuthor(userId: string): Promise<number> {
  return postRepo.countAll(dbClient, { userId });
}

/** Absence is a normal outcome for a read, so this returns null rather than throwing. */
export async function get(
  id: string,
  viewerId?: string,
): Promise<PostDetail | null> {
  if (!UUID_PATTERN.test(id)) return null;
  return postRepo.findById(dbClient, id, viewerId);
}

/**
 * Drops ids the vocabulary does not have. A client can only have been given an
 * id by us, so this is about a page left open across a change to the list
 * rather than about bad input — letting it become a foreign key error would
 * turn something harmless into a 500.
 */
async function knownTagIds(requested: string[]): Promise<string[]> {
  if (requested.length === 0) return [];

  const vocabulary = await tagService.list();
  const known = new Set(vocabulary.map((tag) => tag.id));

  return requested.filter((id) => known.has(id));
}

export async function create(
  userId: string,
  input: CreatePostInput,
): Promise<{ id: string }> {
  const tagIds = await knownTagIds(input.tagIds);

  return withTransaction(async (tx) => {
    const locationId = await locationService.findOrCreate(tx, input.location);

    const post = await postRepo.insert(tx, {
      userId,
      locationId,
      title: input.title,
      description: input.description,
    });

    await postRepo.replaceTags(tx, post.id, tagIds);

    return post;
  });
}

/**
 * Editing is limited to what the author wrote; the place stays as chosen.
 * A post that is missing and a post belonging to someone else are the same
 * answer on purpose — neither is something this user may edit.
 */
export async function update(
  userId: string,
  postId: string,
  input: UpdatePostInput,
): Promise<{ id: string }> {
  if (!UUID_PATTERN.test(postId)) {
    throw new ForbiddenError("That post does not exist, or is not yours to edit");
  }

  const tagIds = await knownTagIds(input.tagIds);

  // The text and the tags move together: throwing inside the transaction rolls
  // the whole edit back, so a rejected write leaves neither half applied.
  return withTransaction(async (tx) => {
    const updated = await postRepo.updateOwned(tx, {
      id: postId,
      userId,
      values: { title: input.title, description: input.description },
    });

    if (!updated) {
      throw new ForbiddenError(
        "That post does not exist, or is not yours to edit",
      );
    }

    await postRepo.replaceTags(tx, postId, tagIds);

    return updated;
  });
}

export async function remove(
  userId: string,
  postId: string,
): Promise<{ id: string }> {
  const deleted = UUID_PATTERN.test(postId)
    ? await postRepo.deleteOwned(dbClient, { id: postId, userId })
    : null;

  if (!deleted) {
    throw new ForbiddenError("That post does not exist, or is not yours to delete");
  }

  return deleted;
}
