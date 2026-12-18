import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, MapPin, Navigation, Pencil } from "lucide-react";
import { auth } from "@/lib/auth";
import * as postService from "@/server/post/service";
import { MapProvider } from "@/components/map/MapProvider";
import { LocationMiniMap } from "@/components/map/LocationMiniMap";
import { Avatar } from "@/components/ui/Avatar";
import { buttonClass } from "@/components/ui/Button";
import { TagList } from "@/components/ui/TagList";
import { page, radius } from "@/components/ui/tokens";
import { longDate } from "@/lib/format";
import { directionsUrl } from "@/lib/maps";
import { listHref } from "../listQuery";
import { DeletePostButton } from "../components/DeletePostButton";

export type PostDetailScreenProps = {
  params: Promise<{ id: string }>;
};

export async function PostDetailScreen({ params }: PostDetailScreenProps) {
  const { id } = await params;
  const [post, session] = await Promise.all([postService.get(id), auth()]);

  if (!post) notFound();

  const isAuthor = session?.user?.id === post.user.id;

  return (
    <article className={`${page.container} ${page.narrow}`}>
      {/* The actions share the back link's row rather than the title's, which
          leaves the title the full width however long it runs. */}
      <div className="flex items-center justify-between gap-4">
        <Link
          href="/posts"
          className="inline-flex items-center gap-1.5 text-sm text-muted transition-colors hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to posts
        </Link>

        {isAuthor && (
          <div className="flex shrink-0 gap-2">
            <Link
              href={`/posts/${post.id}/edit`}
              className={buttonClass({
                variant: "outline",
                size: "sm",
                className: "text-muted hover:text-foreground",
              })}
            >
              <Pencil className="h-4 w-4" />
              Edit
            </Link>
            <DeletePostButton postId={post.id} />
          </div>
        )}
      </div>

      <h1 className="mt-6 font-serif text-3xl leading-tight tracking-tight break-words">
        {post.title}
      </h1>

      <div className="mt-4 flex items-center gap-3">
        <Avatar name={post.user.name} image={post.user.image} size="md" />
        <div>
          <p className="text-sm font-medium">{post.user.name ?? "Anonymous"}</p>
          <p className="text-xs text-faint">{longDate(post.createdAt)}</p>
        </div>
      </div>

      <p className="mt-6 whitespace-pre-wrap leading-relaxed">
        {post.description}
      </p>

      {post.tags.length > 0 && (
        <div className="mt-6">
          <TagList
            tags={post.tags}
            href={(tag) => listHref({ tab: "all", tags: [tag.slug] })}
          />
        </div>
      )}

      <section
        className={`mt-8 overflow-hidden border border-border ${radius.panel}`}
      >
        <div className="h-56">
          <MapProvider>
            <LocationMiniMap
              lat={post.location.latitude}
              lng={post.location.longitude}
            />
          </MapProvider>
        </div>

        <div className="flex items-start gap-3 border-t border-border bg-surface p-4">
          <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
          <div className="min-w-0 flex-1">
            <p className="font-medium">{post.location.name}</p>
            {post.location.address !== post.location.name && (
              <p className="mt-0.5 text-sm text-muted">
                {post.location.address}
              </p>
            )}
          </div>
          <a
            href={directionsUrl(post.location.latitude, post.location.longitude)}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Directions"
            className={`flex h-9 w-9 shrink-0 items-center justify-center border border-border transition-colors hover:bg-surface-alt ${radius.control}`}
          >
            <Navigation className="h-4 w-4" />
          </a>
        </div>
      </section>
    </article>
  );
}
