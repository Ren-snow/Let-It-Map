import { z } from "zod";

const name = z
  .string()
  .min(1, "Please enter a display name")
  .max(50, "A display name must be 50 characters or fewer");

/**
 * What someone may change about their own account. The picture is absent on
 * purpose: it still comes from whichever provider signed them in, and
 * replacing it needs somewhere to put a file.
 */
export const updateProfileInput = z.object({ name });

export type UpdateProfileInput = z.infer<typeof updateProfileInput>;
