import { describe, expect, it } from "vitest";
import { formatFileSize, getFileProblem } from "./attachmentRules";

function makeFile(name: string, type: string, sizeBytes: number) {
  const file = new File(["x"], name, { type });
  Object.defineProperty(file, "size", { value: sizeBytes });
  return file;
}

describe("getFileProblem", () => {
  it("should accept a photo within the limit", () => {
    expect(
      getFileProblem(makeFile("unit.jpg", "image/jpeg", 2e6), "PROPERTY_PHOTO"),
    ).toBeNull();
  });

  it("should reject a PDF as a photo", () => {
    expect(
      getFileProblem(
        makeFile("lease.pdf", "application/pdf", 1e5),
        "PROPERTY_PHOTO",
      ),
    ).toMatch("isn't a supported file type");
  });

  it("should reject a photo over 10 MB", () => {
    expect(
      getFileProblem(
        makeFile("big.jpg", "image/jpeg", 11 * 1024 * 1024),
        "PROPERTY_PHOTO",
      ),
    ).toMatch("larger than 10 MB");
  });
});

describe("formatFileSize", () => {
  it("should show KB below 1 MB and MB above", () => {
    expect(formatFileSize(300)).toBe("1 KB");
    expect(formatFileSize(512 * 1024)).toBe("512 KB");
    expect(formatFileSize(2.5 * 1024 * 1024)).toBe("2.5 MB");
  });
});
