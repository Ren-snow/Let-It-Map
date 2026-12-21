"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { MapPinCheck } from "lucide-react";
import { AuthGatedLink } from "@/features/auth";
import { api } from "@/lib/api/client";
import { buttonClass } from "@/components/ui/Button";
import { radius } from "@/components/ui/tokens";
import type { VisitState } from "../types";

/**
 * "Mark visited". Self-reported: a phone's location can be faked as easily as a
 * tap, so asking for it would add a permission prompt and prove nothing.
 *
 * The tap shows at once and is undone if the request fails. A place you have
 * posted about is visited for good, so the button stops being one there. `appearance="icon"` sits beside a place's name: a round toggle while off,
 * widening to show "Visited" once on, so a phone — with no hover to explain
 * an icon — says what happened at the tap and still says it later.
 */
export function VisitButton({
  locationId,
  initialState,
  isAuthenticated,
  signInReturnTo,
  onChange,
  appearance = "button",
  className = "",
}: {
  locationId: string;
  initialState: VisitState;
  isAuthenticated: boolean;
  /** Where to come back to after signing in. */
  signInReturnTo: string;
  onChange?: (state: VisitState) => void;
  appearance?: "button" | "icon";
  className?: string;
}) {
  const router = useRouter();
  const [state, setState] = useState(initialState);
  const [isPending, setIsPending] = useState(false);

  const visited = state !== "none";
  const label = visited ? "Visited" : "Mark visited";
  const look =
    appearance === "icon"
      ? `inline-flex h-9 shrink-0 items-center border px-2.5 text-xs font-medium transition-colors disabled:opacity-60 ${radius.round} ${
          visited
            ? "border-secondary/40 bg-secondary-light text-secondary"
            : "cursor-pointer border-border text-muted hover:bg-surface-alt hover:text-foreground"
        } ${className}`
      : buttonClass({
          variant: "outline",
          size: "sm",
          className: `${visited ? "border-secondary/40 text-secondary" : ""} ${className}`,
        });
  const body =
    appearance === "icon" ? (
      <>
        <MapPinCheck className="h-4 w-4 shrink-0" />
        {/* Always rendered, so it can slide open rather than pop in. */}
        <span
          aria-hidden
          className={`overflow-hidden whitespace-nowrap transition-[max-width,opacity,margin] duration-300 ease-out ${
            visited ? "ml-1.5 max-w-20 opacity-100" : "ml-0 max-w-0 opacity-0"
          }`}
        >
          Visited
        </span>
      </>
    ) : (
      <>
        <MapPinCheck className="h-4 w-4" />
        {label}
      </>
    );
  const iconLabel = appearance === "icon" ? label : undefined;

  if (!isAuthenticated) {
    return (
      <AuthGatedLink
        href={signInReturnTo}
        isAuthenticated={false}
        aria-label={iconLabel}
        className={look}
      >
        {body}
      </AuthGatedLink>
    );
  }

  if (state === "posted") {
    return (
      <span
        className={look}
        title="You've posted here"
        aria-label={appearance === "icon" ? "Visited — you've posted here" : undefined}
        role={appearance === "icon" ? "img" : undefined}
      >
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
      aria-label={appearance === "icon" ? "Visited" : undefined}
      title={iconLabel}
      className={look}
    >
      {body}
    </button>
  );
}
