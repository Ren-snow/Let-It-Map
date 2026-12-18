import Link from "next/link";
import { Avatar } from "@/components/ui/Avatar";
import { radius } from "@/components/ui/tokens";
import { TagList } from "@/components/ui/TagList";
import { relativeTime } from "@/lib/format";
import { PlacePill } from "./PlacePill";
import type { PostWithDetails } from "@/server/post/types";

const CARD_TAG_LIMIT = 3;

export function PostCard({ post }: { post: PostWithDetails }) {
  return (
    <Link
      href={`/posts/${post.id}`}
      className={`block border border-border bg-surface p-5 transition-all hover:-translate-y-0.5 hover:border-accent/20 hover:shadow-lg ${radius.panel}`}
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

      <h3 className="mb-2 font-serif text-lg tracking-tight text-foreground">
        {post.title}
      </h3>

      <p className="mb-4 line-clamp-3 text-sm leading-relaxed text-muted">
        {post.description}
      </p>

      <PlacePill name={post.location.name} address={post.location.address} />

      {/* Three at most: a card that wraps onto another row stops being scannable. */}
      {post.tags.length > 0 && (
        <div className="mt-3">
          <TagList tags={post.tags} max={CARD_TAG_LIMIT} />
        </div>
      )}
    </Link>
  );
}
