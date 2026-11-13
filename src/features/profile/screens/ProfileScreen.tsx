import { LogIn } from "lucide-react";
import { auth } from "@/lib/auth";
import { SignInButton, SignOutButton } from "@/features/auth";
import { Avatar } from "@/components/ui/Avatar";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { page } from "@/components/ui/tokens";

export async function ProfileScreen() {
  const session = await auth();
  const user = session?.user;

  return (
    <div className={`${page.container} ${page.narrow}`}>
      <h1 className="font-serif text-3xl tracking-tight">Profile</h1>

      {user ? (
        <Card className="mt-8">
          <div className="flex items-center gap-4">
            <Avatar name={user.name ?? null} image={user.image ?? null} size="lg" />
            <div className="min-w-0">
              <p className="truncate font-semibold">
                {user.name ?? "Anonymous"}
              </p>
              {user.email && (
                <p className="truncate text-sm text-muted">{user.email}</p>
              )}
            </div>
          </div>

          <div className="mt-6 border-t border-border pt-6">
            <SignOutButton />
          </div>
        </Card>
      ) : (
        <div className="mt-8">
          <EmptyState
            icon={LogIn}
            message="Sign in to see your profile"
            action={<SignInButton />}
          />
        </div>
      )}
    </div>
  );
}
