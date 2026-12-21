import Link from "next/link";
import {
  Bookmark,
  ChevronRight,
  FileText,
  Heart,
  LogIn,
  MapPinCheck,
  Pencil,
  PlusIcon,
  Route,
  type LucideIcon,
} from "lucide-react";
import { auth } from "@/lib/auth";
import * as postService from "@/server/post/service";
import * as likeService from "@/server/like/service";
import * as bookmarkService from "@/server/bookmark/service";
import * as visitService from "@/server/visit/service";
import * as tripService from "@/server/trip/service";
import { SignInButton, SignOutButton } from "@/features/auth";
import { Avatar } from "@/components/ui/Avatar";
import { buttonClass } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { page, radius } from "@/components/ui/tokens";
import { placeCount, postCount } from "@/lib/format";

/** The feed already lists these, filtered and paged. This only counts them. */
const MY_POSTS_HREF = "/posts?tab=mine";
const LIKED_HREF = "/posts?tab=liked";
const SAVED_HREF = "/me/saved";
const VISITED_HREF = "/me/visited";
const TRIPS_HREF = "/me/trips";
const EDIT_HREF = "/me/edit";

/** One count that opens the list it counts. */
function SummaryRow({
  href,
  icon: Icon,
  title,
  subtitle,
}: {
  href: string;
  icon: LucideIcon;
  title: string;
  subtitle: string;
}) {
  return (
    <Link
      href={href}
      className={`flex items-center gap-4 border border-border bg-surface p-5 transition-all hover:-translate-y-0.5 hover:border-accent/20 hover:shadow-lg ${radius.panel}`}
    >
      <div
        className={`flex h-11 w-11 shrink-0 items-center justify-center bg-accent-light text-accent ${radius.control}`}
      >
        <Icon className="h-5 w-5" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="font-medium">{title}</p>
        <p className="text-sm text-muted">{subtitle}</p>
      </div>
      <ChevronRight className="h-5 w-5 shrink-0 text-faint" />
    </Link>
  );
}

export async function ProfileScreen() {
  const session = await auth();
  const user = session?.user;

  // Without an id there is no "mine" to count, and an unfiltered query would
  // answer with everyone's posts.
  if (!user?.id) {
    return (
      <div className={`${page.container} ${page.narrow}`}>
        <h1 className="font-serif text-3xl tracking-tight">Profile</h1>
        <div className="mt-8">
          <EmptyState
            icon={LogIn}
            message="Sign in to see your profile"
            action={<SignInButton />}
          />
        </div>
      </div>
    );
  }

  const [total, likedTotal, savedTotal, visited, trips] = await Promise.all([
    postService.countByAuthor(user.id),
    likeService.countByUser(user.id),
    bookmarkService.countByUser(user.id),
    visitService.listByUser(user.id),
    tripService.listByUser(user.id),
  ]);

  return (
    <div className={`${page.container} ${page.narrow}`}>
      <h1 className="font-serif text-3xl tracking-tight">Profile</h1>

      <Card className="mt-8">
        <div className="flex items-center gap-4">
          <Avatar name={user.name ?? null} image={user.image ?? null} size="lg" />
          <div className="min-w-0">
            <p className="truncate font-semibold">{user.name ?? "Anonymous"}</p>
            {user.email && (
              <p className="truncate text-sm text-muted">{user.email}</p>
            )}
          </div>
        </div>

        <div className="mt-6 flex items-center justify-between gap-3 border-t border-border pt-6">
          <Link
            href={EDIT_HREF}
            className={buttonClass({ variant: "outline", size: "sm" })}
          >
            <Pencil className="h-4 w-4" />
            Edit profile
          </Link>
          <SignOutButton />
        </div>
      </Card>

      <section className="mt-10 space-y-4">
        <h2 className="font-serif text-2xl tracking-tight">Your posts</h2>

        {total === 0 ? (
          <EmptyState
            icon={FileText}
            message="You haven't shared any places yet"
            action={
              <Link href="/posts/create" className={buttonClass({ size: "sm" })}>
                <PlusIcon className="h-4 w-4" />
                Create Post
              </Link>
            }
          />
        ) : (
          <SummaryRow
            href={MY_POSTS_HREF}
            icon={FileText}
            title={postCount(total)}
            subtitle="See everything you’ve shared"
          />
        )}
      </section>

      <section className="mt-10 space-y-4">
        <h2 className="font-serif text-2xl tracking-tight">Trips</h2>
        <SummaryRow
          href={TRIPS_HREF}
          icon={Route}
          title={trips.length === 1 ? "1 trip" : `${trips.length} trips`}
          subtitle="Plan the places you want to see, day by day"
        />
      </section>

      {/* Always shown, even at zero: the row is also where you learn the
          heart and the bookmark keep things somewhere. */}
      <section className="mt-10 space-y-4">
        <h2 className="font-serif text-2xl tracking-tight">Liked &amp; saved</h2>
        <SummaryRow
          href={LIKED_HREF}
          icon={Heart}
          title={postCount(likedTotal)}
          subtitle="Posts you’ve liked"
        />
        <SummaryRow
          href={SAVED_HREF}
          icon={Bookmark}
          title={placeCount(savedTotal)}
          subtitle="Places you want to go"
        />
      </section>

      <section className="mt-10 space-y-4">
        <h2 className="font-serif text-2xl tracking-tight">Visited</h2>
        <SummaryRow
          href={VISITED_HREF}
          icon={MapPinCheck}
          title={placeCount(visited.length)}
          subtitle="Places you’ve been"
        />
      </section>
    </div>
  );
}
