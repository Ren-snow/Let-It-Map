import { fieldClass, labelClass } from "./TextField";

/** A labelled multi-line input. Pass `maxLength` to get a counter with it. */
export function TextArea({
  id,
  label,
  value,
  maxLength,
  className = "",
  ...props
}: Omit<React.ComponentProps<"textarea">, "value"> & {
  id: string;
  label: string;
  value: string;
}) {
  return (
    <div>
      <label htmlFor={id} className={labelClass}>
        {label}
      </label>
      <textarea
        id={id}
        value={value}
        maxLength={maxLength}
        {...props}
        className={`${fieldClass} resize-none ${className}`.trimEnd()}
      />
      {maxLength !== undefined && (
        <p className="mt-1.5 text-right text-xs text-faint">
          {value.length} / {maxLength}
        </p>
      )}
    </div>
  );
}
