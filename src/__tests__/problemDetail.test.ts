import { describe, expect, it } from "vitest";
import { parseProblemDetail } from "../models/problem-detail.models";

describe("parseProblemDetail", () => {
  it("returns RFC 7807 ProblemDetail payload from axios error response", () => {
    const error = {
      response: {
        status: 403,
        data: {
          title: "Forbidden",
          status: 403,
          detail: "Access denied for role ROLE_PROCUREMENT",
          incidentId: "inc-123",
        },
      },
    };

    const parsed = parseProblemDetail(error);
    expect(parsed.status).toBe(403);
    expect(parsed.title).toBe("Forbidden");
    expect(parsed.detail).toBe("Access denied for role ROLE_PROCUREMENT");
    expect(parsed.incidentId).toBe("inc-123");
  });

  it("falls back to generic server communication error when response body is absent", () => {
    const parsed = parseProblemDetail({ message: "Network Error" });
    expect(parsed.status).toBe(500);
    expect(parsed.title).toBe("Network Error");
    expect(parsed.detail).toContain("Unable to process the request");
  });
});
