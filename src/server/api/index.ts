import { Hono } from "hono";
import { toResponse } from "./errors";
import { bookmarks } from "@/server/bookmark/routes";
import { likes } from "@/server/like/routes";
import { posts } from "@/server/post/routes";
import { trips } from "@/server/trip/routes";
import { user } from "@/server/user/routes";
import { visits } from "@/server/visit/routes";

/** Chained so the route types survive into AppType for the typed client. */
const app = new Hono()
  .basePath("/api")
  .route("/posts", posts)
  .route("/likes", likes)
  .route("/bookmarks", bookmarks)
  .route("/visits", visits)
  .route("/trips", trips)
  .route("/user", user);

app.onError(toResponse);

/** Consumed by src/lib/api/client.ts. Types only — no server code ships. */
export type AppType = typeof app;

export { app };
