import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthShell } from "@/components/auth/auth-shell";
import { paths } from "@/config/routes";
import { getSessionUser } from "@/server/auth/session";
import { ConfirmDelete } from "./confirm-delete";

export const metadata: Metadata = { title: "Delete account", robots: { index: false } };

/**
 * Landing page of the deletion email. Opening it changes nothing: deletion happens only when the
 * signed-in owner presses the button, which POSTs the token (so link scanners are harmless).
 */
export default async function ConfirmDeletePage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  const user = await getSessionUser();
  if (!user) {
    const next = `${paths.deleteConfirm}${token ? `?token=${encodeURIComponent(token)}` : ""}`;
    redirect(`${paths.login}?next=${encodeURIComponent(next)}`);
  }
  return (
    <AuthShell
      panel={
        <h1 className="m-0 text-[clamp(30px,3.4vw,44px)] leading-[1.12] font-bold tracking-[-0.02em]">
          Sorry to see you go.
        </h1>
      }
    >
      <ConfirmDelete token={token ?? null} email={user.email} />
    </AuthShell>
  );
}
