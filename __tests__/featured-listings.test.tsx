import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import LandingFeaturedOn from "../components/landing/LandingFeaturedOn";
import { FEATURED_LISTINGS } from "../lib/featured-listings";

function renderSection() {
  return new DOMParser().parseFromString(renderToStaticMarkup(<LandingFeaturedOn />), "text/html");
}

describe("Anshkosh directory profile section", () => {
  it("links to the selected public profiles in the featured strip", () => {
    expect(FEATURED_LISTINGS.map(({ href }) => href)).toEqual([
      "https://www.producthunt.com/products/anshkosh",
      "https://apprater.net/a/anshkosh",
      "https://www.crunchbase.com/organization/anshkosh",
    ]);
    const links = renderSection().querySelectorAll('li:not([aria-hidden="true"]) a');
    expect(links).toHaveLength(FEATURED_LISTINGS.length);
    for (const [index, listing] of FEATURED_LISTINGS.entries()) {
      expect(links[index].getAttribute("href")).toBe(listing.href);
      expect(links[index].textContent).toContain(listing.name);
      expect(links[index].textContent).toContain(listing.label);
    }
  });

  it("uses an accessible labelled section, safe external links and no extra H1", () => {
    const document = renderSection();
    expect(document.querySelector("section")?.getAttribute("aria-labelledby")).toBe("featured-on-title");
    expect(document.querySelector("h2#featured-on-title")).not.toBeNull();
    expect(document.querySelector("h1")).toBeNull();
    expect(document.querySelectorAll('ul > li:not([aria-hidden="true"])')).toHaveLength(FEATURED_LISTINGS.length);
    for (const [index, link] of [...document.querySelectorAll("a")].entries()) {
      expect(link.getAttribute("target")).toBe("_blank");
      expect(link.getAttribute("rel")).toBe("noopener noreferrer");
      expect(link.getAttribute("aria-label")).toBe(`View Anshkosh on ${FEATURED_LISTINGS[index % FEATURED_LISTINGS.length].name} (opens in a new tab)`);
      expect(link.className).toContain("focus-visible:");
      expect(link.querySelector("svg")?.getAttribute("aria-hidden")).toBe("true");
    }
  });

  it("uses profile labels without award or endorsement claims", () => {
    const document = renderSection();
    expect(document.body.textContent).toContain("Public profile");
    expect(document.body.textContent).not.toMatch(/partner|award|ranked|#1|trusted by/i);
    // Any logos are self-hosted site icons, never third-party image requests.
    const images = [...document.querySelectorAll("img")];
    expect(images.length).toBeGreaterThan(0);
    expect(images.every(image => image.getAttribute("src")?.startsWith("/images/listings/") && image.getAttribute("alt") === "")).toBe(true);
  });

  it("does not add controls to the profile strip", () => {
    expect(renderSection().querySelector("button")).toBeNull();
  });

  it("moves as a marquee, with each half wider than the strip and copies hidden from assistive technology", () => {
    const document = renderSection();
    expect(document.querySelector(".featured-marquee-track")).not.toBeNull();
    const items = document.querySelectorAll("li");
    // 352px cards; the strip is at most 1104px wide.
    expect(items.length / 2 * 352).toBeGreaterThan(1104);
    expect(items.length / 2 % FEATURED_LISTINGS.length).toBe(0);
    const copies = document.querySelectorAll('li[aria-hidden="true"]');
    expect(copies).toHaveLength(items.length - FEATURED_LISTINGS.length);
    for (const copy of copies) expect(copy.querySelector("a")?.getAttribute("tabindex")).toBe("-1");
  });
});
