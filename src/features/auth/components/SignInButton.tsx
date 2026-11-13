"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { SignInModal } from "./SignInModal";

export function SignInButton() {
  const [isAsking, setIsAsking] = useState(false);

  return (
    <>
      <Button type="button" variant="neutral" size="sm" onClick={() => setIsAsking(true)}>
        Sign In
      </Button>
      {isAsking && <SignInModal onClose={() => setIsAsking(false)} />}
    </>
  );
}
