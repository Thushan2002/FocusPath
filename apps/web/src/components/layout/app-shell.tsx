"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { FocusIcon, ProgressIcon, RoadmapIcon, SettingsIcon, TodayIcon } from "@/components/shared/icons";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { paths } from "@/config/routes";
import { authClient } from "@/lib/auth/auth-client";
import { cn } from "@/lib/utils/cn";
import { Logo } from "./logo";

const NAV = [
  { href: paths.today, label: "Today", Icon: TodayIcon },
  { href: paths.roadmap, label: "Roadmap", Icon: RoadmapIcon },
  { href: paths.focusHome, label: "Focus", Icon: FocusIcon },
  { href: paths.progress, label: "Progress", Icon: ProgressIcon },
  { href: paths.settings, label: "Settings", Icon: SettingsIcon },
];

/** Sidebar + content. Below ~800px the sidebar stacks above the content (as in the design). */
export function AppShell({ userName, username, children }: { userName: string; username: string | null; children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();

  async function signOut() {
    await authClient.signOut();
    router.push(paths.login);
    router.refresh();
  }

  return (
    <div className="flex min-h-screen flex-wrap bg-bg">
      <nav
        aria-label="Main"
        className="box-border flex max-w-full flex-[1_1_220px] flex-col gap-6 border-b border-line bg-surface px-4 py-6 min-[800px]:border-r min-[800px]:border-b-0"
      >
        <div className="flex items-center justify-between gap-3 px-2">
          <Logo theme="light" size={30} />
          <ThemeToggle />
        </div>
        <div className="flex flex-wrap gap-0.5 min-[800px]:flex-col">
          {NAV.map(({ href, label, Icon }) => {
            const active = pathname === href || pathname.startsWith(`${href}/`) || (href === "/progress" && pathname.startsWith("/results"));
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex h-11 items-center gap-3 rounded-md px-3 text-[15px] no-underline",
                  active ? "bg-primary-soft font-semibold text-primary-ink" : "font-medium text-ink-2 hover:bg-bg",
                )}
              >
                <Icon />
                {label}
              </Link>
            );
          })}
        </div>
        <div className="mt-auto hidden flex-col gap-1 px-2 text-sm min-[800px]:flex">
          <span className="truncate font-semibold">{userName}</span>
          {username && <span className="truncate text-[13px] text-muted">@{username}</span>}
          <button type="button" onClick={signOut} className="h-11 self-start text-left font-semibold text-primary-ink hover:underline">
            Log out
          </button>
        </div>
        <button type="button" onClick={signOut} className="h-11 self-start px-3 text-sm font-semibold text-primary-ink min-[800px]:hidden">
          Log out
        </button>
      </nav>
      <main className="box-border flex min-w-0 flex-[999_1_560px] flex-col gap-6 p-[clamp(16px,3vw,40px)]">{children}</main>
    </div>
  );
}
