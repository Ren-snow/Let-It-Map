import type { LucideIcon } from "lucide-react";
import { Card } from "./Card";

/**
 * Nothing to show, and why. `plain` drops the card for somewhere that is
 * already inside one, such as the bottom sheet.
 */
export function EmptyState({
  icon: Icon,
  message,
  hint,
  action,
  surface = "card",
}: {
  icon: LucideIcon;
  message: string;
  hint?: string;
  action?: React.ReactNode;
  surface?: "card" | "plain";
}) {
  const body = (
    <>
      <Icon className="h-10 w-10 text-faint" />
      <p className="text-sm text-muted">{message}</p>
      {hint && <p className="text-xs text-faint">{hint}</p>}
      {action && <div className="mt-2">{action}</div>}
    </>
  );

  if (surface === "plain") {
    return (
      <div className="flex flex-col items-center gap-2 py-10 text-center">
        {body}
      </div>
    );
  }

  return (
    <Card padding="none" className="flex flex-col items-center gap-3 py-16 text-center">
      {body}
    </Card>
  );
}
