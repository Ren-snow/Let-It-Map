import { dbClient, withTransaction } from "@/server/transaction";
import { ForbiddenError, InvalidInputError } from "@/server/errors";
import * as locationService from "@/server/location/service";
import { MAX_TRIP_STOPS } from "@/server/schema/trip";
import type {
  AddStopInput,
  CreateTripInput,
  ReplaceStopsInput,
  UpdateTripInput,
} from "@/server/schema/trip";
import * as tripRepo from "./repository";
import type { TripDetail, TripSummary } from "./types";

const NOT_YOURS = "That trip does not exist, or is not yours to change";

export async function create(
  userId: string,
  input: CreateTripInput,
): Promise<{ id: string }> {
  return tripRepo.insert(dbClient, { userId, title: input.title });
}

export async function update(
  userId: string,
  tripId: string,
  input: UpdateTripInput,
): Promise<{ id: string }> {
  const updated = await tripRepo.updateOwned(dbClient, {
    id: tripId,
    userId,
    values: { title: input.title, description: input.description },
  });
  if (!updated) throw new ForbiddenError(NOT_YOURS);
  return updated;
}

export async function remove(
  userId: string,
  tripId: string,
): Promise<{ id: string }> {
  const deleted = await tripRepo.deleteOwned(dbClient, { id: tripId, userId });
  if (!deleted) throw new ForbiddenError(NOT_YOURS);
  return deleted;
}

/**
 * Saves the editor's whole plan. Days are renumbered to run 1, 2, 3 in the
 * order they appear, so a day emptied in the editor closes up rather than
 * leaving a gap; positions are the order within each day.
 */
export async function replaceStops(
  userId: string,
  tripId: string,
  input: ReplaceStopsInput,
): Promise<{ id: string }> {
  return withTransaction(async (tx) => {
    const trip = await tripRepo.touchOwned(tx, { id: tripId, userId });
    if (!trip) throw new ForbiddenError(NOT_YOURS);

    const dayNumbers = new Map<number, number>();
    const nextPosition = new Map<number, number>();
    const locationIds = new Map<string, string>();
    const rows = [];

    for (const stop of input.stops) {
      if (!dayNumbers.has(stop.day)) dayNumbers.set(stop.day, dayNumbers.size + 1);
      const day = dayNumbers.get(stop.day)!;
      const position = nextPosition.get(day) ?? 0;
      nextPosition.set(day, position + 1);

      // The same place twice in one plan is one lookup.
      let locationId = locationIds.get(stop.location.placeId);
      if (!locationId) {
        locationId = await locationService.findOrCreate(tx, stop.location);
        locationIds.set(stop.location.placeId, locationId);
      }

      rows.push({
        locationId,
        day,
        position,
        stayMinutes: stop.stayMinutes,
        note: stop.note,
      });
    }

    await tripRepo.replaceStops(tx, tripId, rows);
    return trip;
  });
}

/** "Add to trip": onto the end of the given day, or of the last one. */
export async function addStop(
  userId: string,
  tripId: string,
  input: AddStopInput,
): Promise<{ id: string; day: number }> {
  return withTransaction(async (tx) => {
    const trip = await tripRepo.touchOwned(tx, { id: tripId, userId });
    if (!trip) throw new ForbiddenError(NOT_YOURS);

    const { total, lastDay } = await tripRepo.stopStats(tx, tripId);
    if (total >= MAX_TRIP_STOPS) {
      throw new InvalidInputError(`A trip holds at most ${MAX_TRIP_STOPS} places`);
    }

    // A day past the last would leave a gap; it becomes the next one instead.
    const day = Math.min(input.day ?? lastDay ?? 1, (lastDay ?? 0) + 1);
    const locationId = await locationService.findOrCreate(tx, input.location);
    const position = await tripRepo.countOnDay(tx, tripId, day);
    await tripRepo.insertStop(tx, tripId, {
      locationId,
      day,
      position,
      stayMinutes: null,
      note: null,
    });

    return { id: trip.id, day };
  });
}

export async function listByUser(userId: string): Promise<TripSummary[]> {
  return tripRepo.findByUser(dbClient, userId);
}

/**
 * A trip with its stops, for whoever may see it. Private trips are their
 * owner's alone, and to anyone else they do not exist.
 */
export async function get(
  tripId: string,
  viewerId: string | undefined,
): Promise<TripDetail | null> {
  const trip = await tripRepo.find(dbClient, tripId);
  if (!trip) return null;
  if (trip.visibility !== "public" && trip.userId !== viewerId) return null;

  const stops = await tripRepo.findStops(dbClient, tripId);
  return { ...trip, stops };
}
