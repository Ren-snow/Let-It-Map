import { dbClient } from "@/server/transaction";
import { NotFoundError } from "@/server/errors";
import * as bookmarkRepo from "./repository";
import type { SavedLocation } from "./types";

/** Set rather than toggled, so a repeated request cannot undo itself. */
export async function save(
  userId: string,
  locationId: string,
): Promise<{ saved: boolean }> {
  const exists = await bookmarkRepo.insert(dbClient, userId, locationId);
  if (!exists) throw new NotFoundError("That place does not exist");
  return { saved: true };
}

export async function unsave(
  userId: string,
  locationId: string,
): Promise<{ saved: boolean }> {
  await bookmarkRepo.remove(dbClient, userId, locationId);
  return { saved: false };
}

/** Which pins on the map are yours to filter by. */
export async function listLocationIds(userId: string): Promise<string[]> {
  return bookmarkRepo.findLocationIds(dbClient, userId);
}

export async function isSaved(
  userId: string,
  locationId: string,
): Promise<boolean> {
  return bookmarkRepo.isSaved(dbClient, userId, locationId);
}

export async function listByUser(userId: string): Promise<SavedLocation[]> {
  return bookmarkRepo.findByUser(dbClient, userId);
}

export async function countByUser(userId: string): Promise<number> {
  return bookmarkRepo.countByUser(dbClient, userId);
}
