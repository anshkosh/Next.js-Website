import { describe, expect, it } from "vitest";
import { analyticsAllowed } from "../lib/analytics-choice";
import { submitCommentSchema } from "../lib/validators/comment.schema";

describe("analytics choices", () => {
  it("requires opt-in and respects tracking signals", () => {
    expect(analyticsAllowed(undefined)).toBe(false);
    expect(analyticsAllowed("off")).toBe(false);
    expect(analyticsAllowed("on")).toBe(true);
    expect(analyticsAllowed("on", "1")).toBe(false);
    expect(analyticsAllowed("on", null, true)).toBe(false);
  });
});
describe("comment age confirmation", () => {
  const input = { startupId: "cmvddwy1h0000zgy2oi9d66n3", authorName: "Tester", authorEmail: "tester@example.test", body: "Useful feedback", turnstileToken: "valid" };
  it("requires explicit confirmation", () => {
    expect(submitCommentSchema.safeParse(input).success).toBe(false);
    expect(submitCommentSchema.safeParse({ ...input, adultConfirmed: false }).success).toBe(false);
    expect(submitCommentSchema.safeParse({ ...input, adultConfirmed: true }).success).toBe(true);
  });
});
