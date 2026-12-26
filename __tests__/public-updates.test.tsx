import { expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import UpdatesSection from "../components/startup/UpdatesSection";
import DiscussionSection from "../components/startup/DiscussionSection";
import { updatesPageHref } from "../lib/public-updates";

vi.mock("next/image", () => ({ default: () => null }));
vi.mock("@/app/actions/comment.actions", () => ({ submitComment: vi.fn(), fetchApprovedComments: vi.fn(), getCommentAvailability: vi.fn() }));

it("pages the update timeline with stable numbering and preserves the journal page", () => {
  const updates = Array.from({ length: 3 }, (_, index) => ({ id: `update-${index}`, title: `Progress ${index}`, body: "A public update", imageUrl: null, createdAt: "2026-10-01T12:00:00Z" }));
  const html = renderToStaticMarkup(<UpdatesSection updates={updates} totalCount={8} page={2} slug="fixture" journalPage={3} />);
  expect(html).toContain("Update #5"); expect(html).toContain("Update #3");
  expect(html).toContain("Page 2 of 3");
  expect(html).toContain('href="/startups/fixture?journalPage=3#section-updates"');
  expect(html).toContain('href="/startups/fixture?updatesPage=3&amp;journalPage=3#section-updates"');
  expect(html).not.toContain("Show 5 More");
});
it("renders an honest empty state without pagination", () => {
  const html = renderToStaticMarkup(<UpdatesSection updates={[]} totalCount={0} page={1} slug="fixture" journalPage={1} />);
  expect(html).toContain("No updates yet.");
  expect(html).not.toContain('aria-label="Founder update pages"');
});
it("omits default paging parameters", () => expect(updatesPageHref("fixture", 1)).toBe("/startups/fixture#section-updates"));
it.each(["UTC", "America/Denver", "Asia/Kolkata"])("shows India dates when the host runs in %s", timeZone => {
  const original = process.env.TZ;
  process.env.TZ = timeZone;
  try {
    const createdAt = "2025-10-20T05:13:31.252Z";
    const update = { id: "u", title: "Progress", body: "Body", imageUrl: null, createdAt };
    expect(renderToStaticMarkup(<UpdatesSection updates={[update]} totalCount={1} page={1} slug="fixture" journalPage={1} />)).toContain("20 Oct 2025");
    const comment = { id: "c", authorName: "Kosh", body: "Question", createdAt, updatedAt: createdAt, canManage: false, reply: null, repliedAt: null, repliedBy: null };
    expect(renderToStaticMarkup(<DiscussionSection startupId="s" initialComments={[comment]} initialNextCursor={null} totalApprovedCount={1} initialPendingComments={[]} initialAvailability={{ allowed: true, available: true, retryAfterSeconds: 1, message: "" }} />)).toContain("20 Oct 2025");
  } finally {
    if (original === undefined) delete process.env.TZ; else process.env.TZ = original;
  }
});
