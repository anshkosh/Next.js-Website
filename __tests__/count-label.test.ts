import { expect, it } from "vitest";
import { countLabel } from "@/lib/count-label";

it("formats singular and plural counts", () => {
  expect([0, 1, 2].map(n => countLabel(n, "vote"))).toEqual(["0 votes", "1 vote", "2 votes"]);
  expect(countLabel(1, "activity point")).toBe("1 activity point");
});
