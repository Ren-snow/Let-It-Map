import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { revalidatePath, revalidateTag } from "next/cache";
import { CACHE_TAGS, EXPIRE_NOW } from "@/server/cacheTags";
import { createPostInput, updatePostInput } from "@/server/schema/post";
import { authRequired, type AuthEnv } from "@/server/api/middleware/auth";
import * as postService from "./service";

/** "/" renders per request, but revalidate anyway so a cached map stays honest. */
function revalidatePost(id: string) {
  // Every post write can move, add, retitle or remove a pin.
  revalidateTag(CACHE_TAGS.mapPins, EXPIRE_NOW);
  revalidatePath("/");
  revalidatePath("/posts");
  revalidatePath(`/posts/${id}`);
  // Writing about a place counts as having been there.
  revalidatePath("/me");
  revalidatePath("/me/visited");
}

// Chained as one expression: defining these as separate statements would still
// work at runtime but drop them from AppType, silently untyping the client.
// The validation hooks stay inline — Hono types them against each schema.
export const posts = new Hono<AuthEnv>()
  .post(
    "/",
    authRequired,
    zValidator("json", createPostInput, (result, c) => {
      if (!result.success) {
        return c.json({ error: result.error.issues[0].message }, 400);
      }
    }),
    async (c) => {
      const post = await postService.create(c.get("userId"), c.req.valid("json"));
      revalidatePost(post.id);
      return c.json(post, 201);
    },
  )
  .put(
    "/:id",
    authRequired,
    zValidator("json", updatePostInput, (result, c) => {
      if (!result.success) {
        return c.json({ error: result.error.issues[0].message }, 400);
      }
    }),
    async (c) => {
      const post = await postService.update(
        c.get("userId"),
        c.req.param("id"),
        c.req.valid("json"),
      );
      revalidatePost(post.id);
      return c.json(post);
    },
  )
  .delete("/:id", authRequired, async (c) => {
    const post = await postService.remove(c.get("userId"), c.req.param("id"));
    revalidatePost(post.id);
    return c.json(post);
  });
