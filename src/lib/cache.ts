import { unstable_cache } from "next/cache";
import * as locationService from "@/server/location/service";
import * as tagService from "@/server/tag/service";
import { CACHE_TAGS } from "@/server/cacheTags";

/**
 * Reads that every visitor shares, kept in Next's data cache between requests.
 *
 * Only reads that are the same for everyone belong here. Anything that varies
 * by viewer — whether you liked a post, which places you saved — is read fresh,
 * because a shared cache would hand one person's answer to the next.
 *
 * The cache returns JSON, so a Date would come back as a string; neither of
 * these carries one.
 */

/**
 * The map's pins. Every page view of the map would otherwise re-read every
 * location and post. Emptied by any write that changes what a pin shows: a
 * post created, edited or deleted, or an author renaming themselves.
 */
export const listMapPins = unstable_cache(
  () => locationService.listPins(),
  [CACHE_TAGS.mapPins],
  { tags: [CACHE_TAGS.mapPins] },
);

/**
 * The tag vocabulary. Rows arrive only by seeding, which no route can see, so
 * this also expires on its own after an hour rather than waiting for a tag.
 */
export const listTagVocabulary = unstable_cache(
  () => tagService.list(),
  [CACHE_TAGS.tagVocabulary],
  { tags: [CACHE_TAGS.tagVocabulary], revalidate: 3600 },
);
