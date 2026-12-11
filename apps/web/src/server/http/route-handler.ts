import "server-only";
import { NextResponse } from "next/server";
import { ERROR_MESSAGES } from "@/lib/errors";
import { auth } from "@/server/auth/auth";
import { setRequestUser, withRequestLogging } from "@/server/logging";
import { errorResponse } from "./error-response";

/** The authenticated caller, resolved once per request by `route()`. */
export interface RouteUser {
  id: string;
  name: string;
}

export interface RouteContext<P> {
  req: Request;
  /** Shorthand for `user.id`. Every handler must scope its queries to it. */
  userId: string;
  user: RouteUser;
  params: P;
}

export type RouteHandler<P> = (ctx: RouteContext<P>) => Promise<unknown>;

/**
 * Wraps a route handler (decorator): request logging + request id, resolves the session (401 if
 * none), serialises the result as JSON and maps thrown errors to responses via `errorResponse`.
 * Handlers stay thin — parse input, call the DAL, return a plain object.
 */
export function route<P = Record<string, string>>(handler: RouteHandler<P>) {
  return withRequestLogging(async (req: Request, segment: { params: Promise<P> }) => {
    try {
      const session = await auth().api.getSession({ headers: req.headers });
      if (!session) {
        return NextResponse.json({ error: ERROR_MESSAGES.notSignedIn }, { status: 401 });
      }
      const user = { id: session.user.id, name: session.user.name };
      setRequestUser(user.id);
      const result = await handler({ req, userId: user.id, user, params: await segment.params });
      if (result instanceof Response) return result;
      return NextResponse.json(result ?? { ok: true });
    } catch (err) {
      return errorResponse(err);
    }
  });
}
