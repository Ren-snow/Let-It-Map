# CLAUDE.md

## Project Overview

Let It Map — a location-sharing web app built with Next.js 16 (App Router).

## Tech Stack

- **Framework:** Next.js 16, React 19, TypeScript 5
- **DB:** Drizzle ORM + Supabase PostgreSQL
- **Validation:** Zod (input schemas in `src/server/schema/`)
- **Auth:** NextAuth.js v5 (Google, GitHub OAuth)
- **Styling:** Tailwind CSS v4 (no config file — self-configuring)
- **Icons:** Lucide React

## Commands

- `npm run dev` — Start dev server
- `npm run build` — Production build
- `npm run lint` — ESLint
- `supabase start` / `supabase stop` — Local Supabase stack (Postgres, Storage, Studio at :54323) in Docker
- `npm run db:push` — Push schema changes to the local DB
- `npx drizzle-kit generate` — Generate migrations
- `npm run db:seed:tags` — Seed the tag vocabulary (needed in every environment)
- `npm run storage:setup` — Create the storage buckets (needed in every environment)
- `npm run db:seed` — Load development data (idempotent; leaves non-seed rows alone; refuses any database that is not local)
- `npm run prod:db:push`, `prod:db:seed:tags`, `prod:storage:setup` — The same against production, read from `.env.prod`

## Environments

Development runs against the local Supabase stack; the hosted Supabase project is production only. `.env.local` points at the local stack and `.env.prod` holds the production values — Next.js never loads `.env.prod` by itself, so a production database is only ever touched by a `prod:` script. Fixture data never goes to production. Vercel holds its own copy of the production variables. Functions run in Singapore (`sin1`, set in `vercel.json`) beside the database in ap-southeast-1: a page makes several queries, and each one crossing an ocean would add up to over a second.

## Project Structure

```
src/
├── app/              # Routing ONLY — a page maps a URL to one screen
│   ├── (app)/            # Full-screen shell + TabBar
│   ├── (content)/        # Header + Footer website chrome
│   └── api/
├── components/
│   ├── ui/               # Primitives + the design scale (tokens.ts)
│   ├── layout/           # Header, Footer, TabBar
│   └── map/              # Anything that needs the Google Maps provider
├── server/           # Backend — three tiers, one folder per domain
│   ├── api/              # Assembly + cross-cutting: app, middleware, onError
│   ├── db/               # Drizzle client + schema
│   ├── schema/           # Zod input schemas
│   ├── errors.ts         # Domain errors services throw
│   ├── transaction.ts    # DbClient + withTransaction (the unit of work)
│   └── [domain]/
│       ├── routes.ts     # Hono sub-app. The only framework-aware file here
│       ├── service.ts    # Business rules. No SQL
│       ├── repository.ts # SQL + row-to-domain mapping. No rules
│       └── types.ts      # Domain types
├── features/         # UI modules — screens, components, hooks
│   └── [feature]/
│       ├── index.ts      # Public surface. Everything else is internal
│       ├── screens/      # Whole screens. The ONLY place UI fetches data
│       ├── components/   # Presentational. Props only
│       ├── hooks/
│       └── types.ts      # Types the feature's own pieces pass around
├── hooks/            # Hooks shared across features
├── lib/              # Shared config (auth/) and the typed API client (api/)
└── types/            # Shared types
```

## Conventions

- **Language:** All code, UI strings, and comments must be in English.
- **Path alias:** Use `@/` for imports (maps to `src/`).
- **Server vs Client:** Components are Server Components by default. Add `"use client"` only when interactivity is needed.
- **File/folder placement:** Always follow `docs/folder-structure-spec.md` when creating files or directories.
- **Layer boundary:** `src/server/**` (except `actions.ts`) must not import `next/*`, `react`, `@/lib/auth`, or any UI. `src/app/**`, `src/features/**`, and `src/components/**` must not import `@/server/db` or `drizzle-orm`. ESLint-enforced — run `npm run lint` after touching either side.
- **Routing layer:** `app/**/page.tsx` forwards the page props to one screen and nothing else — no type declarations, no awaiting, no data fetching. A screen owns its own props type (`PostListScreenProps`) and awaits `params`/`searchParams` itself. Screens with no props are a one-line re-export: `export { ProfileScreen as default } from "@/features/profile"`.
- **Feature entry points:** every feature has an `index.ts` listing what the outside may use. Cross-feature imports go through `@/features/<name>`; inside a feature use relative paths. Deep imports from outside are an ESLint error. A barrel is one module to the bundler, so a feature whose `index.ts` exports a server screen must not be imported from a client component — the screen's session and database chain follows it into the browser and the build fails on `fs`. Maps plumbing two features share (`MapProvider`, `LocationMiniMap`) lives in `components/map/` for exactly that reason.
- **Screens:** `features/{domain}/screens/` is the only place in the UI that fetches data or calls `notFound()`/`redirect()`. Components take data as props. ESLint-enforced.
- **One folder per domain:** a domain is an entity with its own table and its own rules (`post`, `location`). Everything about it — `routes.ts`, `service.ts`, `repository.ts`, `types.ts` — lives in that folder. `server/api/` holds only what belongs to no domain: the app assembly, middleware and error mapping.
- **Three tiers:** the adapter (`server/*/routes.ts` plus `server/api/`) does auth → validate → call one service → translate. `service.ts` holds business rules and owns the transaction boundary but writes no SQL. `repository.ts` writes SQL and maps rows to domain types, taking `DbClient` as its first argument. All boundaries are ESLint-enforced.
- **Writes go over HTTP:** a mutation is a Hono route in `server/<domain>/routes.ts`, called from the client through the typed `api` client in `lib/api/client.ts`. Server Actions are reserved for sign-in/out, which needs `redirect`, and live in `server/api/actions/`. This is what lets a mobile client reuse the same backend later.
- **Crossing domains:** a service may call another domain's **service**, never its repository. Inside a domain use relative imports (`./repository`); across domains use `@/server/<domain>/service`.
- **Reads vs writes:** a read returns `null` when something is absent; a write throws a domain error from `server/errors.ts`. Only the adapter turns those into HTTP status or UI state.
- **Reads stay in-process:** screens call `server/*/service.ts` directly — no HTTP hop, because the map and feed's first paint is the thing that matters most.
- **Caching:** reads that are the same for every visitor go through `lib/cache.ts` (`unstable_cache` with a tag from `server/cacheTags.ts`): the map's pins and the tag vocabulary. Anything that varies by viewer — likes, saved places, the session — is read fresh, because a shared cache would hand one person's answer to the next. A route that changes what a cached read returns calls `revalidateTag(tag, EXPIRE_NOW)`, so the writer's own next read sees it. Cached values come back as JSON, so never cache a read that returns a `Date`. On the client, `staleTimes.dynamic` keeps a visited screen for 30 seconds; every write calls `router.refresh()`, which empties it. The map keeps its Google instance across tab switches (`reuseMaps`) and remembers where the camera was.
- **Form state:** a client form owns its own `isSubmitting`/`error` state and posts through `api`. `revalidatePath` is called inside the route; the client follows with `router.refresh()`.
- **Multi-step forms:** the step lives in component state, never the URL. Stepping back must not lose the draft, and no step can be reached before the one it depends on. `CreatePostFlow` is the pattern; creating a post is three steps, editing one is a single screen because the place is already settled.
- **Hono routes:** chain every method onto one expression (`new Hono().post(…).put(…)`). Separate statements still work at runtime but silently drop the route from `AppType`, so the client loses its types. Keep handlers inline — extracting one into a plain function breaks Hono's parameter inference; use `factory.createHandlers()` if you must.
- **Ownership:** a write repository merges the owner into the WHERE clause (`updateOwned`, `deleteOwned`) and returns `null` on no match; the service turns that into a `ForbiddenError`. Never read-then-write to check an owner.
- **Tags:** a fixed vocabulary, seeded by `scripts/seed-tags.ts` from `scripts/tag-vocabulary.ts` and never created by users — free text would split one idea across "John", "john" and "John Lennon" inside a month and make filtering useless. Two axes only, who and when, and every name is a noun, which is what lets the same rows tag a post and describe a person's interests. That shared vocabulary is what makes one matchable against the other, so `tag` is one table with `post_tag` and `user_tag` beside it, not two vocabularies. The seeder inserts and updates but never deletes, because removing a tag cascades into every post carrying it. `server/tag/` has no `routes.ts`: rows arrive by seeding, so there is nothing for a route to write.
- **Tagging a post:** optional, capped at `MAX_POST_TAGS`, and editable afterwards — which is what lets someone post first and tag later instead of stopping to think. The picker is the whole vocabulary laid out as chips in seeded order (`components/ui/TagPicker`); at ten tags a search box or a sheet would only add taps, and a fixed order means the chips become muscle memory. It lives in step 2 rather than a step of its own, because an extra screen costs even the people who skip tagging. Reads never join `post_tag` into the list query — that repeats each post once per tag and makes `LIMIT` count tag rows, quietly shortening the page — so tags come back in a second query keyed by post id.
- **Filtering posts:** the list's filters live in the URL (`/posts?tag=john-lennon,early-years&since=month`, built by `features/post/listQuery.ts`) so a filtered list reloads, shares and pages intact; unknown slugs and dates are dropped, not rejected. Tags on one axis (`category`) are alternatives and tags on different axes are all required — John and Paul means either, John and Early Years means both — and the filter dialog shows no headings because that reading needs none. Tags are tested with `EXISTS` for the same reason the list never joins `post_tag`. The date filter is a preset on the posting date (`postSince`), not a range: which period a post is *about* is what the era tags are for. The dialog edits a draft and applies it once; the chips beside the Filter button each drop one filter.
- **Likes and saved places:** a like is per post (`post_like`), a "Want to go" is per location (`location_bookmark`) — the wish is to visit Abbey Road, not to reread one account of it, which is also why a place nobody has posted about cannot be saved: it has no row yet. Both are set with `PUT` and cleared with `DELETE` on `/api/likes/:id` and `/api/bookmarks/:id`, never toggled, so a double tap or a second tab repeats a request harmlessly. A missing target surfaces as the foreign key failing and becomes a `NotFoundError`, rather than a separate existence check. Counts and `isLiked` come back in a second grouped query beside the tags, keyed by post id. The buttons update at once and roll back if the request fails. Liked posts are a third tab on `/posts`, ordered by when you liked them, so they page and filter like any other list; saved places are `/me/saved`, and each opens on the map through `/?place=<locationId>`. `features/bookmark` exports client components only, because the map's client tree imports it. A post card is an `<article>` whose title link is stretched over it with `::after`, so the heart can be a real button on top.
- **Visited places:** "Mark visited" is per location (`location_visit`), the same shape as a bookmark and set the same way (`PUT`/`DELETE /api/visits/:id`), so a trip, the map and a future stamp collection all read one fact. It is self-reported: a browser's location is as easy to fake as a tap, so asking for it would add a permission prompt and prove nothing. Posting about a place counts as having been there without writing a row — `server/visit/service.ts` folds the person's posts in, so deleting a post never has to decide whether to take the visit with it, and such a place cannot be unmarked (`DELETE` answers `{ visited: true }`). The list is `/me/visited`; like the saved list, each row opens on the map. `features/visit` exports client components only, for the same reason as `features/bookmark`.
- **Trips:** a trip (`trip`) is places in order, split into days (`trip_stop`: `day` from 1, `position` within the day). The editor (`features/trip/components/TripEditor`) holds days and stops as one sortable list — a header followed by its stops — so dragging a stop past a header is what moves it to another day; it saves the whole list a moment after each change with `PUT /api/trips/:id/stops`, which replaces every stop in one transaction and renumbers days to close any gap. Stops carry the place itself (`locationInput`), not an id, and the service `findOrCreate`s it, so a place nobody has posted about can be planned — it gets a `location` row but never a pin, because pins come from posts. "Add to trip" (`POST /api/trips/:id/stops`) appends to the last day. A trip is private until its owner flips the switch on its page (`PUT /api/trips/:id/visibility`, which stamps `published_at` for the shared list at `/trips`); `tripService.get` returns `null` to anyone else while it is private, and the pages turn that into a 404. Anyone signed in can copy a trip they can see (`POST /api/trips/:id/fork`): the copy is private, keeps every stop, and remembers its source in `forked_from_id`, which is `set null` rather than cascade so deleting a plan never deletes other people's copies. "Copied from" is shown only while the viewer could still open the source. The Trips tab covers both the shared list and `/me/trips`. Each day opens as walking directions in Google Maps, split into legs of five places because a phone's browser takes at most three waypoints. `features/trip-picker` holds the client-only "Add to trip" button, for the same reason `features/bookmark` does.
- **Your own account:** nothing under `/api/user` carries an id — the session names the row, so nothing in the request can point at somebody else, and there is no ownership check to forget. The display name and the picture have separate routes (`PUT /api/user`, `PUT`/`DELETE /api/user/avatar`), because they save on different terms: the name through a form, the picture the moment it is chosen. An edited name or picture survives signing in again: Auth.js calls `updateUser` on the email flow alone, never on an OAuth callback — which is also why removing a picture falls back to initials, not to the provider's.
- **File storage:** Supabase Storage, through `server/storage.ts` over plain `fetch` with `SUPABASE_URL` and `SUPABASE_SECRET_KEY`; buckets are created by `npm run storage:setup`. The secret key stays on the server and every upload comes through our API, so the service checks a file's first bytes, not its declared type, before storing it. The browser crops and shrinks a picture to a 512px square first. Each upload gets a fresh path and the previous file of ours is deleted best-effort; a URL outside our bucket (a provider's avatar) is never touched.
- **Validation:** Every route validates with `zValidator` against a schema in `server/schema/`. The same schemas are importable from the client.
- **App shell:** `(app)` screens are full screen with a bottom `TabBar`; size them with `--app-height` (`100dvh` minus the tab bar), never `h-screen`/`vh`. `(content)` keeps the Header/Footer website chrome.
- **Styling:** Tailwind utility classes. Colours are CSS custom properties in `globals.css` (Burnt Sienna accent, Forest Teal secondary, warm stone palette).
- **Design scale:** radius and page rhythm come from `components/ui/tokens.ts`, never from a hand-written `rounded-*` or page gutter. Three radii — `radius.control` for buttons, inputs, pills and rows; `radius.panel` for cards, modals and map frames; `radius.round` for avatars, the FAB and handles — plus `radius.sheet` for the bottom sheet. A panel inside a panel steps down to a literal `rounded-lg`, and that is the only hand-written radius allowed.
- **UI primitives:** `components/ui/` owns `Button`/`buttonClass`, `Card`, `TextField`, `TextArea`, `Avatar`, `EmptyState`, `ErrorMessage`, `Modal`, `ConfirmDialog`, `Pagination`, `PinMark`/`PinBadge`. Reach for one before writing a bordered box or a styled button. `buttonClass` exists because a button here is as often a `<Link>` or an `<a>`; `<Button>` is for a real `<button>`. Two button sizes (`sm`, `md`) and four variants (`primary`, `neutral`, `outline`, `ghost`) — no other combinations.
- **Remote images:** only `Avatar` renders one, which is why the `next/no-img-element` exemption lives there and nowhere else.
- **Google's types:** use them where we hold one of their objects — a `MapMouseEvent` has a `stop()`, an `AutocompleteSuggestion` is an SDK instance, and re-declaring either would be copying behaviour. Use our own where we only hold data that happens to match: a point is `LatLng` from `types/common`, not `google.maps.LatLngLiteral`. They are structurally identical, so nothing needs casting at the SDK boundary, and a shared hook stops depending on an ambient global to compile. `types/google-maps.d.ts` references `@types/google.maps` outright so the files that do need the namespace resolve it the same way everywhere.
- **The map's opening view:** `features/map/geo.ts` picks the busiest neighbourhood and frames that, rather than fitting every pin — once posts span continents, fitting them all pulls back to the whole globe, where no pin is readable and "posts in this area" means the planet. It is derived from the data, never a hardcoded city. The same file sets a zoom floor from the measured frame height, because Mercator stops at ±85° and a map shorter than its container is drawn with grey above and below it.
- **Selecting a place on the map:** the map screen's sheet shows a `Selection` (`features/map/types.ts`) — either a location we have a row for or a `PlaceDetails` we do not. It is a union rather than a location with an empty `posts` array because a place nobody has written about has no id, and faking one would let a caller link to a row that is not there. Taps come from `components/map/MapPicks`, shared with the create flow, and a tapped place that matches an existing `placeId` opens as that location instead of as a stranger.
- **Places API:** `hooks/usePlaceSearch` (autocomplete) and `hooks/usePlaceLookup` (place by id, address by point) are the only callers of Google Places, and both use the current API — `AutocompleteSuggestion` and `Place`, not the `AutocompleteService`/`PlacesService` pair Google closed to new projects in March 2025. They hand back our own `PlaceSuggestion`/`PlaceDetails` from `types/common`, so no component sees a Google shape. `components/map/PlaceSearchBox` is the only place search UI: the map screen and the create flow differ by a prop, not a fork.
- **DB schema:** Defined in `src/server/db/schema.ts`. UUIDs for primary keys, snake_case column names, cascade deletes on foreign keys. Every table enables row level security with no policy (`.enableRLS()`), which closes Supabase's REST API to the publishable key while the app, connecting as the table owner, is unaffected; a new table must do the same. The Auth.js tables call it as a separate statement, because the chained form's return type no longer satisfies the adapter.
- **Types:** Domain types in `server/*/types.ts` (returned by repositories), shared types in `types/common.ts`. UI-only types stay in the component file.
- **File naming:** PascalCase for components (`PostCard.tsx`), camelCase for utilities/actions (`queries.ts`, `actions.ts`).
