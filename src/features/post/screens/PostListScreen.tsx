import Link from "next/link";
import { PlusIcon, FileText } from "lucide-react";
import { auth } from "@/lib/auth";
import * as postService from "@/server/post/service";
import { buttonClass } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { page } from "@/components/ui/tokens";
import { Pagination } from "@/components/ui/Pagination";
import { PostCard } from "../components/PostCard";
import { PostTabs, type TabKey } from "../components/PostTabs";

const PAGE_SIZE = 20;

export type PostListScreenProps = {
  searchParams: Promise<{ tab?: string; page?: string }>;
};

export async function PostListScreen({ searchParams }: PostListScreenProps) {
  const { tab, page: pageParam } = await searchParams;
  const currentTab: TabKey = tab === "mine" ? "mine" : "all";
  const currentPage = Math.max(1, Number(pageParam) || 1);
  const session = await auth();

  const userId = session?.user?.id;
  const showMine = currentTab === "mine" && !!userId;

  const result = await postService.list({
    page: currentPage,
    pageSize: PAGE_SIZE,
    userId: showMine ? userId : undefined,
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
        <div>
          <h1 className="font-serif text-3xl tracking-tight">Posts</h1>
          <p className="mt-1 text-sm text-muted">
            Discover places shared by the community
          </p>
        </div>
        <Link
          href="/posts/create"
          className={buttonClass({ size: "sm", className: "shrink-0" })}
        >
          <PlusIcon className="h-4 w-4" />
          Add Post
        </Link>
      </div>

      <PostTabs currentTab={currentTab} />

      {currentTab === "mine" && !userId && (
        <EmptyState icon={FileText} message="Sign in to see your posts" />
      )}

      {(showMine || currentTab === "all") && result.data.length === 0 && (
        <EmptyState
          icon={FileText}
          message={
            showMine
              ? "You haven't shared any places yet"
              : "No posts yet. Be the first to share a place!"
          }
          action={createLink}
        />
      )}

      {result.data.length > 0 && (
        <div className="flex flex-col gap-5">
          {result.data.map((post) => (
            <PostCard key={post.id} post={post} />
          ))}
        </div>
      )}

      <Pagination
        page={result.page}
        totalPages={result.totalPages}
        basePath="/posts"
        params={{ tab: currentTab }}
      />
    </div>
  );
}
