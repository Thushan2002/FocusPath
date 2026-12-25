"use client";

import { useState } from "react";
import { GoogleIcon } from "@/components/shared/icons";
import { Button } from "@/components/ui/button";
import { paths } from "@/config/routes";
import { authClient } from "@/lib/auth/auth-client";

/**
 * Starts Google sign-in. Existing users go to `callbackURL`, accounts created by this
 * sign-in go to onboarding, and OAuth failures come back to `errorCallbackURL` with
 * `?error=<code>` (shown by the login and sign-up pages).
 */
export function GoogleButton({
  callbackURL,
  errorCallbackURL,
  onError,
}: {
  callbackURL: string;
  errorCallbackURL: string;
  onError: (message: string) => void;
}) {
  const [busy, setBusy] = useState(false);
  return (
    <Button
      variant="outline"
      className="h-[50px] rounded-lg text-[15px]"
      loading={busy}
      onClick={async () => {
        setBusy(true);
        const { error } = await authClient.signIn.social({
          provider: "google",
          callbackURL,
          newUserCallbackURL: paths.onboarding,
          errorCallbackURL,
        });
        // On success the browser is already navigating to Google; only failures return here.
        if (error) {
          setBusy(false);
          onError(
            error.status === 429
              ? "Too many attempts — wait a minute and try again."
              : "Couldn't start Google sign-in. Try again.",
          );
        }
      }}
    >
      {!busy && <GoogleIcon />}
      Continue with Google
    </Button>
  );
}
