"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { api } from "@/lib/api/client";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";

export function DeletePostButton({ postId }: { postId: string }) {
  const router = useRouter();
  const [isAsking, setIsAsking] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function remove() {
    setIsDeleting(true);
    setError(null);

    try {
      const response = await api.api.posts[":id"].$delete({
        param: { id: postId },
      });

      if (!response.ok) {
        const body = (await response.json()) as { error?: string };
        setError(body.error ?? "Could not delete the post");
        setIsDeleting(false);
        return;
      }

      router.push("/posts");
      router.refresh();
    } catch {
      setError("Could not reach the server. Please try again.");
      setIsDeleting(false);
    }
  }

  return (
    <>
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => setIsAsking(true)}
        className="text-muted hover:text-foreground"
      >
        <Trash2 className="h-4 w-4" />
        Delete
      </Button>

      {isAsking && (
        <ConfirmDialog
          title="Delete this post?"
          description="This cannot be undone. The place itself stays on the map if other posts point to it."
          error={error}
          confirmLabel="Delete"
          pendingLabel="Deleting..."
          cancelLabel="Keep it"
          isPending={isDeleting}
          onConfirm={() => void remove()}
          onClose={() => setIsAsking(false)}
        />
      )}
    </>
  );
}
