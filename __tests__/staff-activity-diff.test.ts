import { expect, it } from "vitest";
import { staffActivityDiff } from "@/lib/staff-activity-diff";
import { validStaffRemovalReason } from "@/lib/removal-reason";

it("renders category names and readable field labels", () => {
  const diff = staffActivityDiff({ categoryId: { from: "a", to: "b" }, prototypeStatus: { from: "", to: "Launched" } }, new Map([["a", "IT Services"], ["b", "SaaS/B2B"]]));
  expect(diff).toContain("Category: IT Services \u2192 SaaS/B2B");
  expect(diff).toContain("Build status: Empty \u2192 Launched");
});
it("requires a meaningful-length removal reason", () => {
  expect(validStaffRemovalReason("Valid reason")).toBe(false);
  expect(validStaffRemovalReason("Duplicate story submitted")).toBe(true);
  expect(validStaffRemovalReason("word ".repeat(101))).toBe(false);
});
