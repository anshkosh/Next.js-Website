import { describe, expect, it } from "vitest";
import { sortCategories } from "@/lib/category-label";
import { journalAdminOrder } from "@/lib/journal-admin-order";
import { publicJournalHtml } from "@/lib/journal-html";
import { freeReviewDays, freeReviewTiming } from "@/lib/review-timing";

describe("free review time", () => {
  it("reads new and older saved values, and never prints a raw or impossible one", () => {
    expect(freeReviewTiming("5")).toBe("within 5 working days");
    expect(freeReviewTiming("5 Days")).toBe("within 5 working days");
    expect(freeReviewTiming("1")).toBe("within 1 working day");
    for (const value of ["", "soon", "0", "61", "-3", null, undefined]) {
      expect(freeReviewDays(value)).toBeNull();
      expect(freeReviewTiming(value)).toBe("to be confirmed");
    }
  });
});

it("lists categories A to Z with Other last, without changing the input", () => {
  const input = [{ name: "Other" }, { name: "SaaS" }, { name: "AI" }, { name: "FinTech" }];
  expect(sortCategories(input).map(item => item.name)).toEqual(["AI", "FinTech", "SaaS", "Other"]);
  expect(input[0].name).toBe("Other");
});

it("orders admin journal posts: scheduled first, then newest by the date shown", () => {
  const day = (n: number) => new Date(Date.UTC(2026, 11, n));
  const row = (id: string, status: string, createdAt: Date, publishedAt: Date | null = null, scheduledAt: Date | null = null) => ({ id, status, createdAt, publishedAt, scheduledAt });
  expect(journalAdminOrder([
    row("old-post-created-late", "PUBLISHED", day(20), day(1)),
    row("draft", "DRAFT", day(10)),
    row("new-post-created-early", "PUBLISHED", day(2), day(15)),
    row("scheduled", "DRAFT", day(3), null, day(28)),
  ])).toEqual(["scheduled", "new-post-created-early", "draft", "old-post-created-late"]);
});

it("points the saved teardown closing line at the newsletter form and contact page, not comments", () => {
  const html = publicJournalHtml("<p><strong>Want a teardown like this every week?</strong> Subscribe to the Startup Forensics newsletter, or leave a comment telling us which startup we should investigate next.</p>");
  expect(html).toContain('href="#newsletter-signup"');
  expect(html).toContain('href="/contact"');
  expect(html).not.toContain("comment");
});
