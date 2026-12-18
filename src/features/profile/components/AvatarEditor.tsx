"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Camera, Trash2 } from "lucide-react";
import { api } from "@/lib/api/client";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { ErrorMessage } from "@/components/ui/ErrorMessage";

/** Twice the largest size it is drawn at, so it stays sharp on a dense screen. */
const AVATAR_PX = 512;
const QUALITY = 0.85;

function toBlob(canvas: HTMLCanvasElement, type: string) {
  return new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, type, QUALITY),
  );
}

/**
 * Crops the middle square and shrinks it before anything is sent. A phone
 * photo is several megabytes and thousands of pixels across; an avatar is
 * shown at 56px, so what goes over the wire is a few tens of kilobytes.
 */
async function shrinkToSquare(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const side = Math.min(bitmap.width, bitmap.height);
  const canvas = document.createElement("canvas");
  canvas.width = AVATAR_PX;
  canvas.height = AVATAR_PX;

  canvas
    .getContext("2d")!
    .drawImage(
      bitmap,
      (bitmap.width - side) / 2,
      (bitmap.height - side) / 2,
      side,
      side,
      0,
      0,
      AVATAR_PX,
      AVATAR_PX,
    );
  bitmap.close();

  // A browser that cannot encode WebP quietly hands back a PNG instead, which
  // would be far larger; JPEG is the smaller fallback.
  const webp = await toBlob(canvas, "image/webp");
  if (webp?.type === "image/webp") return webp;

  const jpeg = await toBlob(canvas, "image/jpeg");
  if (!jpeg) throw new Error("Could not encode the picture");
  return jpeg;
}

/**
 * The picture saves the moment it is chosen rather than waiting for the form's
 * Save button: a file cannot sit in a draft the way text does, and one that
 * did would be lost by Cancel without anyone noticing it was never stored.
 */
export function AvatarEditor({
  name,
  image,
}: {
  name: string | null;
  image: string | null;
}) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function send(request: () => Promise<Response>) {
    setIsBusy(true);
    setError(null);

    try {
      const response = await request();
      if (!response.ok) {
        const body = (await response.json()) as { error?: string };
        throw new Error(body.error ?? "Could not update your picture");
      }
      router.refresh();
    } catch (caught) {
      setPreview(null);
      setError(
        caught instanceof Error && caught.message !== "Failed to fetch"
          ? caught.message
          : "Could not reach the server. Please try again.",
      );
    } finally {
      setIsBusy(false);
    }
  }

  async function handleFile(file: File | undefined) {
    if (!file) return;

    let blob: Blob;
    try {
      blob = await shrinkToSquare(file);
    } catch {
      setError("That picture could not be read. Try a JPEG or PNG.");
      return;
    }

    setPreview(URL.createObjectURL(blob));
    const extension = blob.type === "image/webp" ? "webp" : "jpg";
    const upload = new File([blob], `avatar.${extension}`, { type: blob.type });

    await send(() => api.api.user.avatar.$put({ form: { file: upload } }));
  }

  const shown = preview ?? image;

  return (
    <div>
      <div className="flex items-center gap-4">
        <div className={isBusy ? "opacity-60" : ""}>
          <Avatar name={name} image={shown} size="lg" />
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isBusy}
            onClick={() => inputRef.current?.click()}
          >
            <Camera className="h-4 w-4" />
            {isBusy ? "Saving..." : "Change photo"}
          </Button>
          {shown && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={isBusy}
              onClick={() => {
                setPreview(null);
                void send(() => api.api.user.avatar.$delete());
              }}
            >
              <Trash2 className="h-4 w-4" />
              Remove
            </Button>
          )}
        </div>

        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            void handleFile(e.target.files?.[0]);
            // Choosing the same file twice should still fire a change.
            e.target.value = "";
          }}
        />
      </div>

      {error && <ErrorMessage className="mt-4">{error}</ErrorMessage>}
    </div>
  );
}
