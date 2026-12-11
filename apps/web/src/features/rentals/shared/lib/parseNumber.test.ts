import { describe, expect, it } from "vitest";
import { parseWholeNumber, parseWholeNumberOrNull } from "./parseNumber";

describe("parseWholeNumber", () => {
  it("should accept a whole number in range", () => {
    expect(parseWholeNumber(" 5 ", 1, 28)).toEqual({ ok: true, value: 5 });
    expect(parseWholeNumber("-2", -10, 200)).toEqual({ ok: true, value: -2 });
  });

  it.each(["", "1.5", "two"])("should reject %j", (input) => {
    expect(parseWholeNumber(input, 0, 12)).toEqual({
      ok: false,
      error: "Enter a whole number.",
    });
  });

  it("should reject a number out of range", () => {
    expect(parseWholeNumber("29", 1, 28)).toEqual({
      ok: false,
      error: "Enter a number from 1 to 28.",
    });
  });
});

describe("parseWholeNumberOrNull", () => {
  it("should treat an empty field as not set", () => {
    expect(parseWholeNumberOrNull("  ", 0, 50)).toEqual({
      ok: true,
      value: null,
    });
  });

  it("should check a filled field like parseWholeNumber", () => {
    expect(parseWholeNumberOrNull("51", 0, 50)).toEqual({
      ok: false,
      error: "Enter a number from 0 to 50.",
    });
  });
});
