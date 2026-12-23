import Image from "next/image";
import { cn } from "@/lib/utils/cn";
import logoDark from "@/assets/brand/logo-dark.png";
import logoLight from "@/assets/brand/logo-light.png";
import logoMark from "@/assets/brand/logo-mark.png";

/**
 * The surface the logo sits on, not the app's colour scheme:
 * - `light`: app surfaces (surface, bg). The wordmark uses `ink`, so it follows the theme.
 * - `dark`: always-dark backgrounds (panel). Light wordmark.
 */
export type LogoTheme = "light" | "dark";

/**
 * - `horizontal`: mark plus a live-text wordmark. Use it for headers, nav and compact spaces.
 * - `stacked`: the full brand lockup with the tagline. Use it for hero and brand panels at 80px or more.
 */
export type LogoLayout = "horizontal" | "stacked";

const BRAND_NAME = "FocusPath";
const BRAND_ALT = `${BRAND_NAME} — AI learning coach`;

const LOCKUP: Record<LogoTheme, typeof logoLight> = { light: logoLight, dark: logoDark };

const WORDMARK_TONE: Record<LogoTheme, string> = { light: "text-ink", dark: "text-white" };

interface LogoMarkProps {
  /** Rendered width and height in px. */
  size?: number;
  className?: string;
  /** Load eagerly. Set it when the mark is above the fold and is the LCP element. */
  priority?: boolean;
  /** Empty by default: the mark is decorative when a wordmark sits beside it. */
  alt?: string;
}

/** The icon on its own. It reads on both light and dark surfaces. */
export function LogoMark({ size = 32, className, priority, alt = "" }: LogoMarkProps) {
  return <Image src={logoMark} alt={alt} width={size} height={size} priority={priority} className={cn("shrink-0 select-none", className)} />;
}

interface LogoProps {
  theme?: LogoTheme;
  layout?: LogoLayout;
  /** `horizontal`: mark height in px; the wordmark scales with it. `stacked`: lockup height in px. */
  size?: number;
  className?: string;
  priority?: boolean;
}

export function Logo({ theme = "light", layout = "horizontal", size, className, priority }: LogoProps) {
  if (layout === "stacked") {
    const src = LOCKUP[theme];
    const height = size ?? 96;
    return (
      <Image
        src={src}
        alt={BRAND_ALT}
        height={height}
        width={Math.round((height * src.width) / src.height)}
        priority={priority}
        className={cn("select-none", className)}
      />
    );
  }

  const markSize = size ?? 32;
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <LogoMark size={markSize} priority={priority} />
      <span
        className={cn("leading-none font-bold tracking-[-0.02em]", WORDMARK_TONE[theme])}
        style={{ fontSize: Math.round(markSize * 0.56) }}
      >
        Focus<span className="text-brand">Path</span>
      </span>
    </span>
  );
}
