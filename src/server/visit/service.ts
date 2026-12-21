import { dbClient } from "@/server/transaction";
import { NotFoundError } from "@/server/errors";
import * as visitRepo from "./repository";
import type { VisitedLocation } from "./types";

/** Set rather than toggled, so a repeated request cannot undo itself. */
export async function markVisited(
  userId: string,
  locationId: string,
): Promise<{ visited: boolean }> {
  const exists = await visitRepo.insert(dbClient, userId, locationId);
  if (!exists) throw new NotFoundError("That place does not exist");
  return { visited: true };
}

/**
 * Clears the mark. A place someone has posted about stays visited all the
 * same, which the answer says, so the button can settle on the truth.
 */
export async function unmarkVisited(
  userId: string,
  locationId: string,
): Promise<{ visited: boolean }> {
  await visitRepo.remove(dbClient, userId, locationId);
  const posted = await visitRepo.findPosted(dbClient, userId, locationId);
  return { visited: posted.length > 0 };
}

/**
 * Marked and posted places together, most recent first. A place that is both
 * counts once, as posted, dated by whichever came first.
 */
export async function listByUser(userId: string): Promise<VisitedLocation[]> {
  return merge(
    await Promise.all([
      visitRepo.findMarked(dbClient, userId),
      visitRepo.findPosted(dbClient, userId),
    ]),
  );
}

export async function find(
  userId: string,
  locationId: string,
): Promise<VisitedLocation | null> {
  const [visit] = merge(
    await Promise.all([
      visitRepo.findMarked(dbClient, userId, locationId),
      visitRepo.findPosted(dbClient, userId, locationId),
    ]),
  );
  return visit ?? null;
}

type Place = Omit<VisitedLocation, "byPost">;

function merge([marked, posted]: [Place[], Place[]]): VisitedLocation[] {
  const byId = new Map<string, VisitedLocation>();

  for (const place of marked) byId.set(place.id, { ...place, byPost: false });
  for (const place of posted) {
    const earlier = byId.get(place.id)?.visitedAt;
    byId.set(place.id, {
      ...place,
      visitedAt:
        earlier && earlier < place.visitedAt ? earlier : place.visitedAt,
      byPost: true,
    });
  }

  return [...byId.values()].sort(
    (a, b) => b.visitedAt.getTime() - a.visitedAt.getTime(),
  );
}
