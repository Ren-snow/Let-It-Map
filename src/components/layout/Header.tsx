import Link from "next/link";
import { auth } from "@/lib/auth";
import { SignInButton, SignOutButton } from "@/features/auth";
import { PinBadge } from "@/components/ui/PinMark";
import { buttonClass } from "@/components/ui/Button";

export async function Header() {
  const session = await auth();

  return (
    <header className="fixed top-0 z-50 h-header w-full border-b border-border/50 bg-background/70 backdrop-blur-xl">
      <div className="mx-auto flex h-full max-w-7xl items-center justify-between px-6">
        <Link href="/welcome" className="flex items-center gap-2.5">
          <PinBadge />
          <span className="text-lg font-bold tracking-tight">Let It Map</span>
        </Link>

        <div className="flex items-center gap-6">
          <nav className="flex items-center gap-6">
            <Link
              href="/about"
              className="text-sm text-muted transition-colors hover:text-foreground"
            >
              About
            </Link>
            <Link href="/" className={buttonClass({ variant: "neutral", size: "sm" })}>
              Open the map
            </Link>
          </nav>
          {session ? <SignOutButton /> : <SignInButton />}
        </div>
      </div>
    </header>
  );
}
