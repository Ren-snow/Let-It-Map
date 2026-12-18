import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { revalidatePath } from "next/cache";
import { idParam } from "@/server/schema/common";
import { authRequired, type AuthEnv } from "@/server/api/middleware/auth";
import * as likeService from "./service";

function revalidateLike(postId: string) {
  revalidatePath("/posts");
  revalidatePath(`/posts/${postId}`);
  revalidatePath("/me");
}

/**
 * PUT and DELETE rather than one toggle, so repeating a request is harmless.
 * The id is the post's: a like has no id of its own worth exposing.
 */
export const likes = new Hono<AuthEnv>()
  .put(
    "/:id",
    authRequired,
    zValidator("param", idParam, (result, c) => {
      if (!result.success) return c.json({ error: "Invalid post id" }, 400);
    }),
    async (c) => {
      const { id } = c.req.valid("param");
      const state = await likeService.like(c.get("userId"), id);
      revalidateLike(id);
      return c.json(state);
    },
  )
  .delete(
    "/:id",
    authRequired,
    zValidator("param", idParam, (result, c) => {
      if (!result.success) return c.json({ error: "Invalid post id" }, 400);
    }),
    async (c) => {
      const { id } = c.req.valid("param");
      const state = await likeService.unlike(c.get("userId"), id);
      revalidateLike(id);
      return c.json(state);
    },
  );
