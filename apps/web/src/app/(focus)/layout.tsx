import { requireUser } from "@/server/auth/session";

export default async function FocusLayout({ children }: { children: React.ReactNode }) {
  await requireUser();
  return <>{children}</>;
}
