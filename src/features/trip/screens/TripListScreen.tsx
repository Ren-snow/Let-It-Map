import Link from "next/link";
import { ArrowLeft, ChevronRight, Globe, LogIn, Route } from "lucide-react";
import { auth } from "@/lib/auth";
import * as tripService from "@/server/trip/service";
import { SignInButton } from "@/features/auth";
import { EmptyState } from "@/components/ui/EmptyState";
import { page, radius } from "@/components/ui/tokens";
import { placeCount } from "@/lib/format";
import { NewTripButton } from "../components/NewTripButton";
import { dayCount } from "../routeLinks";

/** Your trips, the one you touched last on top. */
export async function TripListScreen() {
  const session = await auth();
  const userId = session?.user?.id;
  const trips = userId ? await tripService.listByUser(userId) : [];

  return (
    <div className={`${page.container} ${page.narrow}`}>
      <Link
        href="/trips"
        className="inline-flex items-center gap-1.5 text-sm text-muted transition-colors hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" />
        Shared trips
      </Link>

      <div className="mt-6 flex items-center justify-between gap-4">
        <h1 className="font-serif text-3xl tracking-tight">Your trips</h1>
        {userId && trips.length > 0 && <NewTripButton />}
      </div>

      <div className="mt-8">
        {!userId ? (
          <EmptyState
            icon={LogIn}
            message="Sign in to plan a trip"
            action={<SignInButton />}
          />
        ) : trips.length === 0 ? (
          <EmptyState
            icon={Route}
            message="No trips yet"
            hint="Put the places you want to see in order, day by day"
            action={<NewTripButton />}
          />
        ) : (
          <ul className="space-y-3">
            {trips.map((trip) => (
              <li key={trip.id}>
                <Link
                  href={`/trips/${trip.id}`}
                  className={`flex items-center gap-4 border border-border bg-surface p-4 transition-all hover:-translate-y-0.5 hover:border-accent/20 hover:shadow-lg ${radius.panel}`}
                >
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center bg-accent-light text-accent ${radius.control}`}
                  >
                    <Route className="h-5 w-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="flex items-center gap-1.5 font-medium">
                      <span className="truncate">{trip.title}</span>
                      {trip.visibility === "public" && (
                        <Globe
                          className="h-3.5 w-3.5 shrink-0 text-secondary"
                          aria-label="Shared"
                        />
                      )}
                    </p>
                    <p className="mt-0.5 text-sm text-muted">
                      {trip.stopCount === 0
                        ? "No places yet"
                        : `${placeCount(trip.stopCount)} · ${dayCount(trip.dayCount)}`}
                    </p>
                  </div>
                  <ChevronRight className="h-5 w-5 shrink-0 text-faint" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
