import { radius } from "./tokens";

/** How much air the card gives its contents. `none` is for a card that owns
 *  its own layout, such as one with a map bleeding to the edges. */
const PADDING = {
  none: "",
  sm: "p-5",
  md: "p-6",
  lg: "p-6 sm:p-8",
} as const;

/** The standard raised panel: surface colour, hairline border, panel radius. */
export function Card({
  padding = "md",
  className = "",
  children,
}: {
  padding?: keyof typeof PADDING;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className={`border border-border bg-surface ${radius.panel} ${PADDING[padding]} ${className}`.trimEnd()}
    >
      {children}
    </div>
  );
}
