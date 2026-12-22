import { dbClient, withTransaction } from "@/server/transaction";
import { ForbiddenError, InvalidInputError, NotFoundError } from "@/server/errors";
import * as locationService from "@/server/location/service";
import { MAX_TRIP_STOPS } from "@/server/schema/trip";
import type {
  AddStopInput,
  CreateTripInput,
  ReplaceStopsInput,
  TripVisibility,
  UpdateTripInput,
} from "@/server/schema/trip";
import type { PaginatedResult } from "@/types/common";
import * as tripRepo from "./repository";
import type { PublicTripSummary, TripDetail, TripSummary } from "./types";

/** How many place names a list card shows before it trails off. */
const PREVIEW_PLACES = 3;

/** Who may look at a trip: anyone once it is shared, its owner always. */
function canSee(
  trip: { userId: string; visibility: TripVisibility },
  viewerId: string | undefined,
) {
  return trip.visibility === "public" || trip.userId === viewerId;
}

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
      note: null,
    });

    return { id: trip.id, day };
  });
}

export async function setVisibility(
  userId: string,
  tripId: string,
  visibility: TripVisibility,
): Promise<{ id: string }> {
  const updated = await tripRepo.setVisibilityOwned(dbClient, {
    id: tripId,
    userId,
    visibility,
  });
  if (!updated) throw new ForbiddenError(NOT_YOURS);
  return updated;
}

/**
 * Copies a trip into the viewer's own, private, to change as they like. A
 * trip they cannot see cannot be copied, and says so as not existing — the
 * same answer a private trip gives anyone else.
 */
export async function fork(
  userId: string,
  tripId: string,
): Promise<{ id: string }> {
  return withTransaction(async (tx) => {
    const found = await tripRepo.find(tx, tripId);
    if (!found || !canSee(found.trip, userId)) {
      throw new NotFoundError("That trip does not exist");
    }

    const copy = await tripRepo.insert(tx, {
      userId,
      title: found.trip.title,
      description: found.trip.description,
      forkedFromId: found.trip.id,
    });
    const stops = await tripRepo.findStopRows(tx, tripId);
    await tripRepo.replaceStops(tx, copy.id, stops);
    return copy;
  });
}

export async function listByUser(userId: string): Promise<TripSummary[]> {
  return tripRepo.findByUser(dbClient, userId);
}

export async function listPublic({
  page = 1,
  pageSize = 20,
}: {
  page?: number;
  pageSize?: number;
}): Promise<PaginatedResult<PublicTripSummary>> {
  const [rows, total] = await Promise.all([
    tripRepo.findPublic(dbClient, {
      limit: pageSize,
      offset: (page - 1) * pageSize,
    }),
    tripRepo.countPublic(dbClient),
  ]);
  const names = await tripRepo.findPlaceNames(
    dbClient,
    rows.map((row) => row.id),
  );

  return {
    data: rows.map((row) => ({
      ...row,
      placeNames: (names.get(row.id) ?? []).slice(0, PREVIEW_PLACES),
    })),
    total,
    page,
    totalPages: Math.ceil(total / pageSize),
  };
}

/**
 * A trip with its stops, for whoever may see it. A private trip is its
 * owner's alone, and to anyone else it does not exist. Where it was copied
 * from is shown only while the viewer could still open that trip too.
 */
export async function get(
  tripId: string,
  viewerId: string | undefined,
): Promise<TripDetail | null> {
  const found = await tripRepo.find(dbClient, tripId);
  if (!found || !canSee(found.trip, viewerId)) return null;

  const stops = await tripRepo.findStops(dbClient, tripId);
  const source = found.forkedFrom;
  return {
    ...found.trip,
    forkedFrom:
      source && canSee(source, viewerId)
        ? { id: source.id, title: source.title, authorName: source.authorName }
        : null,
    stops,
  };
}
