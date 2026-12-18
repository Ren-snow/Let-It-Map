import {
  pgTable,
  text,
  timestamp,
  integer,
  uuid,
  numeric,
  primaryKey,
  index,
} from "drizzle-orm/pg-core";
import type { AdapterAccountType } from "@auth/core/adapters";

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

export const sessions = pgTable("session", {
  sessionToken: text("sessionToken").primaryKey(),
  userId: uuid("userId")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  expires: timestamp("expires", { mode: "date" }).notNull(),
});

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
});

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
});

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
});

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
);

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
);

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
);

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
);
