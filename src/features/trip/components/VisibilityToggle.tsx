"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Globe, Lock } from "lucide-react";
import { api } from "@/lib/api/client";
import { radius } from "@/components/ui/tokens";

/**
 * Shares a trip or takes it back. A switch rather than a dialog: either way
 * is one tap to undo, and the line beside it says what sharing means.
 */
export function VisibilityToggle({
  tripId,
  initialVisibility,
}: {
  tripId: string;
  initialVisibility: "private" | "public";
}) {
  const router = useRouter();
  const [visibility, setVisibility] = useState(initialVisibility);
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isPublic = visibility === "public";

  async function toggle() {
    const next = isPublic ? "private" : "public";
    setVisibility(next);
    setIsPending(true);
    setError(null);

    try {
      const response = await api.api.trips[":id"].visibility.$put({
        param: { id: tripId },
        json: { visibility: next },
      });
      if (!response.ok) throw new Error();
      router.refresh();
    } catch {
      setVisibility(isPublic ? "public" : "private");
      setError("Could not change who can see this trip");
    } finally {
      setIsPending(false);
    }
  }

  return (
    <div className={`border border-border bg-surface p-4 ${radius.panel}`}>
      <div className="flex items-center gap-3">
        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center ${radius.control} ${
            isPublic ? "bg-secondary-light text-secondary" : "bg-surface-alt text-muted"
          }`}
        >
          {isPublic ? <Globe className="h-5 w-5" /> : <Lock className="h-5 w-5" />}
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium">{isPublic ? "Shared" : "Private"}</p>
          <p className="text-xs text-muted">
            {/* "Currently" makes this read as where things stand, not as
                what the switch would do. */}
            {isPublic ? "Currently visible to everyone" : "Currently visible only to you"}
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={isPublic}
          aria-label="Share this trip"
          onClick={() => void toggle()}
          disabled={isPending}
          className={`relative h-7 w-12 shrink-0 cursor-pointer transition-colors disabled:cursor-wait ${radius.round} ${
            isPublic ? "bg-secondary" : "bg-border"
          }`}
        >
          <span
            className={`absolute left-0 top-1 h-5 w-5 bg-white shadow transition-transform ${radius.round} ${
              isPublic ? "translate-x-6" : "translate-x-1"
            }`}
          />
        </button>
      </div>
      {error && <p className="mt-2 text-xs text-accent">{error}</p>}
    </div>
  );
}
