import { describe, expect, it } from "vitest";
import { ApiError } from "@/shared/api/client";
import { getErrorMessage } from "./getErrorMessage";

describe("getErrorMessage", () => {
  it("should use the API's message for client errors", () => {
    expect(
      getErrorMessage(new ApiError(409, "That category already exists.")),
    ).toBe("That category already exists.");
  });

  it("should hide server internals behind a friendly message", () => {
    expect(
      getErrorMessage(new ApiError(500, "PrismaClientKnownRequestError")),
    ).toBe("The server had a problem. Please try again in a moment.");
  });

  it("should pass on what the API says is unavailable", () => {
    expect(
      getErrorMessage(
        new ApiError(
          503,
          "File storage isn't set up yet, so photos can't be uploaded.",
        ),
      ),
    ).toBe("File storage isn't set up yet, so photos can't be uploaded.");
  });

  it("should stay generic for a 503 without a message", () => {
    expect(getErrorMessage(new ApiError(503))).toBe(
      "The server had a problem. Please try again in a moment.",
    );
    expect(getErrorMessage(new ApiError(503, "Service Unavailable"))).toBe(
      "The server had a problem. Please try again in a moment.",
    );
  });

  it("should explain network failures", () => {
    expect(getErrorMessage(new TypeError("Failed to fetch"))).toBe(
      "Can't reach the server. Check your connection and try again.",
    );
  });

  it("should fall back for unknown values", () => {
    expect(getErrorMessage("boom")).toBe(
      "Something went wrong. Please try again.",
    );
  });
});
