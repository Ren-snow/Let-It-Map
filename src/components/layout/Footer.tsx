import { PinBadge } from "@/components/ui/PinMark";

export function Footer() {
  return (
    <footer className="h-footer border-t border-border bg-background px-6">
      <div className="mx-auto flex h-full max-w-6xl flex-col items-center justify-between gap-4 text-sm text-muted sm:flex-row">
        <div className="flex items-center gap-2">
          <PinBadge size="sm" />
          <span className="font-semibold text-foreground">Let It Map</span>
        </div>
        <p>&copy; 2026 Let It Map. All rights reserved.</p>
      </div>
    </footer>
  );
}
