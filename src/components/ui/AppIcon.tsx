import { PIN_PATH } from "./PinMark";

/**
 * Burnt Sienna and the page background, written out: the icon is drawn by
 * next/og at build time, which knows nothing of the CSS custom properties.
 * Keep these in step with --accent and --background in globals.css.
 */
export const ICON_ACCENT = "#C2652A";
export const ICON_BACKGROUND = "#FAFAF7";

/**
 * PinBadge at icon scale: the white pin on an accent tile, the same mark that
 * sits beside the name in the header.
 *
 * `rounded` is for the browser tab, where the icon is shown as drawn. A home
 * screen icon stays square, because the platform cuts its own corners and
 * would otherwise show ours as a ring of background.
 */
export function AppIcon({ size, rounded }: { size: number; rounded: boolean }) {
  return (
    <div
      style={{
        width: size,
        height: size,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: ICON_ACCENT,
        borderRadius: rounded ? size * 0.22 : 0,
      }}
    >
      <svg width={size * 0.62} height={size * 0.62} viewBox="0 0 24 24">
        <path fill="#FFFFFF" fillRule="evenodd" clipRule="evenodd" d={PIN_PATH} />
      </svg>
    </div>
  );
}
