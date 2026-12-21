"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { MapPinCheck } from "lucide-react";
import { AuthGatedLink } from "@/features/auth";
import { api } from "@/lib/api/client";
import { buttonClass } from "@/components/ui/Button";
import type { VisitState } from "../types";

/**
 * "Mark visited". Self-reported: a phone's location can be faked as easily as a
 * tap, so asking for it would add a permission prompt and prove nothing.
 *
 * The tap shows at once and is undone if the request fails. A place you have
 * posted about is visited for good, so the button stops being one there.
 */
export function VisitButton({
  locationId,
  initialState,
  isAuthenticated,
  signInReturnTo,
  onChange,
  className = "",
}: {
  locationId: string;
  initialState: VisitState;
  isAuthenticated: boolean;
  /** Where to come back to after signing in. */
  signInReturnTo: string;
  onChange?: (state: VisitState) => void;
  className?: string;
}) {
  const router = useRouter();
  const [state, setState] = useState(initialState);
  const [isPending, setIsPending] = useState(false);

  const visited = state !== "none";
  const look = buttonClass({
    variant: "outline",
    size: "sm",
    className: `${visited ? "border-secondary/40 text-secondary" : ""} ${className}`,
  });
  const body = (
    <>
      <MapPinCheck className="h-4 w-4" />
      {visited ? "Visited" : "Mark visited"}
    </>
  );

  if (!isAuthenticated) {
    return (
      <AuthGatedLink
        href={signInReturnTo}
        isAuthenticated={false}
        className={look}
      >
        {body}
      </AuthGatedLink>
    );
  }

  if (state === "posted") {
    return (
      <span className={look} title="You've posted here">
        {body}
      </span>
    );
  }

  function settle(next: VisitState) {
    setState(next);
    onChange?.(next);
  }

  async function toggle() {
    const previous = state;
    settle(visited ? "none" : "marked");
    setIsPending(true);

    try {
      const request = { param: { id: locationId } };
      const response = visited
        ? await api.api.visits[":id"].$delete(request)
        : await api.api.visits[":id"].$put(request);

      if (!response.ok) throw new Error();
      // Unmarking a place you have since posted about leaves it visited.
      const { visited: stillVisited } = await response.json();
      if (previous !== "none" && stillVisited) settle("posted");
      // Other screens kept in the client cache still show the old state.
      router.refresh();
    } catch {
      settle(previous);
    } finally {
      setIsPending(false);
    }
  }

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={isPending}
      aria-pressed={visited}
      className={look}
    >
      {body}
    </button>
  );
}
