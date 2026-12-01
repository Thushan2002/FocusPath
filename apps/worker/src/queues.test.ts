import { UnrecoverableError } from "bullmq";
import { describe, expect, it } from "vitest";
import { isFinalRoadmapFailure } from "./queues";

describe("isFinalRoadmapFailure", () => {
  it("recognizes unrecoverable errors before the retry limit", () => {
    expect(
      isFinalRoadmapFailure(
        { attemptsMade: 1, opts: { attempts: 3 } },
        new UnrecoverableError("Gemini rejected the request"),
      ),
    ).toBe(true);
  });

  it("waits for the retry limit for recoverable errors", () => {
    const error = new Error("temporary failure");

    expect(isFinalRoadmapFailure({ attemptsMade: 1, opts: { attempts: 3 } }, error)).toBe(false);
    expect(isFinalRoadmapFailure({ attemptsMade: 3, opts: { attempts: 3 } }, error)).toBe(true);
  });
});
