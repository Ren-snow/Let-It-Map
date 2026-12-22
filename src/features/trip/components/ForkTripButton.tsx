"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Copy } from "lucide-react";
import { AuthGatedLink } from "@/features/auth";
import { api } from "@/lib/api/client";
import { Button, buttonClass } from "@/components/ui/Button";

/**
 * Copies someone's shared trip into your own and opens it for editing: the
 * point of copying is to make it yours, so the editor is where it lands.
 */
export function ForkTripButton({
  tripId,
  isAuthenticated,
}: {
  tripId: string;
  isAuthenticated: boolean;
}) {
  const router = useRouter();
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isAuthenticated) {
    return (
      <AuthGatedLink
        href={`/trips/${tripId}`}
        isAuthenticated={false}
        className={buttonClass({ size: "sm" })}
      >
        <Copy className="h-4 w-4" />
        Copy to my trips
      </AuthGatedLink>
    );
  }

  async function fork() {
    setIsPending(true);
    setError(null);
    try {
      const response = await api.api.trips[":id"].fork.$post({
        param: { id: tripId },
      });
      if (!response.ok) {
        const body = (await response.json()) as { error?: string };
        throw new Error(body.error ?? "Could not copy the trip");
      }
      const { id } = await response.json();
      router.push(`/trips/${id}/edit`);
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not copy the trip");
      setIsPending(false);
    }
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <Button type="button" size="sm" onClick={() => void fork()} disabled={isPending}>
        <Copy className="h-4 w-4" />
        {isPending ? "Copying..." : "Copy to my trips"}
      </Button>
      {error && <p className="text-xs text-accent">{error}</p>}
    </div>
  );
}
