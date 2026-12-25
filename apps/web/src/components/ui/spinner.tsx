import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils/cn";

const spinnerVariants = cva(
  // Slower, not stopped, under reduced motion: a frozen spinner reads as "hung".
  "inline-block flex-none animate-spin motion-reduce:animate-[spin_1.6s_linear_infinite]",
  {
    variants: {
      size: {
        /** Follows the surrounding font size, so it matches button and body text. */
        inherit: "size-[1em]",
        xs: "size-3",
        sm: "size-3.5",
        md: "size-4",
        lg: "size-5",
        xl: "size-8",
      },
    },
    defaultVariants: { size: "inherit" },
  },
);

export interface SpinnerProps
  extends Omit<React.SVGProps<SVGSVGElement>, "children">,
    VariantProps<typeof spinnerVariants> {
  /**
   * Announced to screen readers. Leave it out when nearby text already says what is happening
   * (a button that reads "Saving…"): the spinner is then hidden from assistive technology.
   */
  label?: string;
}

/**
 * Inline busy indicator for short waits inside a control: buttons, inputs, small panels.
 * For a page or region whose content is loading, use `Skeleton` instead.
 * Draws in `currentColor`, so it takes the colour of the text around it.
 */
export function Spinner({ size, label, className, ...props }: SpinnerProps) {
  const svg = (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      focusable="false"
      className={cn(spinnerVariants({ size }), className)}
      {...props}
    >
      <circle cx="12" cy="12" r="9.5" stroke="currentColor" strokeWidth="3" className="opacity-25" />
      <path
        d="M21.5 12a9.5 9.5 0 0 0-9.5-9.5"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </svg>
  );
  if (!label) return svg;
  return (
    <span role="status" className="inline-flex items-center">
      {svg}
      <span className="sr-only">{label}</span>
    </span>
  );
}
