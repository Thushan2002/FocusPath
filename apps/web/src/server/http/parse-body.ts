import "server-only";
import type { z } from "zod";
import { badRequest, ERROR_MESSAGES } from "@/lib/errors";

/** Reads a JSON body and validates it. Throws 400 (`AppError` / `ZodError`) on bad input. */
export async function parseBody<S extends z.ZodType>(req: Request, schema: S): Promise<z.infer<S>> {
  let json: unknown;
  try {
    json = await req.json();
  } catch {
    throw badRequest(ERROR_MESSAGES.invalidJson);
  }
  return schema.parse(json);
}
