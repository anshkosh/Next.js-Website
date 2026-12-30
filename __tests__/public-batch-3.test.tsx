import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { rankSignals } from "../lib/startup-signals";
import { categoryDescription } from "../lib/category-description";
import CategoryPicker from "../components/category/CategoryPicker";
import LandingFeaturedOn from "../components/landing/LandingFeaturedOn";
import LandingHero from "../components/landing/LandingHero";
import UpvoteButton from "../components/upvote/UpvoteButton";

it("uses competition ranks and leaves nonpositive signals unranked", () => {
  const rows = [10, 9, 8, 8, 7, 0, -1].map((score, i) => ({
    id: String(i), name: String(i), featured: false, updateCount: 0,
    founderDays: 0, backers: 0, discussions: 0, upvoteCount: Math.max(score, 0), downvoteCount: Math.max(-score, 0),
  }));
  expect(rankSignals(rows).map(row => row.rank)).toEqual([1, 2, 3, 3, 5, 0, 0]);
});

it("shows distinct category guidance under each choice", () => {
  const categories = ["EdTech", "Education & Training", "HealthTech", "Healthcare & Wellness"].map((name, i) => ({ id: String(i), name }));
  const host = document.createElement("div");
  host.innerHTML = renderToStaticMarkup(<CategoryPicker categories={categories} value="0" onChange={() => {}} />);
  expect(host.querySelectorAll('input[type="radio"]')).toHaveLength(4);
  expect(categoryDescription("EdTech 📚")).toContain("software and apps");
  expect(categoryDescription("Education & Training")).toContain("tutoring");
  expect(categoryDescription("HealthTech")).toContain("clinical software");
  expect(categoryDescription("Healthcare & Wellness")).toContain("care delivery");
  for (const category of categories) expect(host.textContent).toContain(categoryDescription(category.name));
  expect(categoryDescription("Other", "Custom description")).toBe("Custom description");
});

it("exposes only the first three featured links and keeps the headline space", () => {
  const host = document.createElement("div");
  host.innerHTML = renderToStaticMarkup(<><LandingFeaturedOn /><LandingHero /></>);
  expect(host.querySelectorAll('li:not([aria-hidden="true"]) a')).toHaveLength(3);
  expect(host.querySelectorAll('li[aria-hidden="true"] a[tabindex="-1"]')).toHaveLength(9);
  expect(host.querySelector("h1")?.textContent).toBe("Back the next thing. Before it launches.");
});

it("hides animated digits from the signal announcement", () => {
  const host = document.createElement("div");
  host.innerHTML = renderToStaticMarkup(<UpvoteButton startupId="test" startupName="Cane Theory" initialCount={7} initialDownvotes={0} initialUpvoted={false} initialDownvoted={false} activitySignals={5} />);
  const status = host.querySelector('[role="status"]')!;
  expect(status.querySelector(".t-digit-group")?.getAttribute("aria-hidden")).toBe("true");
  expect(Array.from(status.querySelectorAll(".sr-only")).map(node => node.textContent).join("")).toBe("Cane Theory: 12 signals, 7 upvotes minus 0 downvotes plus 5 activity points");
  expect(status.hasAttribute("title")).toBe(false);
});
