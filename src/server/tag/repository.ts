import { asc, eq } from "drizzle-orm";
import { tags } from "@/server/db/schema";
import type { DbClient } from "@/server/transaction";
import type { Tag } from "./types";

const tagColumns = {
  id: tags.id,
  slug: tags.slug,
  name: tags.name,
  category: tags.category,
};

/** Seeded order, so related tags stay adjacent wherever chips are rendered. */
export async function findAll(dbc: DbClient): Promise<Tag[]> {
  return dbc.select(tagColumns).from(tags).orderBy(asc(tags.sortOrder));
}

export async function findBySlug(
  dbc: DbClient,
  slug: string,
): Promise<Tag | null> {
  const [row] = await dbc
    .select(tagColumns)
    .from(tags)
    .where(eq(tags.slug, slug))
    .limit(1);

  return row ?? null;
}
