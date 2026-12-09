import { describe, expect, it } from "vitest";
import { parseAmount, parseAmountOrNull } from "./money";

describe("parseAmount", () => {
  it.each([
    ["12", 12],
    ["12.5", 12.5],
    ["  1,250.75 ", 1250.75],
    ["0.01", 0.01],
  ])("should accept %j", (input, expected) => {
    expect(parseAmount(input)).toEqual({ ok: true, value: expected });
  });

  it.each([
    ["", "Enter an amount."],
    ["   ", "Enter an amount."],
    ["abc", "Enter a valid number, like 12.50."],
    ["-5", "Enter a valid number, like 12.50."],
    ["1e3", "Enter a valid number, like 12.50."],
    ["12.345", "Use at most 2 decimal places."],
    ["0", "Amount must be greater than zero."],
    ["0.00", "Amount must be greater than zero."],
    ["10000000000", "That amount is too large."],
  ])("should reject %j", (input, error) => {
    expect(parseAmount(input)).toEqual({ ok: false, error });
  });
});

describe("parseAmountOrNull", () => {
  it("should treat an empty field as not set", () => {
    expect(parseAmountOrNull("  ")).toEqual({ ok: true, value: null });
  });

  it("should parse an amount like parseAmount", () => {
    expect(parseAmountOrNull("1,500")).toEqual({ ok: true, value: 1500 });
    expect(parseAmountOrNull("abc")).toEqual({
      ok: false,
      error: "Enter a valid number, like 12.50.",
    });
  });
});
