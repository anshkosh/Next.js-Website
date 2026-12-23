import { expect, it } from "vitest";
import { renderEmailTemplate } from "@/lib/email/templates";

it("uses first-upvote wording only for the first milestone", async () => {
  const first = await renderEmailTemplate("upvote_milestone", { startupName: "Example", slug: "example", milestone: 1 });
  expect(first).toContain("First upvote for Example.");
  expect(first).toContain("received its first upvote");
  expect(first).not.toContain("has reached");
  const later = await renderEmailTemplate("upvote_milestone", { startupName: "Example", slug: "example", milestone: 10 });
  expect(later).toContain("has reached");
});
