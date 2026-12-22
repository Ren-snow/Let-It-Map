"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Map, LayoutList, Route, User } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { radius } from "@/components/ui/tokens";

type Tab = {
  href: string;
  label: string;
  icon: LucideIcon;
  isActive: (pathname: string) => boolean;
};

const TABS: Tab[] = [
  { href: "/", label: "Map", icon: Map, isActive: (p) => p === "/" },
  {
    href: "/posts",
    label: "Posts",
    icon: LayoutList,
    isActive: (p) => p.startsWith("/posts"),
  },
  {
    href: "/trips",
    label: "Trips",
    icon: Route,
    // Your own trips live under /me but belong to this tab.
    isActive: (p) => p.startsWith("/trips") || p.startsWith("/me/trips"),
  },
  {
    href: "/me",
    label: "Profile",
    icon: User,
    isActive: (p) => p.startsWith("/me") && !p.startsWith("/me/trips"),
  },
];

/** Slightly past the mark and back, so the pill lands rather than stops. */
const SPRING = "cubic-bezier(0.34, 1.56, 0.64, 1)";

export function TabBar() {
  const pathname = usePathname();

  // The pathname only changes once the next screen has rendered on the
  // server, so a highlight that waited for it would lag the tap by a round
  // trip. The tapped tab takes over at once and holds until the pathname
  // moves, which is also what clears it — no effect needed.
  const [tapped, setTapped] = useState<{ index: number; from: string } | null>(
    null,
  );
  const pending = tapped?.from === pathname ? tapped.index : null;

  const current = TABS.findIndex((tab) => tab.isActive(pathname));
  const active = pending ?? current;

  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-50 border-t border-border/50 bg-background/85 pb-[var(--safe-bottom)] backdrop-blur-xl"
    >
      <ul className="relative flex h-[var(--nav-height)] items-stretch">
        {/* One pill behind the tabs, slid rather than redrawn, so the eye can
            follow where it went. It breathes while the screen is on its way. */}
        <li
          aria-hidden
          className="pointer-events-none absolute inset-y-0 left-0 flex items-center justify-center motion-safe:transition-[transform,opacity] motion-safe:duration-500"
          style={{
            width: `${100 / TABS.length}%`,
            transform: `translateX(${Math.max(active, 0) * 100}%)`,
            transitionTimingFunction: SPRING,
            opacity: active === -1 ? 0 : 1,
          }}
        >
          <span
            className={`h-14 w-20 bg-accent/10 ${radius.control} ${
              pending !== null ? "motion-safe:animate-tab-pending" : ""
            }`}
          />
        </li>

        {TABS.map((tab, index) => {
          const isOn = index === active;
          const Icon = tab.icon;

          return (
            <li key={tab.href} className="relative flex-1">
              <Link
                href={tab.href}
                aria-current={index === current ? "page" : undefined}
                onClick={(e) => {
                  // A modified click opens a new tab and leaves this one put.
                  const isNewTab =
                    e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0;
                  if (index !== current && !isNewTab) {
                    setTapped({ index, from: pathname });
                  }
                }}
                className={`flex h-full flex-col items-center justify-center gap-1 transition-colors duration-200 ${
                  isOn ? "text-accent" : "text-muted hover:text-foreground"
                }`}
              >
                {/* The key restarts the pop each time a tab becomes active. */}
                <span
                  key={isOn ? "on" : "off"}
                  className={isOn ? "motion-safe:animate-tab-pop" : undefined}
                >
                  <Icon className="h-5 w-5" strokeWidth={isOn ? 2.4 : 1.8} />
                </span>
                <span
                  className={`text-[11px] tracking-tight ${
                    isOn ? "font-semibold" : "font-medium"
                  }`}
                >
                  {tab.label}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
