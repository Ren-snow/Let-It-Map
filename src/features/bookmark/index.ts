/**
 * Public surface of the bookmark feature.
 *
 * Client components only. The map's client tree imports this barrel, so a
 * server screen here would drag its database chain into the browser; the
 * saved-places list lives with the profile instead.
 */
export { BookmarkButton } from "./components/BookmarkButton";
