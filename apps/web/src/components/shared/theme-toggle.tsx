"use client";

import { MoonIcon, SunIcon } from "@/components/shared/icons";
import { useTheme } from "@/providers/theme-provider";
import { cn } from "@/lib/utils/cn";

/** One button that flips between light and dark. The icon shows the theme you'll switch to. */
export function ThemeToggle({ className }: { className?: string }) {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === "dark";
  const label = isDark ? "Switch to light theme" : "Switch to dark theme";

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={label}
      title={label}
      className={cn(
        "flex h-11 w-11 shrink-0 items-center justify-center rounded-md border border-line bg-surface text-ink-2 transition-colors hover:bg-bg hover:text-ink",
        className,
      )}
    >
      {isDark ? <SunIcon size={18} /> : <MoonIcon size={18} />}
    </button>
  );
}
