import axios, { AxiosError, type AxiosRequestConfig } from "axios";
import { paths } from "@/config/routes";
import { ApiError, ERROR_MESSAGES } from "@/lib/errors";

/** Server error body shape (see `server/http/error-response.ts`). */
interface ErrorBody {
  error?: string;
  [key: string]: unknown;
}

/**
 * Browser-side transport for /api/v1: one configured axios instance. Knows about HTTP, JSON and
 * the 401 → login redirect — nothing about individual endpoints (those live in `endpoints.ts`).
 */
export const httpClient = axios.create({
  baseURL: "/api/v1",
  // AI-backed endpoints (roadmap, quiz generation, tutor) can legitimately take a while.
  timeout: 60_000,
  headers: { Accept: "application/json" },
});

httpClient.interceptors.response.use(
  (res) => res,
  (err: unknown) => {
    const apiError = toApiError(err);
    if (apiError.status === 401 && typeof window !== "undefined") {
      window.location.href = `${paths.login}?next=${encodeURIComponent(window.location.pathname)}`;
    }
    return Promise.reject(apiError);
  },
);

/** Normalises every axios failure into an `ApiError` so callers handle one error type. */
export function toApiError(err: unknown): ApiError {
  if (err instanceof ApiError) return err;
  if (axios.isAxiosError<ErrorBody>(err)) {
    if (err.response) {
      const data = err.response.data;
      // Non-JSON bodies (e.g. an HTML page from a proxy) carry no usable details.
      const { error, ...details }: ErrorBody = data && typeof data === "object" ? data : {};
      const fallback =
        err.response.status === 401 ? ERROR_MESSAGES.notSignedIn : ERROR_MESSAGES.generic;
      return new ApiError(err.response.status, error ?? fallback, details);
    }
    if (err.code === AxiosError.ECONNABORTED || err.code === AxiosError.ETIMEDOUT) {
      return new ApiError(408, ERROR_MESSAGES.timeout);
    }
    return new ApiError(0, ERROR_MESSAGES.network);
  }
  return new ApiError(0, ERROR_MESSAGES.generic);
}

export type RequestOptions = Omit<AxiosRequestConfig, "url" | "method" | "data">;

/** Thin typed helpers that unwrap `response.data`. */
export const api = {
  get: <T>(url: string, options?: RequestOptions) =>
    httpClient.get<T>(url, options).then((r) => r.data),
  post: <T = unknown>(url: string, body?: unknown, options?: RequestOptions) =>
    httpClient.post<T>(url, body, options).then((r) => r.data),
  patch: <T = unknown>(url: string, body?: unknown, options?: RequestOptions) =>
    httpClient.patch<T>(url, body, options).then((r) => r.data),
  put: <T = unknown>(url: string, body?: unknown, options?: RequestOptions) =>
    httpClient.put<T>(url, body, options).then((r) => r.data),
  delete: <T = unknown>(url: string, options?: RequestOptions) =>
    httpClient.delete<T>(url, options).then((r) => r.data),
};

/**
 * Options for a request that must survive page unload. XHR can't do that, so it is sent with
 * axios's fetch adapter and `keepalive`.
 */
export const keepAlive: RequestOptions = { adapter: "fetch", fetchOptions: { keepalive: true } };
