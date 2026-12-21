import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Clock, ExternalLink, Pencil, Route } from "lucide-react";
import { auth } from "@/lib/auth";
import * as tripService from "@/server/trip/service";
import * as visitService from "@/server/visit/service";
import { VisitButton, visitState } from "@/features/visit";
import { MapProvider } from "@/components/map/MapProvider";
import { buttonClass } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { page, radius } from "@/components/ui/tokens";
import { placeCount } from "@/lib/format";
import type { TripStop } from "@/server/trip/types";
import { TripMap } from "../components/TripMap";
import { dayCount, dayRouteLinks, stayLabel } from "../routeLinks";

export type TripDetailScreenProps = {
  params: Promise<{ id: string }>;
};

function groupByDay(stops: TripStop[]) {
  const days = new Map<number, TripStop[]>();
  for (const stop of stops) {
    days.set(stop.day, [...(days.get(stop.day) ?? []), stop]);
  }
  return [...days.entries()];
}

/**
 * A trip to follow on the day: the map, then each day's places in order with
 * a link that walks them in Google Maps, and a tick for each one you reach.
 */
export async function TripDetailScreen({ params }: TripDetailScreenProps) {
  const [{ id }, session] = await Promise.all([params, auth()]);
  const viewerId = session?.user?.id;
  const trip = await tripService.get(id, viewerId);

  if (!trip) notFound();

  const isOwner = trip.userId === viewerId;
  const visits = viewerId ? await visitService.listByUser(viewerId) : [];
  const visitById = new Map(visits.map((visit) => [visit.id, visit]));
  const days = groupByDay(trip.stops);

  // One number per stop across the whole trip, matching the pins.
  const numberOf = new Map(trip.stops.map((stop, index) => [stop.id, index + 1]));

  return (
    <div className={`${page.container} ${page.narrow}`}>
      <div className="flex items-center justify-between gap-4">
        <Link
          href="/me/trips"
          className="inline-flex items-center gap-1.5 text-sm text-muted transition-colors hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Trips
        </Link>
        {isOwner && (
          <Link
            href={`/trips/${trip.id}/edit`}
            className={buttonClass({ variant: "outline", size: "sm" })}
          >
            <Pencil className="h-4 w-4" />
            Edit
          </Link>
        )}
      </div>

      <h1 className="mt-6 font-serif text-3xl tracking-tight">{trip.title}</h1>
      {trip.stops.length > 0 && (
        <p className="mt-2 text-sm text-muted">
          {placeCount(trip.stops.length)} · {dayCount(days.length)}
        </p>
      )}
      {trip.description && (
        <p className="mt-4 whitespace-pre-line text-foreground">{trip.description}</p>
      )}

      {trip.stops.length === 0 ? (
        <div className="mt-8">
          <EmptyState
            icon={Route}
            message="No places in this trip yet"
            hint="Add them here, or with “Add to trip” on the map"
            action={
              isOwner ? (
                <Link
                  href={`/trips/${trip.id}/edit`}
                  className={buttonClass({ size: "sm" })}
                >
                  <Pencil className="h-4 w-4" />
                  Add places
                </Link>
              ) : undefined
            }
          />
        </div>
      ) : (
        <>
          <div className={`mt-8 h-64 overflow-hidden border border-border ${radius.panel}`}>
            <MapProvider>
              <TripMap
                points={trip.stops.map((stop) => ({
                  id: stop.id,
                  number: numberOf.get(stop.id)!,
                  latitude: stop.location.latitude,
                  longitude: stop.location.longitude,
                }))}
              />
            </MapProvider>
          </div>

          {days.map(([day, stops]) => {
            const links = dayRouteLinks(
              stops.map((stop) => ({
                placeId: stop.location.placeId,
                latitude: stop.location.latitude,
                longitude: stop.location.longitude,
              })),
            );

            return (
              <section key={day} className="mt-10">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-serif text-2xl tracking-tight">Day {day}</h2>
                  <div className="flex flex-wrap gap-2">
                    {links.map((href, index) => (
                      <a
                        key={href}
                        href={href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={buttonClass({ variant: "outline", size: "sm" })}
                      >
                        <ExternalLink className="h-4 w-4" />
                        {links.length === 1
                          ? "Open in Google Maps"
                          : `Part ${index + 1}`}
                      </a>
                    ))}
                  </div>
                </div>

                <ol className="mt-4 space-y-3">
                  {stops.map((stop) => (
                    <li
                      key={stop.id}
                      className={`border border-border bg-surface p-4 ${radius.panel}`}
                    >
                      <div className="flex items-start gap-3">
                        <span
                          className={`mt-0.5 flex h-7 min-w-7 shrink-0 items-center justify-center bg-accent px-1.5 text-xs font-semibold text-white ${radius.round}`}
                        >
                          {numberOf.get(stop.id)}
                        </span>
                        <div className="min-w-0 flex-1">
                          <Link
                            href={`/?place=${stop.location.id}`}
                            className="font-medium transition-colors hover:text-accent"
                          >
                            {stop.location.name}
                          </Link>
                          {stop.location.address !== stop.location.name && (
                            <p className="truncate text-sm text-muted">
                              {stop.location.address}
                            </p>
                          )}
                          {stop.stayMinutes !== null && (
                            <p className="mt-1 inline-flex items-center gap-1 text-xs text-muted">
                              <Clock className="h-3.5 w-3.5" />
                              {stayLabel(stop.stayMinutes)}
                            </p>
                          )}
                          {stop.note && (
                            <p className="mt-2 whitespace-pre-line text-sm text-foreground">
                              {stop.note}
                            </p>
                          )}
                        </div>
                      </div>
                      {viewerId && (
                        <div className="mt-3 pl-10">
                          <VisitButton
                            locationId={stop.location.id}
                            initialState={visitState(visitById.get(stop.location.id))}
                            isAuthenticated
                            signInReturnTo={`/trips/${trip.id}`}
                          />
                        </div>
                      )}
                    </li>
                  ))}
                </ol>
              </section>
            );
          })}
        </>
      )}
    </div>
  );
}
