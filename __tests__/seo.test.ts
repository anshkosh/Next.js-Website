import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { resolveSiteUrl, absoluteUrl, DEFAULT_SOCIAL_IMAGE, seoMetadata, organizationSchema, websiteSchema, startupOrganizationSchema } from "../lib/seo";
import { FOUNDER_TOOLS } from "../lib/founder-toolkit";

const queries = vi.hoisted(() => ({
  startup: vi.fn(), category: vi.fn(), journalPost: vi.fn(), redirect: vi.fn(), founderEntry: vi.fn(),
}));
vi.mock("@/lib/db", () => ({ db: {
  startup: { findMany: queries.startup },
  category: { findMany: queries.category },
  journalPost: { findMany: queries.journalPost },
  founderJournalEntry: { findMany: queries.founderEntry },
  slugRedirect: { findUnique: queries.redirect },
} }));

beforeEach(() => { vi.stubEnv("DATABASE_URL", ""); queries.founderEntry.mockResolvedValue([]); });
afterEach(() => { vi.unstubAllEnvs(); vi.clearAllMocks(); });

describe("canonical URL policy", () => {
  it("normalizes both production domains to HTTPS www, even with legacy configuration", () => {
    expect(resolveSiteUrl()).toBe("https://www.anshkosh.com");
    expect(resolveSiteUrl("http://anshkosh.com/")).toBe("https://www.anshkosh.com");
    expect(resolveSiteUrl("https://www.anshkosh.com/")).toBe("https://www.anshkosh.com");
    expect(resolveSiteUrl("http://localhost:3011/")).toBe("http://localhost:3011");
    expect(absoluteUrl("https://anshkosh.com/journal/test")).toBe("https://www.anshkosh.com/journal/test");
    expect(absoluteUrl("https://publisher.example/story")).toBe("https://publisher.example/story");
  });

  it("includes a real social image in each public page's metadata", () => {
    const metadata = seoMetadata({ title: "FAQ — Anshkosh", description: "Answers", path: "/faq" });
    expect(metadata.alternates?.canonical).toBe(absoluteUrl("/faq"));
    expect(metadata.openGraph).toMatchObject({
      url: absoluteUrl("/faq"), images: [{ url: absoluteUrl(DEFAULT_SOCIAL_IMAGE) }],
    });
    expect(metadata.twitter).toMatchObject({ images: [absoluteUrl(DEFAULT_SOCIAL_IMAGE)] });
    expect(existsSync(`public${DEFAULT_SOCIAL_IMAGE}`)).toBe(true);
  });

  it("aligns schema, robots, sitemap and llms URLs", async () => {
    const { default: sitemap } = await import("../app/sitemap");
    const { default: robots } = await import("../app/robots");
    const entries = await sitemap();
    expect(entries).toHaveLength(24);
    expect(entries.find(entry => entry.url === absoluteUrl("/pricing"))).toMatchObject({ changeFrequency: "monthly", priority: 0.6 });
    expect(entries.some(entry => entry.url === absoluteUrl("/startup-wall"))).toBe(true);
    expect(entries.some(entry => entry.url === absoluteUrl("/leaderboard"))).toBe(true);
    expect(readFileSync("public/llms.txt", "utf8")).toContain(absoluteUrl("/leaderboard"));
    expect(entries.some(entry => entry.url === absoluteUrl("/launch-support"))).toBe(true);
    for (const tool of FOUNDER_TOOLS) {
      expect(entries.some(entry => entry.url === absoluteUrl(`/launch-support/${tool.id}`))).toBe(true);
      expect(readFileSync("public/llms.txt", "utf8")).toContain(absoluteUrl(`/launch-support/${tool.id}`));
    }
    expect(entries.some(entry => entry.url.includes("/startup/"))).toBe(false);
    expect(entries.every(entry => entry.url.startsWith("https://www.anshkosh.com/"))).toBe(true);
    expect(robots().sitemap).toBe(absoluteUrl("/sitemap.xml"));
    expect(organizationSchema.url).toBe("https://www.anshkosh.com");
    expect(websiteSchema.url).toBe(organizationSchema.url);
    expect(readFileSync("public/llms.txt", "utf8")).not.toContain("https://anshkosh.com/");
    expect(queries.startup).not.toHaveBeenCalled();
  });

  it("includes only published/live detail content and accurate modification dates", async () => {
    vi.stubEnv("DATABASE_URL", "postgresql://test.example/db");
    const updatedAt = new Date("2026-10-01T00:00:00Z");
    queries.startup.mockResolvedValue([
      ...Array.from({ length: 5 }, (_, index) => ({ slug: `technology-${index}`, updatedAt, categoryId: "tech" })),
      ...Array.from({ length: 4 }, (_, index) => ({ slug: `gaming-${index}`, updatedAt, categoryId: "games" })),
    ]);
    queries.category.mockResolvedValue([{ slug: "technology", updatedAt }]);
    queries.journalPost.mockResolvedValue([{ slug: "published-story", updatedAt }]);
    const { default: sitemap } = await import("../app/sitemap");
    const entries = await sitemap();
    expect(entries).toHaveLength(35);
    expect(queries.category).toHaveBeenCalledWith(expect.objectContaining({ where: { id: { in: ["tech", "games"] } } }));
    expect(entries.some(entry => entry.url === absoluteUrl("/category/technology"))).toBe(true);
    expect(entries.some(entry => entry.url === absoluteUrl("/category/gaming"))).toBe(false);
    expect(entries.some(entry => entry.url === absoluteUrl("/startups/gaming-0"))).toBe(true);
    expect(queries.startup).toHaveBeenCalledWith(expect.objectContaining({ where: { status: "LIVE", founder: { founderMode: true } } }));
    expect(queries.journalPost).toHaveBeenCalledWith(expect.objectContaining({ where: { status: "PUBLISHED" } }));
    expect(entries.find(entry => entry.url.endsWith("/journal/published-story"))?.lastModified).toEqual(updatedAt);
  });
});

it("describes a beverage startup as an organization with only its public founders", () => {
  const schema = startupOrganizationSchema({
    slug: "beverage-example", name: "Beverage example", description: "A fresh beverage business",
    websiteUrl: "https://beverage.example", logoUrl: "/logo.webp",
    founders: [{ name: "Public founder", role: "CEO" }],
  });
  expect(schema).toMatchObject({
    "@type": "Organization", mainEntityOfPage: absoluteUrl("/startups/beverage-example"),
    logo: absoluteUrl("/logo.webp"), founder: [{ "@type": "Person", name: "Public founder", jobTitle: "CEO" }],
  });
  expect(schema).not.toHaveProperty("applicationCategory");
  expect(schema).not.toHaveProperty("author");
  expect(schema).not.toHaveProperty("aggregateRating");
  const noFounders = startupOrganizationSchema({ slug: "team", name: "Team", description: "A startup", websiteUrl: "", founders: [] });
  expect(noFounders).not.toHaveProperty("founder");
  expect(noFounders.url).toBe(absoluteUrl("/startups/team"));
});
