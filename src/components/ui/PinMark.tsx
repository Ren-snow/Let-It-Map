import { radius } from "./tokens";

/** The pin's outline on a 24-unit square, shared with the generated app icons. */
export const PIN_PATH =
  "M11.54 22.351l.07.04.028.016a.76.76 0 0 0 .723 0l.028-.015.071-.041a16.975 16.975 0 0 0 1.144-.742 19.58 19.58 0 0 0 2.683-2.282c1.944-1.99 3.963-4.98 3.963-8.827a8.25 8.25 0 0 0-16.5 0c0 3.846 2.02 6.837 3.963 8.827a19.58 19.58 0 0 0 3.827 3.024Z";

/** The app's pin, as a glyph. */
export function PinMark({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
      <path
        fillRule="evenodd"
        d={PIN_PATH}
        clipRule="evenodd"
      />
    </svg>
  );
}

const BADGE = {
  sm: { box: "h-6 w-6 rounded-lg", glyph: "h-3 w-3" },
  md: { box: `h-8 w-8 ${radius.control}`, glyph: "h-4 w-4" },
  lg: { box: `h-14 w-14 ${radius.panel}`, glyph: "h-7 w-7" },
} as const;

/** The pin on an accent tile — the logo wherever the name appears beside it. */
export function PinBadge({ size = "md" }: { size?: keyof typeof BADGE }) {
  const { box, glyph } = BADGE[size];

  return (
    <div
      className={`flex shrink-0 items-center justify-center bg-accent text-white ${box}`}
    >
      <PinMark className={glyph} />
    </div>
  );
}
