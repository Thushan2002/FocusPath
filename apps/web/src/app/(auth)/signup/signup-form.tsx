"use client";

import Link from "next/link";
import { useState } from "react";
import { OrDivider } from "@/components/auth/auth-shell";
import { GoogleButton } from "@/components/auth/google-button";
import { PasswordInput } from "@/components/auth/password-input";
import { Button } from "@/components/ui/button";
import { Alert, Field, Input, Label } from "@/components/ui/field";
import { paths } from "@/config/routes";
import { authClient } from "@/lib/auth/auth-client";
import { passwordStrength } from "@/lib/utils/password-strength";

export function SignUpForm({ google, redirectError }: { google: boolean; redirectError: string | null }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [agree, setAgree] = useState(false);
  const [error, setError] = useState<string | null>(redirectError);
  const [busy, setBusy] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const strength = passwordStrength(pw);
  const ok = agree && pw.length >= 8 && name.trim().length > 0 && email.includes("@");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!ok) return;
    setBusy(true);
    setError(null);
    const { error } = await authClient.signUp.email({
      name: name.trim(),
      email: email.trim(),
      password: pw,
      // The confirmation link signs the user in and lands on /login, which forwards to "/",
      // which sends a new account to onboarding.
      callbackURL: paths.login,
    });
    setBusy(false);
    if (error) {
      // An already-registered email is not an error here: the server answers exactly as it
      // does for a new account (and emails the real owner), so nothing reveals who has one.
      setError(error.status === 429 ? "Too many attempts — wait a minute and try again." : (error.message ?? "Could not create your account."));
      return;
    }
    setSentTo(email.trim());
  }

  if (sentTo) {
    return (
      <div className="flex flex-col gap-5">
        <div className="flex flex-col gap-1.5">
          <h2 className="m-0 text-[28px] font-bold tracking-[-0.01em]">Check your inbox</h2>
          <p className="m-0 text-[15px] text-muted">
            We&apos;ve sent a link to <strong className="text-ink-2">{sentTo}</strong>. Open it to confirm your email and start
            setting up your path.
          </p>
        </div>
        <Alert tone="info">The link is valid for 24 hours. Can&apos;t find it? Check your spam folder.</Alert>
        <p className="m-0 text-center text-sm text-muted">
          Already confirmed?{" "}
          <Link href={paths.login} className="font-semibold">
            Log in
          </Link>
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-5" noValidate>
      <div className="flex flex-col gap-1.5">
        <h2 className="m-0 text-[28px] font-bold tracking-[-0.01em]">Create your account</h2>
        <p className="m-0 text-[15px] text-muted">Free to start. Takes under a minute.</p>
      </div>
      {error && <Alert>{error}</Alert>}
      {google && (
        <>
          <GoogleButton callbackURL={paths.home} errorCallbackURL={paths.signup} onError={setError} />
          <OrDivider />
        </>
      )}
      <Field>
        <Label htmlFor="name">Full name</Label>
        <Input id="name" autoComplete="name" placeholder="Your name" value={name} onChange={(e) => setName(e.target.value)} required />
      </Field>
      <Field>
        <Label htmlFor="email">Email</Label>
        <Input id="email" type="email" autoComplete="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} required />
      </Field>
      <Field>
        <Label htmlFor="pw">Password</Label>
        <PasswordInput id="pw" autoComplete="new-password" placeholder="At least 8 characters" aria-describedby="pwHint" value={pw} onChange={(e) => setPw(e.target.value)} required minLength={8} maxLength={128} />
        <div className="mt-1 grid grid-cols-4 gap-1" aria-hidden="true">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-1 rounded-[2px]" style={{ background: i < strength.score ? strength.color : "var(--color-line)" }} />
          ))}
        </div>
        <span id="pwHint" className="text-[13px] text-muted" aria-live="polite">
          {strength.label}
        </span>
      </Field>
      <label className="flex cursor-pointer items-start gap-2.5 text-sm leading-normal text-ink-2">
        <input type="checkbox" checked={agree} onChange={() => setAgree((a) => !a)} className="mt-px h-5 w-5 flex-none accent-primary" />
        <span>
          I agree to the <a href="#terms">Terms</a> and <a href="#privacy">Privacy Policy</a>. My learning data stays private to me.
        </span>
      </label>
      <Button type="submit" size="lg" variant={ok ? "primary" : "muted"} disabled={!ok} loading={busy} className="font-bold">
        {busy ? "Creating account…" : "Create account"}
      </Button>
      <p className="m-0 text-center text-sm text-muted">
        Already have an account?{" "}
        <Link href={paths.login} className="font-semibold">
          Log in
        </Link>
      </p>
    </form>
  );
}
