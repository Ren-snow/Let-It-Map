import { MapPin } from "lucide-react";

/** A chosen place, shown as read-only context. */
export function PlacePill({ name, address }: { name: string; address: string }) {
  return (
    <div className="flex items-start gap-3 rounded-xl border border-border bg-surface-alt px-4 py-3">
      <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
      <div className="min-w-0">
        <p className="truncate text-sm font-medium text-foreground">{name}</p>
        {address && address !== name && (
          <p className="truncate text-xs text-muted">{address}</p>
        )}
      </div>
    </div>
  );
}
