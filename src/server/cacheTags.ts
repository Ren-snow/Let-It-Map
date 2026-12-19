/**
 * Names for the server-side caches, shared by the readers that fill them and
 * the routes that empty them. Plain strings, so the domain layer can name a
 * cache without knowing that Next.js is what keeps it.
 */
export const CACHE_TAGS = {
  /** Every location with its posts, as the map draws them. */
  mapPins: "map-pins",
  /** The seeded tag vocabulary. */
  tagVocabulary: "tag-vocabulary",
} as const;

/** Expire at once rather than serving one more stale copy, so the writer's
 *  own next read already sees the write. */
export const EXPIRE_NOW = { expire: 0 } as const;
