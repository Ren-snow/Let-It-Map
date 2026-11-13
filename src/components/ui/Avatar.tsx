import { radius } from "./tokens";

const SIZES = {
  sm: "h-8 w-8 text-xs",
  md: "h-9 w-9 text-xs",
  lg: "h-14 w-14 text-base",
} as const;

/**
 * A user's picture, or their initial when there is none.
 *
 * The one place in the app that renders a remote avatar, which is why the
 * <img> exemption lives here and nowhere else.
 */
export function Avatar({
  name,
  image,
  size = "sm",
}: {
  name: string | null;
  image: string | null;
  size?: keyof typeof SIZES;
}) {
  const box = `${SIZES[size]} ${radius.round} shrink-0`;

  if (image) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={image} alt="" className={`${box} object-cover`} />
    );
  }

  return (
    <div
      className={`${box} flex items-center justify-center bg-surface-alt font-medium text-muted`}
    >
      {name ? name.charAt(0).toUpperCase() : "?"}
    </div>
  );
}
