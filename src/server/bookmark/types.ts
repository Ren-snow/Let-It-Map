/** A place someone wants to go, as their saved list shows it. */
export type SavedLocation = {
  id: string;
  name: string;
  address: string;
  postCount: number;
  savedAt: Date;
};
