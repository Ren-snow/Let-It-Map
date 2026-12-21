import Link from "next/link";
import { ArrowLeft, ChevronRight, LogIn, MapPinCheck } from "lucide-react";
import { auth } from "@/lib/auth";
import * as visitService from "@/server/visit/service";
import { SignInButton } from "@/features/auth";
import { EmptyState } from "@/components/ui/EmptyState";
import { page, radius } from "@/components/ui/tokens";

/**
 * The places you have been, marked by hand or written about. Each one opens
 * on the map, as the saved list does. No date: a mark can be made long after
 * the trip, and a post can be written long after it too.
 */
export async function VisitedPlacesScreen() {
  const session = await auth();
  const userId = session?.user?.id;
  const places = userId ? await visitService.listByUser(userId) : [];

  return (
    <div className={`${page.container} ${page.narrow}`}>
      <Link
        href="/me"
        className="inline-flex items-center gap-1.5 text-sm text-muted transition-colors hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" />
        Profile
      </Link>

      <h1 className="mt-6 font-serif text-3xl tracking-tight">Visited</h1>

      <div className="mt-8">
        {!userId ? (
          <EmptyState
            icon={LogIn}
            message="Sign in to see the places you've been"
            action={<SignInButton />}
          />
        ) : places.length === 0 ? (
          <EmptyState
            icon={MapPinCheck}
            message="No visited places yet"
            hint="Tap “Mark visited” on a place, or post about one"
          />
        ) : (
          <ul className="space-y-3">
            {places.map((place) => (
              <li key={place.id}>
                <Link
                  href={`/?place=${place.id}`}
                  className={`flex items-center gap-4 border border-border bg-surface p-4 transition-all hover:-translate-y-0.5 hover:border-accent/20 hover:shadow-lg ${radius.panel}`}
                >
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center bg-secondary-light text-secondary ${radius.control}`}
                  >
                    <MapPinCheck className="h-5 w-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{place.name}</p>
                    {place.address !== place.name && (
                      <p className="truncate text-sm text-muted">
                        {place.address}
                      </p>
                    )}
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
