/**
 * Creates the storage buckets the app expects. Safe to run repeatedly: a
 * bucket that already exists is left as it is.
 *
 *   npm run storage:setup
 *
 * Like the tag vocabulary, this is needed in every environment, not just in
 * development, which is why it is a script and not a step in a README.
 */

import { config } from "dotenv";

// .env.local is the local stack; ENV_FILE=.env.prod points at production.
config({ path: process.env.ENV_FILE ?? ".env.local" });

const url = process.env.SUPABASE_URL?.replace(/\/$/, "");
const key = process.env.SUPABASE_SECRET_KEY;
if (!url || !key) {
  throw new Error("SUPABASE_URL and SUPABASE_SECRET_KEY must be set in .env.local");
}

const BUCKETS = [
  {
    id: "avatars",
    // Pictures are shown to everyone beside every post, so they are public;
    // only our server, holding the secret key, can write.
    public: true,
    file_size_limit: 2 * 1024 * 1024,
    allowed_mime_types: ["image/webp", "image/jpeg", "image/png"],
  },
];

async function main() {
  for (const bucket of BUCKETS) {
    const response = await fetch(`${url}/storage/v1/bucket`, {
      method: "POST",
      headers: {
        apikey: key!,
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ ...bucket, name: bucket.id }),
    });

    const body = await response.text();
    if (response.ok) {
      console.log(`  + ${bucket.id} created`);
    } else if (/already exists|Duplicate/i.test(body)) {
      console.log(`  = ${bucket.id} already exists`);
    } else {
      throw new Error(`Could not create ${bucket.id}: ${response.status} ${body}`);
    }
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
