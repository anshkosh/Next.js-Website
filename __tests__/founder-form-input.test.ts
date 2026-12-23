// @vitest-environment node
import { describe, expect, it } from "vitest";
import { normalizeWebsite } from "@/lib/website-input";
import { LEGACY_STARTUP_STAGES, STARTUP_STAGES } from "@/lib/startup-stages";
import { createStartupSchema } from "@/lib/validators/startup.schema";

describe("founder form input", () => {
  it("normalizes bare websites and Google link wrappers", () => {
    expect(normalizeWebsite("example.com")).toBe("https://example.com");
    expect(normalizeWebsite("https://www.google.com/url?q=http%3A%2F%2Fexample.com&source=gmail")).toBe("http://example.com");
    expect(normalizeWebsite("")).toBe("");
  });
  it("accepts stored legacy stages while offering one current scale", () => {
    expect(STARTUP_STAGES).toHaveLength(5);
    for (const prototypeStatus of [...STARTUP_STAGES, ...LEGACY_STARTUP_STAGES]) {
      expect(createStartupSchema.shape.prototypeStatus.safeParse(prototypeStatus).success).toBe(true);
    }
  });
});
