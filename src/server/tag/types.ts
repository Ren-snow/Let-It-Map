/** One tag from the seeded vocabulary, as the UI shows it. */
export type Tag = {
  id: string;
  slug: string;
  name: string;
  /** Which axis the tag sits on. Search treats tags on one axis as
   *  alternatives and tags on different axes as all required. */
  category: string | null;
};
