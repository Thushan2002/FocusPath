import { AxiosError, AxiosHeaders, type AxiosResponse } from "axios";
import { describe, expect, it } from "vitest";
import { ApiError, ERROR_MESSAGES } from "@/lib/errors";
import { toApiError } from "./client";

function responseError(status: number, data: unknown) {
  const config = { headers: new AxiosHeaders() };
  const response = { status, data, statusText: "", headers: {}, config } as AxiosResponse;
  return new AxiosError("Request failed", "ERR_BAD_RESPONSE", config, null, response);
}

describe("toApiError", () => {
  it("uses the server's error message and keeps extra fields as details", () => {
    const e = toApiError(responseError(429, { error: "Slow down", retryAfter: 12 }));
    expect(e).toBeInstanceOf(ApiError);
    expect(e.status).toBe(429);
    expect(e.message).toBe("Slow down");
    expect(e.details).toEqual({ retryAfter: 12 });
  });

  it("falls back to generic copy when the body has no error", () => {
    expect(toApiError(responseError(500, "")).message).toBe(ERROR_MESSAGES.generic);
  });

  it("maps timeouts and network failures", () => {
    expect(toApiError(new AxiosError("timeout", AxiosError.ECONNABORTED)).status).toBe(408);
    const net = toApiError(new AxiosError("Network Error", AxiosError.ERR_NETWORK));
    expect(net.status).toBe(0);
    expect(net.message).toBe(ERROR_MESSAGES.network);
  });

  it("passes ApiError through unchanged", () => {
    const original = new ApiError(404, "Gone");
    expect(toApiError(original)).toBe(original);
  });
});
