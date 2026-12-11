import { redirect } from "next/navigation";
import { paths } from "@/config/routes";
import { getSessionUser } from "@/server/auth/session";
import { homePathFor } from "@/server/dal/profile";

export default async function Home() {
  const user = await getSessionUser();
  redirect(user ? await homePathFor(user.id) : paths.login);
}
