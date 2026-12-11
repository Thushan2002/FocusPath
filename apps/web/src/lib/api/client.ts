import { paths } from "@/config/routes";
import { ApiError, ERROR_MESSAGES } from "@/lib/errors";

export type ApiInit = RequestInit & { json?: unknown };

/**
 * Browser-side transport for /api/v1. Knows about HTTP, JSON and the 401 → login redirect —
 * nothing about individual endpoints (those live in `endpoints.ts`).
 */
export async function apiFetch<T>(path: string, init?: ApiInit): Promise<T> {
  const { json, ...rest } = init ?? {};
  const res = await fetch(`/api/v1${path}`, {
    ...rest,
    headers: {
      ...(json !== undefined ? { "content-type": "application/json" } : {}),
      ...rest.headers,
    },
    body: json !== undefined ? JSON.stringify(json) : rest.body,
  });
  if (res.status === 401) {
    window.location.href = `${paths.login}?next=${encodeURIComponent(window.location.pathname)}`;
    throw new ApiError(401, ERROR_MESSAGES.notSignedIn);
  }
  const body = (await res.json().catch(() => ({}))) as { error?: string } & Record<string, unknown>;
  if (!res.ok) {
    const { error, ...details } = body;
    throw new ApiError(res.status, error ?? ERROR_MESSAGES.generic, details);
  }
  return body as T;
}
