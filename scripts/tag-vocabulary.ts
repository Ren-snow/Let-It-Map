/**
 * The tag vocabulary.
 *
 * Unlike scripts/seed-data.ts this is not development fixture data — the app
 * needs these rows in production too, which is why they have their own seeder
 * that never deletes anything.
 *
 * Two axes, who and when, and nothing else. Every name is a noun, which is
 * what lets one vocabulary serve two jobs: "Childhood" reads as both something
 * a post is about and something a person is interested in, where a phrase like
 * "Lived here" only works as the first.
 *
 * The periods are meant to be read in order and do not overlap: Childhood ends
 * where the music starts, Pre-Beatles covers the Quarrymen, and Early and Later
 * Years split the band at the point it stopped touring.
 *
 * `category` is the axis, and it decides how search combines tags: picks on
 * one axis are alternatives, picks on different axes are all required. Nothing
 * renders it. `sortOrder` does the visible work: related tags sit together, so
 * the chips wrap into blocks without the UI needing headings.
 */
export type TagSeed = {
  slug: string;
  name: string;
  category: "people" | "era";
};

export const TAG_VOCABULARY: TagSeed[] = [
  { slug: "john-lennon", name: "John Lennon", category: "people" },
  { slug: "paul-mccartney", name: "Paul McCartney", category: "people" },
  { slug: "george-harrison", name: "George Harrison", category: "people" },
  { slug: "ringo-starr", name: "Ringo Starr", category: "people" },
  { slug: "the-beatles", name: "The Beatles", category: "people" },

  { slug: "childhood", name: "Childhood", category: "era" },
  { slug: "pre-beatles", name: "Pre-Beatles", category: "era" },
  { slug: "early-years", name: "Early Years", category: "era" },
  { slug: "later-years", name: "Later Years", category: "era" },
  { slug: "solo-years", name: "Solo Years", category: "era" },
];
