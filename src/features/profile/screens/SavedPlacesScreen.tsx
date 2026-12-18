import Link from "next/link";
import { ArrowLeft, Bookmark, ChevronRight, LogIn, MapPin } from "lucide-react";
import { auth } from "@/lib/auth";
import * as bookmarkService from "@/server/bookmark/service";
import { SignInButton } from "@/features/auth";
import { EmptyState } from "@/components/ui/EmptyState";
import { page, radius } from "@/components/ui/tokens";
import { postCount, shortDate } from "@/lib/format";

/**
 * The places you want to go. Each one opens on the map rather than on a page
 * of its own: the map is where a place has its posts, its Street View and its
 * neighbours, and a list page would only repeat the sheet.
 */
export async function SavedPlacesScreen() {
  const session = await auth();
  const userId = session?.user?.id;
  const places = userId ? await bookmarkService.listByUser(userId) : [];

  return (
    <div className={`${page.container} ${page.narrow}`}>
      <Link
        href="/me"
        className="inline-flex items-center gap-1.5 text-sm text-muted transition-colors hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" />
        Profile
      </Link>

      <h1 className="mt-6 font-serif text-3xl tracking-tight">Want to go</h1>

      <div className="mt-8">
        {!userId ? (
          <EmptyState
            icon={LogIn}
            message="Sign in to see the places you've saved"
            action={<SignInButton />}
          />
        ) : places.length === 0 ? (
          <EmptyState
            icon={Bookmark}
            message="No saved places yet"
            hint="Tap “Want to go” on a post or a place on the map"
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
                    className={`flex h-10 w-10 shrink-0 items-center justify-center bg-accent-light text-accent ${radius.control}`}
                  >
                    <MapPin className="h-5 w-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{place.name}</p>
                    {place.address !== place.name && (
                      <p className="truncate text-sm text-muted">
                        {place.address}
                      </p>
                    )}
                    <p className="mt-1 text-xs text-faint">
                      {postCount(place.postCount)} · Saved{" "}
                      {shortDate(place.savedAt)}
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
