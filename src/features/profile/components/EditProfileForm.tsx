"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api/client";
import { Button, buttonClass } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ErrorMessage } from "@/components/ui/ErrorMessage";
import { TextField } from "@/components/ui/TextField";

const NAME_LIMIT = 50;

/**
 * The display name and nothing else. Saving asks for no confirmation the way
 * editing a post does: a name is one field, and changing it back costs the
 * same as changing it.
 */
export function EditProfileForm({ initialName }: { initialName: string }) {
  const router = useRouter();
  const [name, setName] = useState(initialName);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const trimmed = name.trim();

  async function save() {
    setIsSubmitting(true);
    setError(null);

    try {
      const response = await api.api.user.$put({ json: { name: trimmed } });

      if (!response.ok) {
        const body = (await response.json()) as { error?: string };
        setError(body.error ?? "Could not save your profile");
        setIsSubmitting(false);
        return;
      }

      router.push("/me");
      router.refresh();
    } catch {
      setError("Could not reach the server. Please try again.");
      setIsSubmitting(false);
    }
  }

  return (
    <Card padding="lg">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void save();
        }}
      >
        {error && <ErrorMessage className="mb-6">{error}</ErrorMessage>}

        <TextField
          id="name"
          label="Display name"
          required
          maxLength={NAME_LIMIT}
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. Ren"
        />

        <div className="mt-8 flex items-center justify-end gap-3">
          <Link href="/me" className={buttonClass({ variant: "ghost" })}>
            Cancel
          </Link>
          <Button type="submit" disabled={isSubmitting || trimmed === ""}>
            {isSubmitting ? "Saving..." : "Save changes"}
          </Button>
        </div>
      </form>
    </Card>
  );
}
