import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils/cn";

/** One titled settings card; `id` doubles as the in-page anchor (e.g. /settings#notifications). */
export function SettingsSection({
  id,
  title,
  description,
  tone = "default",
  children,
}: {
  id: string;
  title: string;
  description?: React.ReactNode;
  tone?: "default" | "danger";
  children: React.ReactNode;
}) {
  return (
    <Card
      id={id}
      aria-labelledby={`${id}-title`}
      className={cn("scroll-mt-6 gap-5", tone === "danger" && "border-warning")}
    >
      <header className="flex flex-col gap-1">
        <h2 id={`${id}-title`} className={cn("m-0 text-lg font-bold", tone === "danger" && "text-warning-ink")}>
          {title}
        </h2>
        {description && <p className="m-0 text-sm leading-normal text-muted">{description}</p>}
      </header>
      {children}
    </Card>
  );
}

/** Inline confirmation after a successful save, announced to screen readers. */
export function SavedNote({ children }: { children: React.ReactNode }) {
  return (
    <span role="status" className="text-sm font-medium text-primary-ink">
      {children}
    </span>
  );
}

/** Fixed locale and zone so server and client render the same text (and match API messages). */
export function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-US", { dateStyle: "long", timeZone: "UTC" });
}
