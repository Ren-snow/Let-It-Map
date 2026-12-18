import type { PostSince } from "@/server/schema/post";
import type { TabKey } from "./components/PostTabs";

/**
 * Everything that decides which posts the list shows. It lives in the URL, so
 * a filtered list survives a reload, can be shared, and pages without losing
 * its place.
 */
export type PostListQuery = {
  tab: TabKey;
  /** Tag slugs, in vocabulary order. */
  tags: string[];
  since?: PostSince;
};

/** Defaults are left out, so an unfiltered list keeps a bare /posts. */
export function listParams({ tab, tags, since }: PostListQuery) {
  const params: Record<string, string> = {};
  if (tab !== "all") params.tab = tab;
  if (tags.length > 0) params.tag = tags.join(",");
  if (since) params.since = since;
  return params;
}

export function listHref(query: PostListQuery) {
  const search = new URLSearchParams(listParams(query)).toString();
  return search ? `/posts?${search}` : "/posts";
}
