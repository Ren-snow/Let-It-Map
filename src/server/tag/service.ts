import { dbClient } from "@/server/transaction";
import * as tagRepo from "./repository";
import type { Tag } from "./types";

/**
 * The vocabulary is read-only here: rows arrive by seeding, so there is
 * nothing for a route to write and this domain has no routes.ts.
 */
export async function list(): Promise<Tag[]> {
  return tagRepo.findAll(dbClient);
}

/** Null for an unknown slug, so a made-up ?tag= reads as no filter. */
export async function getBySlug(slug: string): Promise<Tag | null> {
  return tagRepo.findBySlug(dbClient, slug);
}
