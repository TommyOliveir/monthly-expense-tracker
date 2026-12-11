import { describe, expect, it } from "vitest";
import { validatePhone } from "./validatePhone";

describe("validatePhone", () => {
  it.each(["0917 123 4567", "+63 917 123 4567", "(033) 320-1234"])(
    "should accept %j",
    (phone) => {
      expect(validatePhone(phone)).toBeUndefined();
    },
  );

  it("should ask for a missing number", () => {
    expect(validatePhone("")).toBe("Enter a phone number.");
  });

  it("should reject letters", () => {
    expect(validatePhone("call me")).toBe("Enter a number like 0917 123 4567.");
  });
});
