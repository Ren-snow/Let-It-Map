import { radius } from "./tokens";

/** Something went wrong, said in place rather than in an alert. */
export function ErrorMessage({
  className = "",
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <p
      className={`bg-accent-light px-4 py-3 text-sm text-accent ${radius.control} ${className}`.trimEnd()}
    >
      {children}
    </p>
  );
}
