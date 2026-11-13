import { Check, MapPin } from "lucide-react";
import { radius } from "@/components/ui/tokens";

const TONES = {
  /** Context: this is the place, stated. */
  neutral: { box: "border-border bg-surface-alt", icon: MapPin },
  /** A choice that has been made, and could still be changed. */
  selected: { box: "border-accent bg-accent-light", icon: Check },
} as const;

/** A place shown as read-only context, wherever a post names one. */
export function PlacePill({
  name,
  address,
  tone = "neutral",
}: {
  name: string;
  address: string;
  tone?: keyof typeof TONES;
}) {
  const { box, icon: Icon } = TONES[tone];

  return (
    <div
      className={`flex items-start gap-3 border px-4 py-3 ${box} ${radius.control}`}
    >
      <Icon className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
      <div className="min-w-0">
        <p className="truncate text-sm font-medium text-foreground">{name}</p>
        {address && address !== name && (
          <p className="truncate text-xs text-muted">{address}</p>
        )}
      </div>
    </div>
  );
}
