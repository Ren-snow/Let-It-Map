/**
 * Loads the tag vocabulary. Safe to run anywhere, including production:
 *
 *   npm run db:seed:tags
 *
 * It inserts what is missing and updates the name, order and category of what
 * is already there, so editing scripts/tag-vocabulary.ts and re-running is how
 * the list changes. It never deletes: removing a tag would cascade into every
 * post and person carrying it, so retiring one stays a deliberate manual step.
 */

import { config } from "dotenv";
import { drizzle } from "drizzle-orm/postgres-js";
import { sql } from "drizzle-orm";
import postgres from "postgres";

import * as schema from "../src/server/db/schema";
import { TAG_VOCABULARY } from "./tag-vocabulary";

// .env.local is the local stack; ENV_FILE=.env.prod points at production.
config({ path: process.env.ENV_FILE ?? ".env.local" });

const connectionString = process.env.DIRECT_URL ?? process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error("DIRECT_URL or DATABASE_URL must be set in .env.local");
}

const client = postgres(connectionString, { prepare: false, max: 1 });
const db = drizzle(client, { schema });

async function main() {
  const rows = await db
    .insert(schema.tags)
    .values(
      TAG_VOCABULARY.map((tag, index) => ({
        slug: tag.slug,
        name: tag.name,
        // The array order is the chip order, so the file is the source of truth.
        sortOrder: index,
        category: tag.category,
      })),
    )
    // `excluded` is the row we tried to insert. Naming the column instead
    // would assign it to itself and update nothing.
    .onConflictDoUpdate({
      target: schema.tags.slug,
      set: {
        name: sql`excluded.name`,
        sortOrder: sql`excluded.sort_order`,
        category: sql`excluded.category`,
      },
    })
    .returning({ slug: schema.tags.slug });

  console.log(`Loaded ${rows.length} tags.`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => client.end());
