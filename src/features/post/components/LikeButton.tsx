"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Heart } from "lucide-react";
import { AuthGatedLink } from "@/features/auth";
import { api } from "@/lib/api/client";
import { radius } from "@/components/ui/tokens";

const BASE = `relative z-10 inline-flex cursor-pointer items-center gap-1.5 px-2.5 py-1.5 text-sm font-medium transition-colors active:scale-[0.98] ${radius.control}`;

/**
 * Heart and count. The tap shows at once and the request follows; if the
 * request fails the heart goes back, since a like that silently did not stick
 * is worse than one that visibly did not.
 *
 * Signed out, the same heart asks for an account and returns to the post.
 */
export function LikeButton({
  postId,
  initialLiked,
  initialCount,
  isAuthenticated,
}: {
  postId: string;
  initialLiked: boolean;
  initialCount: number;
  isAuthenticated: boolean;
}) {
  const router = useRouter();
  const [liked, setLiked] = useState(initialLiked);
  const [count, setCount] = useState(initialCount);
  const [isPending, setIsPending] = useState(false);

  const label = liked ? "Unlike" : "Like";
  const body = (
    <>
      <Heart className={`h-4 w-4 ${liked ? "fill-current" : ""}`} />
      <span className="tabular-nums">{count}</span>
    </>
  );

  if (!isAuthenticated) {
    return (
      <AuthGatedLink
        href={`/posts/${postId}`}
        isAuthenticated={false}
        aria-label="Sign in to like this post"
        className={`${BASE} text-muted hover:bg-surface-alt hover:text-foreground`}
      >
        {body}
      </AuthGatedLink>
    );
  }

  async function toggle() {
    const next = !liked;
    const before = { liked, count };
    setLiked(next);
    setCount(count + (next ? 1 : -1));
    setIsPending(true);

    try {
      const request = { param: { id: postId } };
      const response = next
        ? await api.api.likes[":id"].$put(request)
        : await api.api.likes[":id"].$delete(request);

      if (!response.ok) throw new Error();

      // The server's count also includes everyone else's likes since load.
      const state = await response.json();
      setLiked(state.liked);
      setCount(state.likeCount);
      // Other screens kept in the client cache still show the old heart.
      router.refresh();
    } catch {
      setLiked(before.liked);
      setCount(before.count);
    } finally {
      setIsPending(false);
    }
  }

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={isPending}
      aria-pressed={liked}
      aria-label={label}
      className={`${BASE} ${
        liked
          ? "text-accent hover:bg-accent/10"
          : "text-muted hover:bg-surface-alt hover:text-foreground"
      }`}
    >
      {body}
    </button>
  );
}
