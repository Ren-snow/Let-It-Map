/**
 * Supabase Storage, spoken to over its REST API.
 *
 * The database is already Supabase, so files live beside it rather than in a
 * second service. Plain fetch rather than supabase-js: three calls do not earn
 * a client library and its auth machinery.
 *
 * The secret key never leaves the server. Uploads come through our own API,
 * which is what lets the service check a file before anything is stored.
 */

function config() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) {
    throw new Error("SUPABASE_URL and SUPABASE_SECRET_KEY must be set");
  }
  return { url: url.replace(/\/$/, ""), key };
}

function headers(key: string, extra: Record<string, string> = {}) {
  // The legacy service_role key is a JWT and wants Authorization; the newer
  // sb_secret_ keys want apikey. Sending both works for either.
  return { apikey: key, Authorization: `Bearer ${key}`, ...extra };
}

/** Where a public bucket serves an object from. */
export function publicUrl(bucket: string, path: string): string {
  return `${config().url}/storage/v1/object/public/${bucket}/${path}`;
}

/**
 * The object path behind one of our own public URLs, or null for anything
 * else — a provider's avatar, say, which is not ours to delete.
 */
export function pathFromPublicUrl(bucket: string, url: string): string | null {
  const prefix = `${config().url}/storage/v1/object/public/${bucket}/`;
  return url.startsWith(prefix) ? url.slice(prefix.length) : null;
}

export async function upload(
  bucket: string,
  path: string,
  body: Uint8Array,
  contentType: string,
): Promise<void> {
  const { url, key } = config();
  const response = await fetch(`${url}/storage/v1/object/${bucket}/${path}`, {
    method: "POST",
    headers: headers(key, {
      "Content-Type": contentType,
      // Every upload gets a fresh path, so a stored object never changes and
      // may be cached for as long as anyone likes.
      "Cache-Control": "max-age=31536000",
    }),
    body: body as BodyInit,
  });

  if (!response.ok) {
    throw new Error(`Storage upload failed: ${response.status} ${await response.text()}`);
  }
}

/** Missing objects are not an error: the goal is that they are gone. */
export async function remove(bucket: string, paths: string[]): Promise<void> {
  if (paths.length === 0) return;

  const { url, key } = config();
  const response = await fetch(`${url}/storage/v1/object/${bucket}`, {
    method: "DELETE",
    headers: headers(key, { "Content-Type": "application/json" }),
    body: JSON.stringify({ prefixes: paths }),
  });

  if (!response.ok) {
    throw new Error(`Storage delete failed: ${response.status} ${await response.text()}`);
  }
}
