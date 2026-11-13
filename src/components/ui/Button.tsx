import { radius } from "./tokens";

/**
 * Button appearance, offered twice: as <Button> for a real <button>, and as
 * `buttonClass` for the many places where the button is a <Link> or an <a>.
 */
export type ButtonVariant = "primary" | "neutral" | "outline" | "ghost";
export type ButtonSize = "sm" | "md";

const BASE = `inline-flex cursor-pointer items-center justify-center gap-1.5 ${radius.control} font-semibold transition-all active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50`;

const SIZES: Record<ButtonSize, string> = {
  sm: "px-4 py-2.5 text-sm",
  md: "px-6 py-3 text-sm",
};

const VARIANTS: Record<ButtonVariant, string> = {
  primary:
    "bg-accent text-white shadow-lg shadow-accent/20 hover:bg-accent-hover hover:shadow-xl hover:shadow-accent/25",
  neutral: "bg-foreground text-background hover:opacity-90",
  outline: "border border-border text-foreground hover:bg-surface-alt",
  ghost: "text-foreground hover:bg-foreground/5",
};

export function buttonClass({
  variant = "primary",
  size = "md",
  className = "",
}: {
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
} = {}) {
  return `${BASE} ${SIZES[size]} ${VARIANTS[variant]} ${className}`.trimEnd();
}

export function Button({
  variant,
  size,
  className,
  ...props
}: React.ComponentProps<"button"> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
}) {
  return (
    <button {...props} className={buttonClass({ variant, size, className })} />
  );
}
