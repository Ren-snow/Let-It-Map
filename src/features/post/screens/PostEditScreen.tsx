import { notFound, redirect } from "next/navigation";
import { LogIn } from "lucide-react";
import { auth } from "@/lib/auth";
import { SignInButton } from "@/features/auth";
import * as postService from "@/server/post/service";
import * as tagService from "@/server/tag/service";
import { EmptyState } from "@/components/ui/EmptyState";
import { page } from "@/components/ui/tokens";
import { EditPostForm } from "../components/EditPostForm";

export type PostEditScreenProps = {
  params: Promise<{ id: string }>;
};

export async function PostEditScreen({ params }: PostEditScreenProps) {
  const { id } = await params;
  const [post, session, tags] = await Promise.all([
    postService.get(id),
    auth(),
    tagService.list(),
  ]);

  if (!post) notFound();

  // The post is public, so sending a stranger here is a mistake, not a secret.
  if (session?.user && session.user.id !== post.user.id) {
    redirect(`/posts/${id}`);
  }

  return (
    <div className={`${page.container} ${page.narrow}`}>
      <h1 className="mb-8 font-serif text-3xl tracking-tight">Edit Post</h1>

      {session?.user ? (
        <EditPostForm
          postId={post.id}
          initialValues={{
            title: post.title,
            description: post.description,
            tagIds: post.tags.map((tag) => tag.id),
          }}
          place={{ name: post.location.name, address: post.location.address }}
          tags={tags}
        />
      ) : (
        <EmptyState
          icon={LogIn}
          message="Sign in to edit your post"
          action={<SignInButton />}
        />
      )}
    </div>
  );
}
