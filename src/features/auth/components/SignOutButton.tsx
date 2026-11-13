"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { SignOutModal } from "./SignOutModal";

export function SignOutButton() {
  const [isAsking, setIsAsking] = useState(false);

  return (
    <>
      <Button type="button" variant="neutral" size="sm" onClick={() => setIsAsking(true)}>
        Sign Out
      </Button>
      {isAsking && <SignOutModal onClose={() => setIsAsking(false)} />}
    </>
  );
}
