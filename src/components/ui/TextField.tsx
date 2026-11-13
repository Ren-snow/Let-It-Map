import { radius } from "./tokens";

export const fieldClass = `w-full border border-border bg-background px-4 py-3 text-sm text-foreground transition-colors placeholder:text-faint focus:border-accent focus:outline-none ${radius.control}`;
export const labelClass = "mb-1.5 block text-sm font-medium text-foreground";

/** A labelled single-line input, with room for an icon inside the box. */
export function TextField({
  id,
  label,
  leadingIcon,
  hint,
  className = "",
  ...props
}: React.ComponentProps<"input"> & {
  id: string;
  label: string;
  leadingIcon?: React.ReactNode;
  hint?: string;
}) {
  return (
    <div>
      <label htmlFor={id} className={labelClass}>
        {label}
      </label>
      <div className="relative">
        {leadingIcon && (
          <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-faint">
            {leadingIcon}
          </span>
        )}
        <input
          id={id}
          type="text"
          {...props}
          className={`${fieldClass} ${leadingIcon ? "pl-11" : ""} ${className}`.trimEnd()}
        />
      </div>
      {hint && <p className="mt-1.5 text-xs text-muted">{hint}</p>}
    </div>
  );
}
