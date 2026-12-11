import { NotFoundView } from "@/components/errors";
import { paths } from "@/config/routes";

/** Rendered by `notFound()` (e.g. `loadByIdOr404`) inside the AppShell. */
export default function AppNotFound() {
  return (
    <NotFoundView
      title="We couldn't find that"
      description="This item doesn't exist, or it belongs to a different learner."
      homeHref={paths.today}
    />
  );
}
