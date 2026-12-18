import Link from "next/link";
import { Avatar } from "@/components/ui/Avatar";
import { radius } from "@/components/ui/tokens";
import { TagList } from "@/components/ui/TagList";
import { relativeTime } from "@/lib/format";
import { LikeButton } from "./LikeButton";
import { PlacePill } from "./PlacePill";
import type { PostWithDetails } from "@/server/post/types";

const CARD_TAG_LIMIT = 3;

/**
 * The whole card opens the post, yet the heart on it is a button of its own.
 * A button cannot sit inside a link, so the link is the title, stretched over
 * the card by its ::after, and the heart is lifted above that. The focus ring
 * goes on the card, since the link's own outline would only circle the title.
 */
export function PostCard({
  post,
  isAuthenticated,
}: {
  post: PostWithDetails;
  isAuthenticated: boolean;
}) {
  return (
    <article
      className={`relative border border-border bg-surface p-5 transition-all hover:-translate-y-0.5 hover:border-accent/20 hover:shadow-lg has-[a:focus-visible]:ring-2 has-[a:focus-visible]:ring-accent ${radius.panel}`}
    >
      <div className="mb-3 flex items-center gap-3">
        <Avatar name={post.user.name} image={post.user.image} />
        <div className="flex flex-col">
          <span className="text-sm font-medium text-foreground">
            {post.user.name ?? "Anonymous"}
          </span>
          <span className="text-xs text-faint">
            {relativeTime(post.createdAt)}
          </span>
        </div>
      </div>

      <h3 className="mb-2 font-serif text-lg tracking-tight break-words text-foreground">
        <Link
          href={`/posts/${post.id}`}
          className="after:absolute after:inset-0 after:content-[''] focus-visible:outline-none"
        >
          {post.title}
        </Link>
      </h3>

      <p className="mb-4 line-clamp-3 text-sm leading-relaxed text-muted">
        {post.description}
      </p>

      <PlacePill name={post.location.name} address={post.location.address} />

      <div className="mt-3 flex items-end justify-between gap-3">
        {/* Three at most: a card that wraps onto another row stops being scannable. */}
        <div className="min-w-0">
          <TagList tags={post.tags} max={CARD_TAG_LIMIT} />
        </div>
        <div className="-mr-2.5 -mb-1.5 shrink-0">
          <LikeButton
            postId={post.id}
            initialLiked={post.isLiked}
            initialCount={post.likeCount}
            isAuthenticated={isAuthenticated}
          />
        </div>
      </div>
    </article>
  );
}
