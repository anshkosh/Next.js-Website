import { describe, expect, it } from "vitest";
import { hasSocialTerms, SOCIAL_TERMS_VERSION } from "@/lib/social-consent";

describe("social registration Terms confirmation", () => {
  it("accepts only the current Terms version", () => {
    expect(hasSocialTerms(SOCIAL_TERMS_VERSION)).toBe(true);
    for (const value of [undefined, null, "", "2026-11"]) expect(hasSocialTerms(value)).toBe(false);
  });
});
