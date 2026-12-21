/**
 * Whether someone has been to a place. "posted" is visited too, but fixed:
 * writing about a place is the proof, so there is no mark to take back.
 */
export type VisitState = "none" | "marked" | "posted";
