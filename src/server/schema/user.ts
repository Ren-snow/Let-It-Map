import { z } from "zod";

const name = z
  .string()
  .min(1, "Please enter a display name")
  .max(50, "A display name must be 50 characters or fewer");

/**
 * What someone may change about their own account, as text. The picture is a
 * file and travels separately, through PUT /api/user/avatar.
 */
export const updateProfileInput = z.object({ name });


/** The largest picture accepted. The browser shrinks one to a few tens of KB
 *  first, so this only stops a client that skipped that step. */
export const MAX_AVATAR_BYTES = 2 * 1024 * 1024;

export const avatarInput = z.object({
  file: z
    .instanceof(File, { message: "Choose a picture to upload" })
    .refine((file) => file.size > 0, "That file is empty")
    .refine(
      (file) => file.size <= MAX_AVATAR_BYTES,
      "That picture is too large — keep it under 2 MB",
    ),
});

export type UpdateProfileInput = z.infer<typeof updateProfileInput>;
