import type { Metadata } from "next";
import { NotFoundView } from "@/components/errors";

export const metadata: Metadata = { title: "Not found" };

export default function NotFound() {
  return (
    <main className="flex min-h-screen items-center px-4">
      <NotFoundView />
    </main>
  );
}
