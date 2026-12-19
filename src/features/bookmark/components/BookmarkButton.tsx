"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Bookmark } from "lucide-react";
import { AuthGatedLink } from "@/features/auth";
import { api } from "@/lib/api/client";
import { buttonClass } from "@/components/ui/Button";

/**
 * "Want to go". Saves the place rather than a post, so it reads the same on
 * a post and on the map.
 *
 * The tap shows at once and is undone if the request fails. `onChange` lets
 * the map keep its "Saved" filter in step without a reload.
 */
export function BookmarkButton({
  locationId,
  initialSaved,
  isAuthenticated,
  signInReturnTo,
  onChange,
  className = "",
}: {
  locationId: string;
  initialSaved: boolean;
  isAuthenticated: boolean;
  /** Where to come back to after signing in. */
  signInReturnTo: string;
  onChange?: (saved: boolean) => void;
  className?: string;
}) {
  const router = useRouter();
  const [saved, setSaved] = useState(initialSaved);
  const [isPending, setIsPending] = useState(false);

  const look = buttonClass({
    variant: "outline",
    size: "sm",
    className: `${saved ? "border-accent/40 text-accent" : ""} ${className}`,
  });
  const body = (
    <>
      <Bookmark className={`h-4 w-4 ${saved ? "fill-current" : ""}`} />
      {saved ? "Saved" : "Want to go"}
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
      className={look}
    >
      {body}
    </button>
  );
}
