/** A place someone has been, as their visited list shows it. */
export type VisitedLocation = {
  id: string;
  name: string;
  address: string;
  /** When they marked it, or when they first posted there. */
  visitedAt: Date;
  /** Visited because they wrote about it, so it cannot be unmarked. */
  byPost: boolean;
};
