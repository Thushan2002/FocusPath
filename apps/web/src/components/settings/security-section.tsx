"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { z } from "zod";
import { PasswordInput } from "@/components/auth/password-input";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Alert, Field, Input, Label } from "@/components/ui/field";
import { paths } from "@/config/routes";
import { endpoints, queryKeys } from "@/lib/api";
import type { AccountOverview } from "@/lib/api/contracts";
import { authActionErrorMessage } from "@/lib/auth/auth-errors";
import { authClient } from "@/lib/auth/auth-client";
import { getErrorMessage } from "@/lib/errors";
import { passwordStrength } from "@/lib/utils/password-strength";
import { SavedNote, SettingsSection } from "./settings-section";

export function SecuritySection({ account }: { account: AccountOverview }) {
  return (
    <SettingsSection id="security" title="Sign-in & security" description="Your email address and password.">
      <EmailRow account={account} />
      <div className="h-px bg-line" />
      {account.hasPassword ? <ChangePasswordForm /> : <SetPasswordForm />}
    </SettingsSection>
  );
}

const emailSchema = z.email();

function EmailRow({ account }: { account: AccountOverview }) {
  const [open, setOpen] = useState(false);
  const [newEmail, setNewEmail] = useState("");
  const [sent, setSent] = useState(false);
  const valid = emailSchema.safeParse(newEmail.trim()).success && newEmail.trim().toLowerCase() !== account.email;

  const change = useMutation({
    mutationFn: async () => {
      const { error } = await authClient.changeEmail({
        newEmail: newEmail.trim(),
        callbackURL: `${paths.settings}?email=changed`,
      });
      if (error) throw new Error(authActionErrorMessage(error));
    },
    onSuccess: () => setSent(true),
  });

  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex min-w-0 flex-col gap-0.5">
        <span className="text-sm font-semibold">Email</span>
        <span className="truncate text-[15px]">
          {account.email}{" "}
          {account.emailVerified && <span className="ml-1 rounded-full bg-primary-soft px-2 py-0.5 text-xs font-semibold text-primary-ink">Verified</span>}
        </span>
      </div>
      <Dialog
        open={open}
        onOpenChange={(o) => {
          setOpen(o);
          if (!o) {
            setNewEmail("");
            setSent(false);
            change.reset();
          }
        }}
      >
        <DialogTrigger asChild>
          <Button variant="outline">Change email</Button>
        </DialogTrigger>
        <DialogContent>
          <DialogTitle className="m-0 text-xl font-bold">Change your email</DialogTitle>
          {sent ? (
            <>
              <Alert tone="info">
                Check your inbox. We sent a link to <strong>{account.email}</strong> to approve the change; after that we&apos;ll ask you to confirm the new address.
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
                if (valid) change.mutate();
              }}
            >
              <DialogDescription className="m-0 text-[15px] leading-normal text-muted">
                For your security we confirm the change from your current address first, then verify the new one. Your email stays the same until both are done.
              </DialogDescription>
              <Field>
                <Label htmlFor="newEmail">New email</Label>
                <Input id="newEmail" type="email" autoComplete="email" value={newEmail} onChange={(e) => setNewEmail(e.target.value)} required />
              </Field>
              {change.isError && <Alert>{getErrorMessage(change.error)}</Alert>}
              <div className="flex justify-end gap-2">
                <DialogClose asChild>
                  <Button variant="outline">Cancel</Button>
                </DialogClose>
                <Button type="submit" disabled={!valid} loading={change.isPending}>
                  {change.isPending ? "Sending…" : "Send confirmation"}
                </Button>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function NewPasswordFields({ pw, setPw, confirm, setConfirm }: { pw: string; setPw: (v: string) => void; confirm: string; setConfirm: (v: string) => void }) {
  const strength = passwordStrength(pw);
  const mismatch = confirm.length > 0 && confirm !== pw;
  return (
    <>
      <Field>
        <Label htmlFor="newPw">New password</Label>
        <PasswordInput id="newPw" autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} minLength={8} maxLength={128} required aria-describedby="newPwHint" />
        <span id="newPwHint" className="text-[13px]" style={{ color: pw ? strength.color : undefined }}>
          {strength.label}
        </span>
      </Field>
      <Field>
        <Label htmlFor="confirmPw">Confirm new password</Label>
        <PasswordInput id="confirmPw" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} maxLength={128} required aria-invalid={mismatch} aria-describedby={mismatch ? "confirmPwHint" : undefined} />
        {mismatch && (
          <span id="confirmPwHint" className="text-[13px] text-warning-ink">
            Passwords don&apos;t match.
          </span>
        )}
      </Field>
    </>
  );
}

function ChangePasswordForm() {
  const [current, setCurrent] = useState("");
  const [pw, setPw] = useState("");
  const [confirm, setConfirm] = useState("");
  const [saved, setSaved] = useState(false);
  const ready = current.length > 0 && pw.length >= 8 && pw === confirm && pw !== current;

  const change = useMutation({
    mutationFn: async () => {
      const { error } = await authClient.changePassword({ currentPassword: current, newPassword: pw, revokeOtherSessions: true });
      if (error) throw new Error(authActionErrorMessage(error));
    },
    onSuccess: () => {
      setCurrent("");
      setPw("");
      setConfirm("");
      setSaved(true);
    },
  });

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (ready) change.mutate();
      }}
    >
      <span className="text-sm font-semibold">Change password</span>
      <Field>
        <Label htmlFor="currentPw">Current password</Label>
        <PasswordInput id="currentPw" autoComplete="current-password" value={current} onChange={(e) => { setCurrent(e.target.value); setSaved(false); }} maxLength={128} required />
      </Field>
      <NewPasswordFields pw={pw} setPw={setPw} confirm={confirm} setConfirm={setConfirm} />
      {change.isError && <Alert>{getErrorMessage(change.error)}</Alert>}
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={!ready} loading={change.isPending}>
          {change.isPending ? "Updating…" : "Update password"}
        </Button>
        {saved && <SavedNote>Password updated. Other devices were signed out.</SavedNote>}
      </div>
    </form>
  );
}

/** Google-only accounts: add an email+password login. */
function SetPasswordForm() {
  const qc = useQueryClient();
  const [pw, setPw] = useState("");
  const [confirm, setConfirm] = useState("");
  const ready = pw.length >= 8 && pw === confirm;

  const set = useMutation({
    mutationFn: () => endpoints.account.setPassword(pw),
    onSuccess: () => void qc.invalidateQueries({ queryKey: queryKeys.account }),
  });

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (ready) set.mutate();
      }}
    >
      <div className="flex flex-col gap-0.5">
        <span className="text-sm font-semibold">Set a password</span>
        <span className="text-sm text-muted">You sign in with Google. Add a password to also log in with your email.</span>
      </div>
      <NewPasswordFields pw={pw} setPw={setPw} confirm={confirm} setConfirm={setConfirm} />
      {set.isError && <Alert>{getErrorMessage(set.error)}</Alert>}
      <Button type="submit" className="self-start" disabled={!ready} loading={set.isPending}>
        {set.isPending ? "Saving…" : "Set password"}
      </Button>
    </form>
  );
}
