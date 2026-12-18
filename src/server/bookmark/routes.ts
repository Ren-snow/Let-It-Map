import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { revalidatePath } from "next/cache";
import { idParam } from "@/server/schema/common";
import { authRequired, type AuthEnv } from "@/server/api/middleware/auth";
import * as bookmarkService from "./service";

/** The map, the detail pages and the profile all show whether a place is saved. */
function revalidateBookmark() {
  revalidatePath("/");
  revalidatePath("/posts/[id]", "page");
  revalidatePath("/me");
  revalidatePath("/me/saved");
}

/** PUT and DELETE rather than one toggle. The id is the location's. */
export const bookmarks = new Hono<AuthEnv>()
  .put(
    "/:id",
    authRequired,
    zValidator("param", idParam, (result, c) => {
      if (!result.success) return c.json({ error: "Invalid place id" }, 400);
    }),
    async (c) => {
      const result = await bookmarkService.save(
        c.get("userId"),
        c.req.valid("param").id,
      );
      revalidateBookmark();
      return c.json(result);
    },
  )
  .delete(
    "/:id",
    authRequired,
    zValidator("param", idParam, (result, c) => {
      if (!result.success) return c.json({ error: "Invalid place id" }, 400);
    }),
    async (c) => {
      const result = await bookmarkService.unsave(
        c.get("userId"),
        c.req.valid("param").id,
      );
      revalidateBookmark();
      return c.json(result);
    },
  );
