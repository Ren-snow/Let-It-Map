"use client";

import { handleSignOut } from "@/server/api/actions/auth";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";

export function SignOutModal({ onClose }: { onClose: () => void }) {
  return (
    <ConfirmDialog
      title="Sign out"
      description="You can sign back in at any time."
      confirmLabel="Sign out"
      pendingLabel="Signing out..."
      cancelLabel="Stay"
      onConfirm={() => void handleSignOut()}
      onClose={onClose}
    />
  );
}
