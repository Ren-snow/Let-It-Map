import { dbClient, withTransaction } from "@/server/transaction";
import { NotFoundError } from "@/server/errors";
import * as likeRepo from "./repository";
import type { LikeState } from "./types";

/**
 * Setting a like rather than toggling one: a double tap, or two tabs, sends
 * the same request twice, and a toggle would undo itself where this does not.
 * The count comes back from the same transaction, so it includes this write.
 */
export async function like(userId: string, postId: string): Promise<LikeState> {
  return withTransaction(async (tx) => {
    const exists = await likeRepo.insert(tx, userId, postId);
    if (!exists) throw new NotFoundError("That post does not exist");

    return { liked: true, likeCount: await likeRepo.countForPost(tx, postId) };
  });
}

export async function unlike(
  userId: string,
  postId: string,
): Promise<LikeState> {
  return withTransaction(async (tx) => {
    await likeRepo.remove(tx, userId, postId);
    return { liked: false, likeCount: await likeRepo.countForPost(tx, postId) };
  });
}

/** How many posts someone has liked, for the profile's summary. */
export async function countByUser(userId: string): Promise<number> {
  return likeRepo.countByUser(dbClient, userId);
}
