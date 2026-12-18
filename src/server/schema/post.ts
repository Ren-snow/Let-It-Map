import { z } from "zod";
import { locationInput } from "@/server/schema/location";

const title = z.string().min(1).max(100, "Title must be between 1 and 100 characters");
const description = z
  .string()
  .min(1)
  .max(2000, "Description must be between 1 and 2000 characters");

/** Enough to say something without turning a feed card into a wall of chips. */
export const MAX_POST_TAGS = 5;

/** Tagging is optional, so an omitted list means no tags rather than an error. */
const tagIds = z
  .array(z.uuid())
  .max(MAX_POST_TAGS, `Pick at most ${MAX_POST_TAGS} tags`)
  .default([]);

/** What the author writes. The place is chosen once and never edited. */
export const updatePostInput = z.object({ title, description, tagIds });

export const createPostInput = updatePostInput.extend({
  location: locationInput,
});

/**
 * How far back the post list can reach. Presets rather than a date range: the
 * question is "what is new", and which period a post is about is what the
 * era tags are for.
 */
export const postSince = z.enum(["week", "month", "year"]);

export type PostSince = z.infer<typeof postSince>;
export type UpdatePostInput = z.infer<typeof updatePostInput>;
export type CreatePostInput = z.infer<typeof createPostInput>;
