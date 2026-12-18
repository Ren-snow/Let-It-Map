import { dbClient } from "@/server/transaction";
import { InvalidInputError, NotFoundError } from "@/server/errors";
import * as storage from "@/server/storage";
import type { UpdateProfileInput } from "@/server/schema/user";
import * as userRepo from "./repository";
import type { UserProfile } from "./types";

const AVATAR_BUCKET = "avatars";

/** What the first bytes of each accepted format are. The declared type is the
 *  client's word for it; these are the file's. */
const SIGNATURES: { type: string; extension: string; test: (b: Uint8Array) => boolean }[] = [
  {
    type: "image/webp",
    extension: "webp",
    // "RIFF", four bytes of size, then "WEBP".
    test: (b) =>
      b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 &&
      b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50,
  },
  {
    type: "image/jpeg",
    extension: "jpg",
    test: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
  },
  {
    type: "image/png",
    extension: "png",
    test: (b) => b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47,
  },
];

function missingAccount(): never {
  throw new NotFoundError("That account no longer exists");
}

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
  if (!updated) missingAccount();

  return updated;
}

/**
 * Replaces the picture with an uploaded one.
 *
 * Each upload gets a path of its own rather than overwriting the last, so no
 * cache anywhere can go on serving the old face under the new URL. The
 * previous file is removed afterwards, and only if it was ours: a provider's
 * picture is just a URL we were handed.
 */
export async function changeAvatar(
  userId: string,
  file: File,
): Promise<UserProfile> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  const format = SIGNATURES.find((signature) => signature.test(bytes));
  if (!format) {
    throw new InvalidInputError("Use a WebP, JPEG or PNG picture");
  }

  const path = `${userId}/${crypto.randomUUID()}.${format.extension}`;
  await storage.upload(AVATAR_BUCKET, path, bytes, format.type);

  const previous = await userRepo.findImage(dbClient, userId);
  const updated = await userRepo.updateById(dbClient, {
    id: userId,
    values: { image: storage.publicUrl(AVATAR_BUCKET, path) },
  });

  if (!updated) {
    await storage.remove(AVATAR_BUCKET, [path]);
    missingAccount();
  }

  await removeOwnFile(previous);
  return updated;
}

/** Back to initials. A provider's picture does not come back: the row only
 *  ever held one picture, and signing in again does not rewrite it. */
export async function removeAvatar(userId: string): Promise<UserProfile> {
  const previous = await userRepo.findImage(dbClient, userId);
  const updated = await userRepo.updateById(dbClient, {
    id: userId,
    values: { image: null },
  });
  if (!updated) missingAccount();

  await removeOwnFile(previous);
  return updated;
}

/**
 * Best effort. The row already points elsewhere, so a file left behind costs
 * a little storage and nothing anyone can see; failing the request over it
 * would report a change that did in fact happen as an error.
 */
async function removeOwnFile(url: string | null) {
  const path = url ? storage.pathFromPublicUrl(AVATAR_BUCKET, url) : null;
  if (!path) return;

  try {
    await storage.remove(AVATAR_BUCKET, [path]);
  } catch (error) {
    console.error(error);
  }
}
