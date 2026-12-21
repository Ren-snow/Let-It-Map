"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { api } from "@/lib/api/client";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";

export function DeleteTripButton({ tripId }: { tripId: string }) {
  const router = useRouter();
  const [isAsking, setIsAsking] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function remove() {
    setIsDeleting(true);
    setError(null);

    try {
      const response = await api.api.trips[":id"].$delete({
        param: { id: tripId },
      });
      if (!response.ok) {
        const body = (await response.json()) as { error?: string };
        setError(body.error ?? "Could not delete the trip");
        setIsDeleting(false);
        return;
      }
      router.push("/me/trips");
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
        Delete trip
      </Button>

      {isAsking && (
        <ConfirmDialog
          title="Delete this trip?"
          description="This cannot be undone. The places stay on the map, and anything you saved or marked visited stays too."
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
