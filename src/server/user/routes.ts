import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { revalidatePath, revalidateTag } from "next/cache";
import { CACHE_TAGS, EXPIRE_NOW } from "@/server/cacheTags";
import { avatarInput, updateProfileInput } from "@/server/schema/user";
import { authRequired, type AuthEnv } from "@/server/api/middleware/auth";
import * as userService from "./service";

/**
 * A name or a picture is printed beside every post, so there is no narrower
 * path to revalidate than the whole tree.
 */
function revalidateEverything() {
  revalidatePath("/", "layout");
}

/**
 * There is no id in any path: the only account anyone may edit is their own,
 * so the session names the row and nothing in the request can point elsewhere.
 */
export const user = new Hono<AuthEnv>()
  .put(
    "/",
    authRequired,
    zValidator("json", updateProfileInput, (result, c) => {
      if (!result.success) {
        return c.json({ error: result.error.issues[0].message }, 400);
      }
    }),
    async (c) => {
      const profile = await userService.updateProfile(
        c.get("userId"),
        c.req.valid("json"),
      );
      // The map's sheet prints "by <name>" under each post.
      revalidateTag(CACHE_TAGS.mapPins, EXPIRE_NOW);
      revalidateEverything();
      return c.json(profile);
    },
  )
  .put(
    "/avatar",
    authRequired,
    zValidator("form", avatarInput, (result, c) => {
      if (!result.success) {
        return c.json({ error: result.error.issues[0].message }, 400);
      }
    }),
    async (c) => {
      const profile = await userService.changeAvatar(
        c.get("userId"),
        c.req.valid("form").file,
      );
      revalidateEverything();
      return c.json(profile);
    },
  )
  .delete("/avatar", authRequired, async (c) => {
    const profile = await userService.removeAvatar(c.get("userId"));
    revalidateEverything();
    return c.json(profile);
  });
