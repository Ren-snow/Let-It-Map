/** A trip as its owner's list shows it. */
export type TripSummary = {
  id: string;
  title: string;
  visibility: "private" | "public";
  stopCount: number;
  dayCount: number;
  updatedAt: Date;
};

export type TripStop = {
  id: string;
  day: number;
  position: number;
  note: string | null;
  location: {
    id: string;
    placeId: string;
    name: string;
    address: string;
    latitude: number;
    longitude: number;
  };
};

type Author = { id: string; name: string | null; image: string | null };

/** A shared trip as the public list shows it. */
export type PublicTripSummary = {
  id: string;
  title: string;
  stopCount: number;
  dayCount: number;
  publishedAt: Date;
  author: Author;
  /** The first few places in order, as a taste of the route. */
  placeNames: string[];
};

export type TripDetail = {
  id: string;
  userId: string;
  title: string;
  description: string | null;
  visibility: "private" | "public";
  publishedAt: Date | null;
  updatedAt: Date;
  author: Author;
  /** Where this was copied from, while the viewer may still see that trip. */
  forkedFrom: { id: string; title: string; authorName: string | null } | null;
  /** Ordered by day, then position. */
  stops: TripStop[];
};
