import { describe, expect, it } from "vitest";
import { hasFeatureCapacity, isPaidFeatured, paidFeaturedWhere, PAYHIP } from "@/lib/founder-services";

const date = (day: number) => new Date(Date.UTC(2026, 11, day));
const interval = (a: number, b: number) => ({ featuredFrom: date(a), featuredUntil: date(b) });

describe("paid founder services", () => {
  it("uses inclusive start and exclusive end", () => {
    expect(isPaidFeatured(interval(1, 8), date(1))).toBe(true);
    expect(isPaidFeatured(interval(1, 8), date(8))).toBe(false);
    expect(isPaidFeatured({ featuredFrom: null, featuredUntil: null }, date(1))).toBe(false);
    expect(paidFeaturedWhere(date(1))).toEqual({ featuredFrom: { lte: date(1) }, featuredUntil: { gt: date(1) } });
  });
  it("blocks a fourth overlapping reservation, including future starts", () => {
    expect(hasFeatureCapacity([interval(1, 8), interval(2, 9), interval(3, 10)], date(1), date(8))).toBe(false);
    expect(hasFeatureCapacity([interval(1, 8), interval(2, 9), interval(8, 15)], date(1), date(8))).toBe(true);
    expect(hasFeatureCapacity([interval(1, 4), interval(4, 8), interval(1, 8)], date(1), date(8))).toBe(true);
  });
  it("keeps the three product links together", () => {
    expect([PAYHIP.priorityReview, PAYHIP.featuredWeek, PAYHIP.launchBundle]).toEqual([
      "https://payhip.com/b/7Jv9d", "https://payhip.com/b/Dp8F2", "https://payhip.com/b/g5MGy",
    ]);
  });
});
