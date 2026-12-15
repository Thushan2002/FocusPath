import { getSessionCookie } from "better-auth/cookies";
import { NextResponse, type NextRequest } from "next/server";
import { paths, publicPaths } from "@/config/routes";

/**
 * Optimistic check only (cookie present?). Real authorization happens in layouts and route
 * handlers, which validate the session against the database.
 */
export function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const hasSession = Boolean(getSessionCookie(req));
  const isPublic = publicPaths.some((p) => pathname === p || pathname.startsWith(`${p}/`));

  if (!hasSession && !isPublic && pathname !== "/") {
    const url = new URL(paths.login, req.url);
    // Keep the query string (e.g. /roadmap/generating?id=…); safeNext still validates it.
    url.searchParams.set("next", pathname + req.nextUrl.search);
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|icon.svg).*)"],
};
