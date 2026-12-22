import {
  pgTable,
  text,
  timestamp,
  integer,
  uuid,
  numeric,
  primaryKey,
  index,
  type AnyPgColumn,
} from "drizzle-orm/pg-core";
import type { AdapterAccountType } from "@auth/core/adapters";

// Every table enables row level security and defines no policy. Supabase
// publishes the public schema through its REST API to anyone holding the
// publishable key; with RLS on and nothing allowed, that door is shut. The
// app is unaffected: it connects as the table owner, which RLS does not bind.
//
// The Auth.js tables call enableRLS() as a statement rather than in a chain.
// It flags the table in place either way, but the chained form's return type
// drops a method the adapter's table types insist on.

// ============================================================
// Auth.js tables (shaped for @auth/drizzle-adapter)
// ============================================================

export const users = pgTable("user", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name"),
  email: text("email").unique(),
  emailVerified: timestamp("emailVerified", { mode: "date" }),
  image: text("image"),
  createdAt: timestamp("created_at", { mode: "date" }).defaultNow().notNull(),
});
users.enableRLS();

export const accounts = pgTable(
  "account",
  {
    userId: uuid("userId")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    type: text("type").$type<AdapterAccountType>().notNull(),
    provider: text("provider").notNull(),
    providerAccountId: text("providerAccountId").notNull(),
    refresh_token: text("refresh_token"),
    access_token: text("access_token"),
    expires_at: integer("expires_at"),
    token_type: text("token_type"),
    scope: text("scope"),
    id_token: text("id_token"),
    session_state: text("session_state"),
  },
  (account) => ({
    compositePk: primaryKey({
      columns: [account.provider, account.providerAccountId],
    }),
  })
);
accounts.enableRLS();

export const sessions = pgTable("session", {
  sessionToken: text("sessionToken").primaryKey(),
  userId: uuid("userId")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  expires: timestamp("expires", { mode: "date" }).notNull(),
});
sessions.enableRLS();

export const verificationTokens = pgTable(
  "verificationToken",
  {
    identifier: text("identifier").notNull(),
    token: text("token").notNull(),
    expires: timestamp("expires", { mode: "date" }).notNull(),
  },
  (verificationToken) => ({
    compositePk: primaryKey({
      columns: [verificationToken.identifier, verificationToken.token],
    }),
  })
);
verificationTokens.enableRLS();

// ============================================================
// Application tables
// ============================================================

export const locations = pgTable("location", {
  id: uuid("id").primaryKey().defaultRandom(),
  placeId: text("place_id").unique().notNull(),
  name: text("name").notNull(),
  latitude: numeric("latitude").notNull(),
  longitude: numeric("longitude").notNull(),
  address: text("address").notNull(),
  createdAt: timestamp("created_at", { mode: "date" }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { mode: "date" }).defaultNow().notNull(),
}).enableRLS();

export const posts = pgTable("post", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  locationId: uuid("location_id")
    .notNull()
    .references(() => locations.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  description: text("description").notNull(),
  createdAt: timestamp("created_at", { mode: "date" }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { mode: "date" }).defaultNow().notNull(),
}).enableRLS();

// ============================================================
// Tags
// ============================================================

/**
 * A fixed vocabulary, seeded rather than created by users. Free text would
 * split the same idea across "John", "john" and "John Lennon" within a month,
 * which makes filtering useless.
 *
 * The same rows tag a post and describe a person's interests, and that shared
 * vocabulary is what lets one be matched against the other.
 */
export const tags = pgTable("tag", {
  id: uuid("id").primaryKey().defaultRandom(),
  /** Appears in links such as /posts?tag=john, so it is the stable key. */
  slug: text("slug").unique().notNull(),
  name: text("name").notNull(),
  /** Chip order. Related tags end up adjacent, which groups them visually
   *  without the UI needing headings. */
  sortOrder: integer("sort_order").notNull(),
  /** The axis — who or when. Never rendered, but search reads it: tags on one
   *  axis are alternatives, tags on different axes are all required. */
  category: text("category"),
}).enableRLS();

export const postTags = pgTable(
  "post_tag",
  {
    postId: uuid("post_id")
      .notNull()
      .references(() => posts.id, { onDelete: "cascade" }),
    tagId: uuid("tag_id")
      .notNull()
      .references(() => tags.id, { onDelete: "cascade" }),
  },
  (postTag) => [
    primaryKey({ columns: [postTag.postId, postTag.tagId] }),
    // The primary key indexes post_id first, so finding every post carrying
    // one tag — the whole point of filtering — needs its own index.
    index("post_tag_tag_id_idx").on(postTag.tagId),
  ],
).enableRLS();

export const userTags = pgTable(
  "user_tag",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    tagId: uuid("tag_id")
      .notNull()
      .references(() => tags.id, { onDelete: "cascade" }),
  },
  // Only ever read for one person at a time, so the key's own index is enough.
  (userTag) => [primaryKey({ columns: [userTag.userId, userTag.tagId] })],
).enableRLS();

// ============================================================
// Likes and saved places
// ============================================================

/** One person's like on one post. The key is the uniqueness rule. */
export const postLikes = pgTable(
  "post_like",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    postId: uuid("post_id")
      .notNull()
      .references(() => posts.id, { onDelete: "cascade" }),
    /** Orders the "Liked" list by when you liked a post, not when it was written. */
    createdAt: timestamp("created_at", { mode: "date" }).defaultNow().notNull(),
  },
  (like) => [
    primaryKey({ columns: [like.userId, like.postId] }),
    // The key leads with user_id; counting a post's likes needs its own index.
    index("post_like_post_id_idx").on(like.postId),
  ],
).enableRLS();

/**
 * A place someone wants to go. Saved per location rather than per post: the
 * wish is to visit Abbey Road, not to reread one person's account of it.
 */
export const locationBookmarks = pgTable(
  "location_bookmark",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    locationId: uuid("location_id")
      .notNull()
      .references(() => locations.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { mode: "date" }).defaultNow().notNull(),
  },
  // Only ever read for one person at a time, so the key's own index is enough.
  (bookmark) => [primaryKey({ columns: [bookmark.userId, bookmark.locationId] })],
).enableRLS();

/**
 * A place someone has been. Kept per person and place, like a bookmark, so a
 * trip, the map and a future stamp collection all read the same fact.
 *
 * Writing about a place counts as having been there without a row here: the
 * service folds a person's posts in, so deleting a post never has to decide
 * whether to take the visit with it.
 */
export const locationVisits = pgTable(
  "location_visit",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    locationId: uuid("location_id")
      .notNull()
      .references(() => locations.id, { onDelete: "cascade" }),
    visitedAt: timestamp("visited_at", { mode: "date" }).defaultNow().notNull(),
  },
  // Only ever read for one person at a time, so the key's own index is enough.
  (visit) => [primaryKey({ columns: [visit.userId, visit.locationId] })],
).enableRLS();

// ============================================================
// Trips
// ============================================================

/**
 * A plan for a pilgrimage: places in order, split into days. Private until
 * its owner shares it; a shared trip can be copied, and the copy remembers
 * where it came from.
 */
export const trips = pgTable("trip", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  description: text("description"),
  visibility: text("visibility")
    .$type<"private" | "public">()
    .default("private")
    .notNull(),
  /** When it was last shared, which orders the public list. Null while private. */
  publishedAt: timestamp("published_at", { mode: "date" }),
  /**
   * The shared trip this one was copied from. Set null rather than cascade:
   * deleting your plan must never delete the copies other people made of it.
   */
  forkedFromId: uuid("forked_from_id").references((): AnyPgColumn => trips.id, {
    onDelete: "set null",
  }),
  createdAt: timestamp("created_at", { mode: "date" }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { mode: "date" }).defaultNow().notNull(),
}).enableRLS();

/**
 * One place on one day of a trip. A row per visit rather than per place, so
 * the same pub can open day one and close day three.
 *
 * The whole list is rewritten on every save, which is why there is no unique
 * key on the position: renumbering in place would trip over it mid-update.
 */
export const tripStops = pgTable(
  "trip_stop",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    tripId: uuid("trip_id")
      .notNull()
      .references(() => trips.id, { onDelete: "cascade" }),
    locationId: uuid("location_id")
      .notNull()
      .references(() => locations.id, { onDelete: "cascade" }),
    /** 1-based. A day exists while it has a stop. */
    day: integer("day").notNull(),
    /** Order within the day, from 0. */
    position: integer("position").notNull(),
    /** How to get here, what to look for — whatever the planner wants to remember. */
    note: text("note"),
  },
  (stop) => [index("trip_stop_trip_id_idx").on(stop.tripId, stop.day, stop.position)],
).enableRLS();
