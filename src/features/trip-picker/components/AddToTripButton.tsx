"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, ChevronRight, Plus, Route, X } from "lucide-react";
import { AuthGatedLink } from "@/features/auth";
import { api } from "@/lib/api/client";
import { Button, buttonClass } from "@/components/ui/Button";
import { ErrorMessage } from "@/components/ui/ErrorMessage";
import { Modal } from "@/components/ui/Modal";
import { fieldClass } from "@/components/ui/TextField";
import { radius } from "@/components/ui/tokens";
import { placeCount } from "@/lib/format";
import type { LocationInput } from "@/server/schema/location";
import type { TripChoice } from "../types";

type Added = { tripId: string; title: string; day: number };

/**
 * Puts a place at the end of one of your trips, or of a new one. The place
 * travels whole, so one nobody has posted about can be planned all the same.
 */
export function AddToTripButton({
  place,
  trips,
  isAuthenticated,
  signInReturnTo,
  className = "",
}: {
  place: LocationInput;
  trips: TripChoice[];
  isAuthenticated: boolean;
  /** Where to come back to after signing in. */
  signInReturnTo: string;
  className?: string;
}) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [newTitle, setNewTitle] = useState("");
  const [added, setAdded] = useState<Added | null>(null);
  const [error, setError] = useState<string | null>(null);

  const look = buttonClass({ variant: "outline", size: "sm", className });
  const body = (
    <>
      <Route className="h-4 w-4" />
      Add to trip
    </>
  );

  if (!isAuthenticated) {
    return (
      <AuthGatedLink href={signInReturnTo} isAuthenticated={false} className={look}>
        {body}
      </AuthGatedLink>
    );
  }

  function open() {
    setAdded(null);
    setError(null);
    setNewTitle("");
    setIsOpen(true);
  }

  async function addTo(tripId: string, title: string) {
    const response = await api.api.trips[":id"].stops.$post({
      param: { id: tripId },
      json: { location: place },
    });
    if (!response.ok) {
      const body = (await response.json()) as { error?: string };
      throw new Error(body.error ?? "Could not add the place");
    }
    const { day } = await response.json();
    setAdded({ tripId, title, day });
    // The trip's page and the counts here are cached on the client.
    router.refresh();
  }

  async function pick(trip: TripChoice) {
    setPendingId(trip.id);
    setError(null);
    try {
      await addTo(trip.id, trip.title);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not add the place");
    } finally {
      setPendingId(null);
    }
  }

  async function createAndAdd(e: React.FormEvent) {
    e.preventDefault();
    setPendingId("new");
    setError(null);
    try {
      const response = await api.api.trips.$post({ json: { title: newTitle } });
      if (!response.ok) {
        const body = (await response.json()) as { error?: string };
        throw new Error(body.error ?? "Could not create the trip");
      }
      const { id } = await response.json();
      await addTo(id, newTitle.trim());
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not create the trip");
    } finally {
      setPendingId(null);
    }
  }

  const isBusy = pendingId !== null;

  return (
    <>
      <button type="button" onClick={open} className={look}>
        {body}
      </button>

      {isOpen && (
        <Modal onClose={() => !isBusy && setIsOpen(false)}>
          <div className="px-6 py-6">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-serif text-xl tracking-tight">
                {added ? "Added" : "Add to a trip"}
              </h2>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                disabled={isBusy}
                aria-label="Close"
                className={`cursor-pointer p-1.5 text-muted transition-colors hover:bg-surface-alt hover:text-foreground ${radius.round}`}
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="mt-1 truncate text-sm text-muted">{place.name}</p>

            {added ? (
              <>
                <p className="mt-6 flex items-center gap-2 text-sm">
                  <Check className="h-4 w-4 text-secondary" />
                  On day {added.day} of {added.title}
                </p>
                <div className="mt-6 flex justify-end gap-3">
                  <Button type="button" variant="ghost" onClick={() => setIsOpen(false)}>
                    Done
                  </Button>
                  <Link
                    href={`/trips/${added.tripId}/edit`}
                    className={buttonClass({})}
                  >
                    Open trip
                  </Link>
                </div>
              </>
            ) : (
              <>
                {trips.length > 0 && (
                  <ul className="mt-5 max-h-64 space-y-2 overflow-y-auto">
                    {trips.map((trip) => (
                      <li key={trip.id}>
                        <button
                          type="button"
                          onClick={() => void pick(trip)}
                          disabled={isBusy}
                          className={`flex w-full cursor-pointer items-center gap-3 border border-border bg-background p-3 text-left transition-colors hover:bg-surface-alt disabled:cursor-wait disabled:opacity-60 ${radius.control}`}
                        >
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-medium">{trip.title}</p>
                            <p className="text-xs text-muted">
                              {pendingId === trip.id
                                ? "Adding…"
                                : trip.stopCount === 0
                                  ? "No places yet"
                                  : placeCount(trip.stopCount)}
                            </p>
                          </div>
                          <ChevronRight className="h-4 w-4 shrink-0 text-faint" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}

                <form
                  onSubmit={(e) => void createAndAdd(e)}
                  className={`flex gap-2 ${trips.length > 0 ? "mt-4 border-t border-border pt-4" : "mt-5"}`}
                >
                  <input
                    aria-label="New trip name"
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder="New trip name"
                    maxLength={100}
                    className={`${fieldClass} py-2`}
                  />
                  <Button
                    type="submit"
                    size="sm"
                    disabled={isBusy || !newTitle.trim()}
                    className="shrink-0"
                  >
                    <Plus className="h-4 w-4" />
                    {pendingId === "new" ? "Adding…" : "Create"}
                  </Button>
                </form>

                {error && <ErrorMessage className="mt-4">{error}</ErrorMessage>}
              </>
            )}
          </div>
        </Modal>
      )}
    </>
  );
}
