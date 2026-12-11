import { ProfileUpdateSchema } from "@focuspath/shared";
import { notFound } from "@/lib/errors";
import { getProfile, updateProfile } from "@/server/dal/profile";
import { parseBody, route } from "@/server/http";

export const GET = route(async ({ userId }) => {
  const p = await getProfile(userId);
  if (!p) throw notFound("No profile yet");
  return p;
});

export const PUT = route(async ({ req, userId }) => {
  const patch = await parseBody(req, ProfileUpdateSchema);
  return updateProfile(userId, patch);
});
