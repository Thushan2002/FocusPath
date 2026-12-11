import { NotFoundView } from "@/components/errors";
import { paths } from "@/config/routes";

export default function FocusNotFound() {
  return (
    <main className="flex min-h-screen items-center px-4">
      <NotFoundView
        title="This topic isn't on your roadmap"
        description="It may have been replaced when your roadmap was regenerated."
        homeHref={paths.roadmap}
      />
    </main>
  );
}
