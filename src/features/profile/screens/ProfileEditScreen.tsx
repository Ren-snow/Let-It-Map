import { LogIn } from "lucide-react";
import { auth } from "@/lib/auth";
import { SignInButton } from "@/features/auth";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { page } from "@/components/ui/tokens";
import { AvatarEditor } from "../components/AvatarEditor";
import { EditProfileForm } from "../components/EditProfileForm";

/**
 * The session carries the current name and picture, because sessions are
 * stored in the database — so there is nothing to fetch here beyond who is
 * asking.
 */
export async function ProfileEditScreen() {
  const session = await auth();
  const user = session?.user;

  if (!user?.id) {
    return (
      <div className={`${page.container} ${page.narrow}`}>
        <h1 className="font-serif text-3xl tracking-tight">Edit Profile</h1>
        <div className="mt-8">
          <EmptyState
            icon={LogIn}
            message="Sign in to edit your profile"
            action={<SignInButton />}
          />
        </div>
      </div>
    );
  }

  return (
    <div className={`${page.container} ${page.narrow}`}>
      <h1 className="mb-8 font-serif text-3xl tracking-tight">Edit Profile</h1>

      {/* Its own card: the picture saves on choosing, the form on Save. */}
      <Card padding="lg" className="mb-6">
        <AvatarEditor name={user.name ?? null} image={user.image ?? null} />
      </Card>

      <EditProfileForm initialName={user.name ?? ""} />
    </div>
  );
}
