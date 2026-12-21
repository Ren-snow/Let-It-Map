import type { Context } from "hono";
import { HTTPException } from "hono/http-exception";
import { ForbiddenError, InvalidInputError, NotFoundError } from "@/server/errors";

/**
 * The single place that maps domain errors onto HTTP. Services throw plain
 * domain errors and stay unaware that an HTTP layer exists at all.
 */
export function toResponse(error: Error, c: Context) {
  if (error instanceof NotFoundError) {
    return c.json({ error: error.message }, 404);
  }
  if (error instanceof InvalidInputError) {
    return c.json({ error: error.message }, 400);
  }
  if (error instanceof ForbiddenError) {
    return c.json({ error: error.message }, 403);
  }
  // Hono's own, such as a body that is not JSON: already a client error.
  if (error instanceof HTTPException) {
    return c.json({ error: error.message || "Bad request" }, error.status);
  }

  console.error(error);
  return c.json({ error: "Internal server error" }, 500);
}
