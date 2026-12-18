import { z } from "zod";

/** A row id in the path. Postgres rejects a malformed uuid outright, so it is
 *  turned away here as a 400 rather than reaching the database as a 500. */
export const idParam = z.object({ id: z.uuid() });
