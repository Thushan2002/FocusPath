import { PageLoader } from "@/components/feedback/page-loader";

export default function FocusLoading() {
  return (
    <main className="flex min-h-screen">
      <PageLoader label="Loading focus mode…" />
    </main>
  );
}
