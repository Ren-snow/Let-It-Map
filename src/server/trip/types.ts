/** A trip as its owner's list shows it. */
export type TripSummary = {
  id: string;
  title: string;
  stopCount: number;
  dayCount: number;
  updatedAt: Date;
};

export type TripStop = {
  id: string;
  day: number;
  position: number;
  stayMinutes: number | null;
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

export type TripDetail = {
  id: string;
  userId: string;
  title: string;
  description: string | null;
  visibility: "private" | "public";
  updatedAt: Date;
  /** Ordered by day, then position. */
  stops: TripStop[];
};
