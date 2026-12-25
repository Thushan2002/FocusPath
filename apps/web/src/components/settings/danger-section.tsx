"use client";

import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { PasswordInput } from "@/components/auth/password-input";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Alert, Field, Input, Label } from "@/components/ui/field";
import type { AccountOverview } from "@/lib/api/contracts";
import { authActionErrorMessage } from "@/lib/auth/auth-errors";
import { authClient } from "@/lib/auth/auth-client";
import { getErrorMessage } from "@/lib/errors";
import { SettingsSection } from "./settings-section";

/**
 * Step 1 of account deletion: re-authenticate (password, if the account has one) and ask for
 * the confirmation email. Step 2 is the page that email links to (`/settings/delete/confirm`).
 */
export function DangerSection({ account }: { account: AccountOverview }) {
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [password, setPassword] = useState("");
  const [sent, setSent] = useState(false);
  const phrase = account.username ?? account.email;
  const ready = typed.trim().toLowerCase() === phrase.toLowerCase() && (!account.hasPassword || password.length > 0);

  const request = useMutation({
    mutationFn: async () => {
      const { error } = await authClient.deleteUser(account.hasPassword ? { password } : {});
      if (error) throw new Error(authActionErrorMessage(error));
    },
    onSuccess: () => {
      setSent(true);
      setPassword("");
    },
  });

  return (
    <SettingsSection id="danger" tone="danger" title="Delete account" description="Permanently erase your account and everything in it. This can't be undone.">
      <Dialog
        open={open}
        onOpenChange={(o) => {
          setOpen(o);
          if (!o) {
            setTyped("");
            setPassword("");
            setSent(false);
            request.reset();
          }
        }}
      >
        <DialogTrigger asChild>
          <Button variant="outline-warning" className="self-start">
            Delete my account…
          </Button>
        </DialogTrigger>
        <DialogContent>
          <DialogTitle className="m-0 text-xl font-bold">Delete your account?</DialogTitle>
          {sent ? (
            <>
              <Alert tone="info">
                We sent a confirmation link to <strong>{account.email}</strong>. It&apos;s valid for 1 hour. Your account is deleted only after you open it and confirm.
              </Alert>
              <DialogClose asChild>
                <Button className="self-end">Done</Button>
              </DialogClose>
            </>
          ) : (
            <form
              className="flex flex-col gap-4"
              onSubmit={(e) => {
                e.preventDefault();
                if (ready) request.mutate();
              }}
            >
              <DialogDescription asChild>
                <div className="flex flex-col gap-2 text-[15px] leading-normal text-muted">
                  <p className="m-0">This permanently deletes:</p>
                  <ul className="m-0 flex list-disc flex-col gap-1 pl-5">
                    <li>your profile, goals and roadmaps</li>
                    <li>progress, mastery, streaks and XP</li>
                    <li>quiz attempts, code submissions, explanations and tutor chats</li>
                  </ul>
                  <p className="m-0">Want a copy first? Use &ldquo;Download my data&rdquo; above.</p>
                </div>
              </DialogDescription>
              <Field>
                <Label htmlFor="deleteConfirm">
                  Type <strong className="font-mono">{phrase}</strong> to confirm
                </Label>
                <Input id="deleteConfirm" autoComplete="off" autoCapitalize="none" spellCheck={false} value={typed} onChange={(e) => setTyped(e.target.value)} />
              </Field>
              {account.hasPassword && (
                <Field>
                  <Label htmlFor="deletePw">Your password</Label>
                  <PasswordInput id="deletePw" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} maxLength={128} />
                </Field>
              )}
              {request.isError && <Alert>{getErrorMessage(request.error)}</Alert>}
              <div className="flex justify-end gap-2">
                <DialogClose asChild>
                  <Button variant="outline">Cancel</Button>
                </DialogClose>
                <Button type="submit" variant="outline-warning" disabled={!ready} loading={request.isPending}>
                  {request.isPending ? "Sending…" : "Email me a confirmation link"}
                </Button>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </SettingsSection>
  );
}
