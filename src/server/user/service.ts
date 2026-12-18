import { dbClient } from "@/server/transaction";
import { NotFoundError } from "@/server/errors";
import type { UpdateProfileInput } from "@/server/schema/user";
import * as userRepo from "./repository";
import type { UserProfile } from "./types";

/**
 * Called only with the signed-in user's own id, so there is no ownership
 * question here the way there is for a post — the row being written to is the
 * caller. A missing row means the account was deleted while a session for it
 * was still alive.
 */
export async function updateProfile(
  userId: string,
  input: UpdateProfileInput,
): Promise<UserProfile> {
  const updated = await userRepo.updateById(dbClient, {
    id: userId,
    values: { name: input.name },
  });

  if (!updated) {
    throw new NotFoundError("That account no longer exists");
  }

  return updated;
}
