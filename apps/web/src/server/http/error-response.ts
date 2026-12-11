import "server-only";
import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { AiServiceError } from "@focuspath/shared/ai-client";
import { AppError, ERROR_MESSAGES } from "@/lib/errors";
import { logger } from "@/lib/logger";

/** Single place that translates thrown values into HTTP responses. Unknown errors never leak details. */
export function errorResponse(err: unknown, context?: { method?: string; path?: string }) {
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
    logger.error("AI service request failed", { ...context, status: err.status, err });
    return NextResponse.json(
      { error: ERROR_MESSAGES.aiUnavailable },
      { status: err.status === 429 ? 429 : 503 },
    );
  }
  logger.error("Unhandled route error", { ...context, err });
  return NextResponse.json({ error: ERROR_MESSAGES.generic }, { status: 500 });
}
