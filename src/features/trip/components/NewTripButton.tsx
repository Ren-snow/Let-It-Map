"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { api } from "@/lib/api/client";
import { Button } from "@/components/ui/Button";
import { ErrorMessage } from "@/components/ui/ErrorMessage";
import { Modal } from "@/components/ui/Modal";
import { TextField } from "@/components/ui/TextField";

/**
 * Asks for a name and nothing else, then opens the editor: a trip is easier
 * to plan with its places in front of you than in a form before them.
 */
export function NewTripButton({ className = "" }: { className?: string }) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function create(e: React.FormEvent) {
    e.preventDefault();
    setIsSubmitting(true);
    setError(null);

    try {
      const response = await api.api.trips.$post({ json: { title } });
      if (!response.ok) {
        const body = (await response.json()) as { error?: string };
        setError(body.error ?? "Could not create the trip");
        setIsSubmitting(false);
        return;
      }
      const { id } = await response.json();
      router.push(`/trips/${id}/edit`);
      router.refresh();
    } catch {
      setError("Could not reach the server. Please try again.");
      setIsSubmitting(false);
    }
  }

  return (
    <>
      <Button
        type="button"
        size="sm"
        onClick={() => setIsOpen(true)}
        className={className}
      >
        <Plus className="h-4 w-4" />
        New trip
      </Button>

      {isOpen && (
        <Modal onClose={() => !isSubmitting && setIsOpen(false)}>
          <form onSubmit={(e) => void create(e)} className="space-y-5 px-6 py-6">
            <h2 className="font-serif text-xl tracking-tight">New trip</h2>
            <TextField
              id="newTripTitle"
              label="Name"
              placeholder="A weekend in Liverpool"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={100}
              autoFocus
              required
            />
            {error && <ErrorMessage>{error}</ErrorMessage>}
            <div className="flex justify-end gap-3">
              <Button
                type="button"
                variant="ghost"
                onClick={() => setIsOpen(false)}
                disabled={isSubmitting}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting || !title.trim()}>
                {isSubmitting ? "Creating..." : "Create"}
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}
