import Link from "next/link";
import { PlusIcon, FileText, Heart, SearchX } from "lucide-react";
import { auth } from "@/lib/auth";
import * as postService from "@/server/post/service";
import { SignInButton } from "@/features/auth";
import * as tagService from "@/server/tag/service";
import { postSince } from "@/server/schema/post";
import { buttonClass } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { page } from "@/components/ui/tokens";
import { Pagination } from "@/components/ui/Pagination";
import { PostCard } from "../components/PostCard";
import { PostFilter } from "../components/PostFilter";
import { PostTabs, type TabKey } from "../components/PostTabs";
import { listHref, listParams, type PostListQuery } from "../listQuery";

const PAGE_SIZE = 20;

const EMPTY: Record<TabKey, { icon: typeof FileText; message: string; hint?: string }> = {
  all: { icon: FileText, message: "No posts yet. Be the first to share a place!" },
  mine: { icon: FileText, message: "You haven't shared any places yet" },
  liked: {
    icon: Heart,
    message: "You haven't liked any posts yet",
    hint: "Tap the heart on a post to keep it here",
  },
};

export type PostListScreenProps = {
  searchParams: Promise<{
    tab?: string;
    page?: string;
    /** Comma-separated tag slugs. */
    tag?: string;
    since?: string;
  }>;
};

export async function PostListScreen({ searchParams }: PostListScreenProps) {
  const { tab, page: pageParam, tag, since } = await searchParams;
  const currentTab: TabKey =
    tab === "mine" || tab === "liked" ? tab : "all";
  const currentPage = Math.max(1, Number(pageParam) || 1);
  const [session, vocabulary] = await Promise.all([auth(), tagService.list()]);

  // Unknown slugs and dates are dropped rather than rejected: a stale or
  // hand-edited link should still show a list, just a less narrowed one.
  const requestedSlugs = new Set(tag?.split(",") ?? []);
  const selectedTags = vocabulary.filter((t) => requestedSlugs.has(t.slug));
  const query: PostListQuery = {
    tab: currentTab,
    tags: selectedTags.map((t) => t.slug),
    since: postSince.safeParse(since).data,
  };
  const isFiltered = selectedTags.length > 0 || !!query.since;

  const userId = session?.user?.id;
  // "Yours" and "Liked" both need someone to be yours. Without an id they show
  // a sign-in prompt instead, never an unfiltered list under their heading.
  const needsAccount = currentTab !== "all" && !userId;

  const result = needsAccount
    ? null
    : await postService.list({
        page: currentPage,
        pageSize: PAGE_SIZE,
        userId: currentTab === "mine" ? userId : undefined,
        likedBy: currentTab === "liked" ? userId : undefined,
        viewerId: userId,
        tags: selectedTags,
        since: query.since,
      });

  const createLink = (
    <Link href="/posts/create" className={buttonClass({ size: "sm" })}>
      <PlusIcon className="h-4 w-4" />
      Create Post
    </Link>
  );

  return (
    <div className={`space-y-8 ${page.container} ${page.wide}`}>
      <div className="flex items-center justify-between gap-4">
        <h1 className="font-serif text-3xl tracking-tight">Posts</h1>
        <Link
          href="/posts/create"
          className={buttonClass({ size: "sm", className: "shrink-0" })}
        >
          <PlusIcon className="h-4 w-4" />
          Add Post
        </Link>
      </div>

      <div className="space-y-4">
        <PostTabs currentTab={currentTab} />
        <PostFilter tags={vocabulary} query={query} />
      </div>

      {needsAccount && (
        <EmptyState
          icon={currentTab === "liked" ? Heart : FileText}
          message={
            currentTab === "liked"
              ? "Sign in to see the posts you've liked"
              : "Sign in to see your posts"
          }
          action={<SignInButton />}
        />
      )}

      {result && result.data.length === 0 && isFiltered && (
        <EmptyState
          icon={SearchX}
          message="No posts match these filters"
          action={
            <Link
              href={listHref({ tab: currentTab, tags: [] })}
              className={buttonClass({ variant: "outline", size: "sm" })}
            >
              Clear filters
            </Link>
          }
        />
      )}

      {result && result.data.length === 0 && !isFiltered && (
        <EmptyState
          {...EMPTY[currentTab]}
          action={currentTab === "liked" ? undefined : createLink}
        />
      )}

      {result && result.data.length > 0 && (
        <div className="flex flex-col gap-5">
          {result.data.map((post) => (
            <PostCard key={post.id} post={post} isAuthenticated={!!userId} />
          ))}
        </div>
      )}

      {result && (
        <Pagination
          page={result.page}
          totalPages={result.totalPages}
          basePath="/posts"
          params={listParams(query)}
        />
      )}
    </div>
  );
}
