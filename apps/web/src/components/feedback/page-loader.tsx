/** Accessible full-segment loading indicator, used by `loading.tsx` files. */
export function PageLoader({ label = "Loading…" }: { label?: string }) {
  return (
    <div role="status" aria-live="polite" className="flex flex-1 items-center justify-center py-24">
      <span
        aria-hidden="true"
        className="h-8 w-8 animate-spin rounded-full border-[3px] border-line border-t-primary"
      />
      <span className="sr-only">{label}</span>
    </div>
  );
}
