/**
 * Public surface of the visit feature.
 *
 * Client components only, for the same reason as the bookmark feature: the
 * map's client tree imports this barrel. The visited list lives with the
 * profile.
 */
export { VisitButton } from "./components/VisitButton";
export type { VisitState } from "./types";
export { visitState } from "./visitState";
