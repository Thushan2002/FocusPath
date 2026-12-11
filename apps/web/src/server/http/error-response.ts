import "server-only";
import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { AiServiceError } from "@focuspath/shared/ai-client";
import { AppError, ERROR_MESSAGES } from "@/lib/errors";
import { aiLogger, logError } from "@/server/logging";

/**
 * Single place that translates thrown values into HTTP responses. Unknown errors never leak
 * details to the client; they are logged (with request id, via the request context) instead.
 * Expected `AppError`s (4xx) are not logged here — the access log already records their status.
 */
export function errorResponse(err: unknown) {
  if (err instanceof AppError) {
    return NextResponse.json({ error: err.message, ...err.extra }, { status: err.status });
  }
  if (err instanceof ZodError) {
    return NextResponse.json(
      { error: ERROR_MESSAGES.invalidRequest, issues: err.issues },
      { status: 400 },
    );
  }
  if (err instanceof AiServiceError) {
    aiLogger.error({ err, status: err.status }, "AI service request failed");
    return NextResponse.json(
      { error: ERROR_MESSAGES.aiUnavailable },
      { status: err.status === 429 ? 429 : 503 },
    );
  }
  logError(err, "Unhandled route error");
  return NextResponse.json({ error: ERROR_MESSAGES.generic }, { status: 500 });
}
