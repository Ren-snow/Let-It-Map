import type { VisitState } from "./types";

/** What a button shows for a visit the server found, or did not. */
export function visitState(
  visit: { byPost: boolean } | null | undefined,
): VisitState {
  if (!visit) return "none";
  return visit.byPost ? "posted" : "marked";
}
