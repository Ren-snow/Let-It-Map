/**
 * The shape vocabulary every surface in the app draws from.
 *
 * Controls, panels and circles, plus the bottom sheet, which is its own kind
 * of surface. A panel nested inside a panel steps down one notch
 * (`rounded-lg`), which is the only reason a smaller value is ever written
 * out by hand.
 */
export const radius = {
  /** Buttons, inputs, pills, list rows. */
  control: "rounded-xl",
  /** Cards, modals, map frames — anything that holds other things. */
  panel: "rounded-2xl",
  /** Avatars, the floating action button, drag handles. */
  round: "rounded-full",
  /** The bottom sheet, which rises from the edge and so curves on one side. */
  sheet: "rounded-t-3xl",
} as const;

/** Page gutter and rhythm, so every screen starts from the same place. */
export const page = {
  /** Every full-width screen: same gutter, same top and bottom air. */
  container: "mx-auto px-5 py-8",
  /** Reading width for a single post or form. */
  narrow: "max-w-2xl",
  /** A list of cards. */
  wide: "max-w-3xl",
} as const;
