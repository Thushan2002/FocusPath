"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/field";
import { paths } from "@/config/routes";
import { authActionErrorMessage } from "@/lib/auth/auth-errors";
import { authClient } from "@/lib/auth/auth-client";

export function ConfirmDelete({ token, email }: { token: string | null; email: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(token ? null : authActionErrorMessage({ code: "INVALID_TOKEN" }));

  async function confirm() {
    if (!token) return;
    setBusy(true);
    setError(null);
    const { error } = await authClient.deleteUser({ token });
    if (error) {
      setBusy(false);
      setError(authActionErrorMessage(error));
      return;
    }
    router.replace(`${paths.login}?deleted=1`);
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-5">
      <h2 className="m-0 text-[28px] font-bold tracking-[-0.01em]">Delete your account</h2>
      <p className="m-0 text-[15px] leading-normal text-muted">
        You&apos;re signed in as <strong className="text-ink">{email}</strong>. Deleting permanently erases your roadmap, progress, submissions and tutor history. This can&apos;t be undone.
      </p>
      {error && <Alert>{error}</Alert>}
      {token && (
        <Button size="lg" variant="outline-warning" disabled={busy} onClick={confirm} className="font-bold">
          {busy ? "Deleting…" : "Permanently delete my account"}
        </Button>
      )}
      <Button asChild size="lg" variant="outline">
        <Link href={paths.settings}>Keep my account</Link>
      </Button>
    </div>
  );
}
