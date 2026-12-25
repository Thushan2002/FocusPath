"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  DisplayNameSchema,
  normalizeUsername,
  USERNAME_COOLDOWN_DAYS,
  USERNAME_MAX,
} from "@focuspath/shared";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Alert, Field, Input, Label } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { useDebouncedValue } from "@/hooks/shared/use-debounced-value";
import { endpoints, queryKeys } from "@/lib/api";
import type { AccountOverview } from "@/lib/api/contracts";
import { authActionErrorMessage } from "@/lib/auth/auth-errors";
import { authClient } from "@/lib/auth/auth-client";
import { getErrorMessage } from "@/lib/errors";
import { formatDate, SavedNote, SettingsSection } from "./settings-section";

export function ProfileSection({ account }: { account: AccountOverview }) {
  return (
    <SettingsSection id="profile" title="Profile" description="How you appear in FocusPath.">
      <DisplayNameForm current={account.name} />
      <div className="h-px bg-line" />
      <UsernameForm account={account} />
    </SettingsSection>
  );
}

function DisplayNameForm({ current }: { current: string }) {
  const router = useRouter();
  const qc = useQueryClient();
  const [name, setName] = useState(current);
  const [saved, setSaved] = useState(false);
  const parsed = DisplayNameSchema.safeParse(name);

  const save = useMutation({
    mutationFn: async (value: string) => {
      const { error } = await authClient.updateUser({ name: value });
      if (error) throw new Error(authActionErrorMessage(error));
      return value;
    },
    onSuccess: (value) => {
      setName(value);
      setSaved(true);
      qc.setQueryData<AccountOverview>(queryKeys.account, (a) => (a ? { ...a, name: value } : a));
      router.refresh(); // the sidebar shows the name from the server session
    },
  });

  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        if (parsed.success) save.mutate(parsed.data);
      }}
    >
      <Field>
        <Label htmlFor="displayName">Display name</Label>
        <Input
          id="displayName"
          autoComplete="name"
          value={name}
          maxLength={60}
          onChange={(e) => {
            setName(e.target.value);
            setSaved(false);
          }}
          aria-invalid={!parsed.success}
        />
      </Field>
      {save.isError && <Alert>{getErrorMessage(save.error)}</Alert>}
      <div className="flex items-center gap-3">
        <Button type="submit" disabled={!parsed.success || parsed.data === current} loading={save.isPending}>
          {save.isPending ? "Saving…" : "Save name"}
        </Button>
        {saved && <SavedNote>Name updated</SavedNote>}
      </div>
    </form>
  );
}

function UsernameForm({ account }: { account: AccountOverview }) {
  const qc = useQueryClient();
  const [value, setValue] = useState(account.username ?? "");
  const [confirming, setConfirming] = useState(false);
  const [saved, setSaved] = useState(false);
  const locked = account.usernameLockedUntil;
  const candidate = normalizeUsername(value);
  const debounced = useDebouncedValue(candidate);
  const changed = candidate !== "" && candidate !== account.username;

  const availability = useQuery({
    queryKey: ["username-availability", debounced],
    queryFn: ({ signal }) => endpoints.account.usernameAvailability(debounced, signal),
    enabled: !locked && debounced !== "" && debounced !== account.username,
    staleTime: 30_000,
  });
  // Only trust a result for what's in the box now, not a stale debounce.
  const check = debounced === candidate ? availability.data : undefined;

  const save = useMutation({
    mutationFn: () => endpoints.account.changeUsername(candidate),
    onSuccess: (overview) => {
      qc.setQueryData(queryKeys.account, overview);
      setValue(overview.username ?? "");
      setConfirming(false);
      setSaved(true);
    },
    onError: () => setConfirming(false),
  });

  const hintId = "usernameHint";
  let hint: React.ReactNode = `3–${USERNAME_MAX} characters: letters, numbers and underscores. You can change it once every ${USERNAME_COOLDOWN_DAYS} days.`;
  let invalid = false;
  if (locked) {
    hint = `You can change your username again on ${formatDate(locked)}.`;
  } else if (changed && check) {
    if (check.reason) {
      hint = check.reason;
      invalid = true;
    } else if (!check.available) {
      hint = "That username is taken.";
      invalid = true;
    } else {
      hint = <span className="text-primary-ink">@{check.username} is available.</span>;
    }
  } else if (changed && availability.isFetching) {
    hint = (
      <span className="inline-flex items-center gap-1.5">
        <Spinner size="xs" />
        Checking…
      </span>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <Field>
        <Label htmlFor="username">Username</Label>
        <div className="relative">
          <span aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-[15px] text-muted">
            @
          </span>
          <Input
            id="username"
            value={value}
            disabled={Boolean(locked)}
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            maxLength={USERNAME_MAX}
            placeholder="pick a username"
            className="pl-8 disabled:opacity-70"
            onChange={(e) => {
              setValue(e.target.value);
              setSaved(false);
              save.reset();
            }}
            aria-describedby={hintId}
            aria-invalid={invalid}
          />
        </div>
        <span id={hintId} className="text-[13px] text-muted" aria-live="polite">
          {hint}
        </span>
      </Field>
      {save.isError && <Alert>{getErrorMessage(save.error)}</Alert>}
      {!locked && (
        <div className="flex items-center gap-3">
          <Button disabled={!changed || !check?.available || save.isPending} onClick={() => setConfirming(true)}>
            {account.username ? "Change username" : "Set username"}
          </Button>
          {saved && <SavedNote>Username saved</SavedNote>}
        </div>
      )}

      <Dialog open={confirming} onOpenChange={setConfirming}>
        <DialogContent>
          <DialogTitle className="m-0 text-xl font-bold">Use @{candidate}?</DialogTitle>
          <DialogDescription className="m-0 text-[15px] leading-normal text-muted">
            After this you won&apos;t be able to change your username for {USERNAME_COOLDOWN_DAYS} days.
          </DialogDescription>
          <div className="flex justify-end gap-2">
            <DialogClose asChild>
              <Button variant="outline">Cancel</Button>
            </DialogClose>
            <Button onClick={() => save.mutate()} loading={save.isPending}>
              {save.isPending ? "Saving…" : "Confirm"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
