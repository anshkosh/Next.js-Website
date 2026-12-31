import { expect, it } from "vitest";
import { analyticsAllowed } from "@/lib/analytics-choice";
import { submitCommentSchema } from "@/lib/validators/comment.schema";

it("allows analytics only after opt-in and respects browser privacy signals", () => {
  expect(analyticsAllowed(undefined)).toBe(false);
  expect(analyticsAllowed("off")).toBe(false);
  expect(analyticsAllowed("on")).toBe(true);
  expect(analyticsAllowed("on", "1")).toBe(false);
  expect(analyticsAllowed("on", null, true)).toBe(false);
});

it("requires affirmative age confirmation for comment submissions", () => {
  const input = { startupId: "cmvddwy1h0000zgy2oi9d66n3", authorName: "Visitor", authorEmail: "visitor@example.test", body: "Useful feedback", turnstileToken: "test" };
  expect(submitCommentSchema.safeParse(input).success).toBe(false);
  expect(submitCommentSchema.safeParse({ ...input, adultConfirmed: false }).success).toBe(false);
  expect(submitCommentSchema.safeParse({ ...input, adultConfirmed: true }).success).toBe(true);
});
