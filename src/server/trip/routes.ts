import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { revalidatePath } from "next/cache";
import { idParam } from "@/server/schema/common";
import {
  addStopInput,
  createTripInput,
  replaceStopsInput,
  setVisibilityInput,
  updateTripInput,
} from "@/server/schema/trip";
import { authRequired, type AuthEnv } from "@/server/api/middleware/auth";
import * as tripService from "./service";

/** The owner's list, the profile count, the shared list and the trip's own page. */
function revalidateTrip(id: string) {
  revalidatePath("/me");
  revalidatePath("/me/trips");
  revalidatePath("/trips");
  revalidatePath(`/trips/${id}`);
}

const tripId = zValidator("param", idParam, (result, c) => {
  if (!result.success) return c.json({ error: "Invalid trip id" }, 400);
});

// Chained as one expression so every route stays in AppType.
export const trips = new Hono<AuthEnv>()
  .post(
    "/",
    authRequired,
    zValidator("json", createTripInput, (result, c) => {
      if (!result.success) {
        return c.json({ error: result.error.issues[0].message }, 400);
      }
    }),
    async (c) => {
      const trip = await tripService.create(c.get("userId"), c.req.valid("json"));
      revalidateTrip(trip.id);
      return c.json(trip, 201);
    },
  )
  .put(
    "/:id",
    authRequired,
    tripId,
    zValidator("json", updateTripInput, (result, c) => {
      if (!result.success) {
        return c.json({ error: result.error.issues[0].message }, 400);
      }
    }),
    async (c) => {
      const trip = await tripService.update(
        c.get("userId"),
        c.req.valid("param").id,
        c.req.valid("json"),
      );
      revalidateTrip(trip.id);
      return c.json(trip);
    },
  )
  .delete("/:id", authRequired, tripId, async (c) => {
    const trip = await tripService.remove(c.get("userId"), c.req.valid("param").id);
    revalidateTrip(trip.id);
    return c.json(trip);
  })
  .put(
    "/:id/stops",
    authRequired,
    tripId,
    zValidator("json", replaceStopsInput, (result, c) => {
      if (!result.success) {
        return c.json({ error: result.error.issues[0].message }, 400);
      }
    }),
    async (c) => {
      const trip = await tripService.replaceStops(
        c.get("userId"),
        c.req.valid("param").id,
        c.req.valid("json"),
      );
      revalidateTrip(trip.id);
      return c.json(trip);
    },
  )
  .put(
    "/:id/visibility",
    authRequired,
    tripId,
    zValidator("json", setVisibilityInput, (result, c) => {
      if (!result.success) {
        return c.json({ error: result.error.issues[0].message }, 400);
      }
    }),
    async (c) => {
      const trip = await tripService.setVisibility(
        c.get("userId"),
        c.req.valid("param").id,
        c.req.valid("json").visibility,
      );
      revalidateTrip(trip.id);
      return c.json(trip);
    },
  )
  .post("/:id/fork", authRequired, tripId, async (c) => {
    const copy = await tripService.fork(c.get("userId"), c.req.valid("param").id);
    revalidateTrip(copy.id);
    return c.json(copy, 201);
  })
  .post(
    "/:id/stops",
    authRequired,
    tripId,
    zValidator("json", addStopInput, (result, c) => {
      if (!result.success) {
        return c.json({ error: result.error.issues[0].message }, 400);
      }
    }),
    async (c) => {
      const result = await tripService.addStop(
        c.get("userId"),
        c.req.valid("param").id,
        c.req.valid("json"),
      );
      revalidateTrip(result.id);
      return c.json(result, 201);
    },
  );
