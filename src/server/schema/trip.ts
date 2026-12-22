import { z } from "zod";
import { locationInput } from "@/server/schema/location";

/** Long enough for a week abroad, short enough to keep one page readable. */
export const MAX_TRIP_DAYS = 14;
export const MAX_TRIP_STOPS = 60;

const title = z
  .string()
  .trim()
  .min(1, "Give the trip a name")
  .max(100, "Keep the name under 100 characters");

export const createTripInput = z.object({ title });

export const updateTripInput = z.object({
  title,
  description: z
    .string()
    .trim()
    .max(1000, "Keep the description under 1000 characters")
    .transform((value) => value || null)
    .nullable()
    .default(null),
});

const day = z.number().int().min(1).max(MAX_TRIP_DAYS);

/**
 * One stop as the editor holds it. The place travels whole rather than as an
 * id, because a place nobody has posted about has no row until this save.
 */
const stopInput = z.object({
  location: locationInput,
  day,
  note: z
    .string()
    .trim()
    .max(500, "Keep each note under 500 characters")
    .transform((value) => value || null)
    .nullable()
    .default(null),
});

/** The whole plan, in order. Position within a day is the order given here. */
export const replaceStopsInput = z.object({
  stops: z
    .array(stopInput)
    .max(MAX_TRIP_STOPS, `A trip holds at most ${MAX_TRIP_STOPS} places`),
});

/** "Add to trip" from anywhere: onto the end of a day, the last one by default. */
export const addStopInput = z.object({
  location: locationInput,
  day: day.optional(),
});

export const tripVisibility = z.enum(["private", "public"]);

export const setVisibilityInput = z.object({ visibility: tripVisibility });

export type TripVisibility = z.infer<typeof tripVisibility>;
export type CreateTripInput = z.infer<typeof createTripInput>;
export type UpdateTripInput = z.infer<typeof updateTripInput>;
export type ReplaceStopsInput = z.infer<typeof replaceStopsInput>;
export type AddStopInput = z.infer<typeof addStopInput>;
