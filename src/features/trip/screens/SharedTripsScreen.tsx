import Link from "next/link";
import { ChevronRight, Route } from "lucide-react";
import { auth } from "@/lib/auth";
import * as tripService from "@/server/trip/service";
import { Avatar } from "@/components/ui/Avatar";
import { buttonClass } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Pagination } from "@/components/ui/Pagination";
import { page, radius } from "@/components/ui/tokens";
import { placeCount } from "@/lib/format";
import { NewTripButton } from "../components/NewTripButton";
import { dayCount } from "../routeLinks";

const PAGE_SIZE = 20;

export type SharedTripsScreenProps = {
  searchParams: Promise<{ page?: string }>;
};

/**
 * Trips people have shared, newest first. Each opens on its own page, where
 * it can be followed as it is or copied and made your own.
 */
export async function SharedTripsScreen({ searchParams }: SharedTripsScreenProps) {
  const [{ page: pageParam }, session] = await Promise.all([searchParams, auth()]);
  const currentPage = Math.max(1, Number(pageParam) || 1);
  const isSignedIn = !!session?.user?.id;
  const result = await tripService.listPublic({
    page: currentPage,
    pageSize: PAGE_SIZE,
  });

  return (
    <div className={`${page.container} ${page.narrow}`}>
      <div className="flex items-center justify-between gap-4">
        <h1 className="font-serif text-3xl tracking-tight">Trips</h1>
        {isSignedIn && (
          <Link
            href="/me/trips"
            className={buttonClass({ variant: "outline", size: "sm" })}
          >
            Your trips
          </Link>
        )}
      </div>
      <p className="mt-2 text-sm text-muted">
        Routes other fans have walked or planned. Copy one to make it yours.
      </p>

      <div className="mt-8">
        {result.data.length === 0 ? (
          <EmptyState
            icon={Route}
            message="No shared trips yet"
            hint="Plan one and share it from its page"
            action={isSignedIn ? <NewTripButton /> : undefined}
          />
        ) : (
          <ul className="space-y-3">
            {result.data.map((trip) => (
              <li key={trip.id}>
                <Link
                  href={`/trips/${trip.id}`}
                  className={`flex items-center gap-4 border border-border bg-surface p-4 transition-all hover:-translate-y-0.5 hover:border-accent/20 hover:shadow-lg ${radius.panel}`}
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{trip.title}</p>
                    {trip.placeNames.length > 0 && (
                      <p className="mt-1 truncate text-sm text-muted">
                        {trip.placeNames.join(" → ")}
                        {trip.stopCount > trip.placeNames.length && " → …"}
                      </p>
                    )}
                    <div className="mt-2 flex items-center gap-2 text-xs text-faint">
                      <Avatar name={trip.author.name} image={trip.author.image} />
                      <span className="truncate">
                        {trip.author.name ?? "Anonymous"} ·{" "}
                        {trip.stopCount === 0
                          ? "No places yet"
                          : `${placeCount(trip.stopCount)} · ${dayCount(trip.dayCount)}`}
                      </span>
                    </div>
                  </div>
                  <ChevronRight className="h-5 w-5 shrink-0 text-faint" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="mt-8">
        <Pagination
          page={result.page}
          totalPages={result.totalPages}
          basePath="/trips"
        />
      </div>
    </div>
  );
}
