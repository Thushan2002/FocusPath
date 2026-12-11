import { toNextJsHandler } from "better-auth/next-js";
import { auth } from "@/server/auth/auth";
import { withRequestLogging } from "@/server/logging";

const handlers = toNextJsHandler((req: Request) => auth().handler(req));

export const GET = withRequestLogging(handlers.GET);
export const POST = withRequestLogging(handlers.POST);
