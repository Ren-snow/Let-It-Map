import { eq } from "drizzle-orm";
import { users } from "@/server/db/schema";
import type { DbClient } from "@/server/transaction";
import type { UserProfile } from "./types";

const profileColumns = {
  id: users.id,
  name: users.name,
  image: users.image,
};

/** No match means the row is gone; the caller decides what that means. */
export async function updateById(
  dbc: DbClient,
  params: { id: string; values: { name?: string; image?: string | null } },
): Promise<UserProfile | null> {
  const [row] = await dbc
    .update(users)
    .set(params.values)
    .where(eq(users.id, params.id))
    .returning(profileColumns);

  return row ?? null;
}

export async function findImage(
  dbc: DbClient,
  id: string,
): Promise<string | null> {
  const [row] = await dbc
    .select({ image: users.image })
    .from(users)
    .where(eq(users.id, id))
    .limit(1);

  return row?.image ?? null;
}
