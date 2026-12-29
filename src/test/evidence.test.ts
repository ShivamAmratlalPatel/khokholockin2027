import { describe, expect, it } from "vitest";
import { EVIDENCE_MAX_BYTES, evidenceExtension, validateEvidenceFile } from "@/lib/evidence";

const photo = (type: string, size = 1000) => ({
  name: `proof.${evidenceExtension({ name: "proof", type, size }) ?? "bin"}`,
  type,
  size,
});

describe("activity evidence photos", () => {
  it("accepts common phone and browser image formats", () => {
    for (const type of ["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif"]) {
      expect(validateEvidenceFile(photo(type))).toBeNull();
    }
  });

  it("rejects non-images, empty files and photos over 10 MB", () => {
    expect(validateEvidenceFile(photo("application/pdf"))).toBe(
      "Choose a JPG, PNG, WebP or HEIC image.",
    );
    expect(validateEvidenceFile(photo("image/png", 0))).toBe(
      "That image is empty. Choose another photo.",
    );
    expect(validateEvidenceFile(photo("image/jpeg", EVIDENCE_MAX_BYTES + 1))).toBe(
      "Keep each evidence photo under 10 MB.",
    );
  });
});
