"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Bookmark } from "lucide-react";
import { AuthGatedLink } from "@/features/auth";
import { api } from "@/lib/api/client";
import { buttonClass } from "@/components/ui/Button";
import { radius } from "@/components/ui/tokens";

/**
 * "Want to go". Saves the place rather than a post, so it reads the same on
 * a post and on the map.
 *
 * The tap shows at once and is undone if the request fails. `onChange` lets
 * the map keep its "Saved" filter in step without a reload. `appearance="icon"` sits beside a place's name: a round toggle while off,
 * widening to show "Saved" once on, so a phone — with no hover to explain an
 * icon — says what happened at the tap and still says it later.
 */
export function BookmarkButton({
  locationId,
  initialSaved,
  isAuthenticated,
  signInReturnTo,
  onChange,
  appearance = "button",
  className = "",
}: {
  locationId: string;
  initialSaved: boolean;
  isAuthenticated: boolean;
  /** Where to come back to after signing in. */
  signInReturnTo: string;
  onChange?: (saved: boolean) => void;
  appearance?: "button" | "icon";
  className?: string;
}) {
  const router = useRouter();
  const [saved, setSaved] = useState(initialSaved);
  const [isPending, setIsPending] = useState(false);

  const label = saved ? "Saved" : "Want to go";
  const look =
    appearance === "icon"
      ? `inline-flex h-9 shrink-0 cursor-pointer items-center border px-2.5 text-xs font-medium transition-colors disabled:opacity-60 ${radius.round} ${
          saved
            ? "border-accent/40 bg-accent-light text-accent"
            : "border-border text-muted hover:bg-surface-alt hover:text-foreground"
        } ${className}`
      : buttonClass({
          variant: "outline",
          size: "sm",
          className: `${saved ? "border-accent/40 text-accent" : ""} ${className}`,
        });
  const body =
    appearance === "icon" ? (
      <>
        <Bookmark className={`h-4 w-4 shrink-0 ${saved ? "fill-current" : ""}`} />
        {/* Always rendered, so it can slide open rather than pop in. */}
        <span
          aria-hidden
          className={`overflow-hidden whitespace-nowrap transition-[max-width,opacity,margin] duration-300 ease-out ${
            saved ? "ml-1.5 max-w-20 opacity-100" : "ml-0 max-w-0 opacity-0"
          }`}
        >
          Saved
        </span>
      </>
    ) : (
      <>
        <Bookmark className={`h-4 w-4 ${saved ? "fill-current" : ""}`} />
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

  async function toggle() {
    const next = !saved;
    setSaved(next);
    onChange?.(next);
    setIsPending(true);

    try {
      const request = { param: { id: locationId } };
      const response = next
        ? await api.api.bookmarks[":id"].$put(request)
        : await api.api.bookmarks[":id"].$delete(request);

      if (!response.ok) throw new Error();
      // Other screens kept in the client cache still show the old state.
      router.refresh();
    } catch {
      setSaved(!next);
      onChange?.(!next);
    } finally {
      setIsPending(false);
    }
  }

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={isPending}
      aria-pressed={saved}
      aria-label={appearance === "icon" ? "Want to go" : undefined}
      title={iconLabel}
      className={look}
    >
      {body}
    </button>
  );
}
