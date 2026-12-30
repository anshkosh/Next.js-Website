// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
const m = vi.hoisted(() => ({ upsert: vi.fn(), deleteMany: vi.fn() }));
vi.mock("@/lib/db", () => ({ db: { signupSource: { upsert: m.upsert, deleteMany: m.deleteMany } } }));
import { ANALYTICS_CHOICE } from "@/lib/analytics-choice";
import { auth } from "@/lib/auth";
import { proxy } from "../proxy";
import { FIRST_SOURCE_COOKIE, firstSourceValue, parseFirstSource, recordFirstSource } from "@/lib/signup-source";

const visit = (path: string, headers: Record<string, string> = {}) => new NextRequest(`https://www.anshkosh.com${path}`, { headers });
beforeEach(() => { vi.resetAllMocks(); });

describe("first source of a sign-up", () => {
  it("keeps campaign tags and the referring site's name only", () => {
    const value = firstSourceValue(visit("/discover?utm_source=LinkedIn&utm_medium=social&utm_campaign=CL-12AB34&email=a@b.co", { referer: "https://www.linkedin.com/feed/?user=someone" }));
    expect(parseFirstSource(value)).toEqual({ source: "linkedin", medium: "social", campaign: "cl-12ab34", referrerHost: "linkedin.com" });
    expect(value).not.toMatch(/someone|b\.co|feed/);
  });
  it("drops tags that could carry personal details", () => {
    expect(firstSourceValue(visit("/?utm_source=person@example.com"))).toBe("direct");
    expect(parseFirstSource("s=person%40example.com&r=not a host")).toEqual({ source: null, medium: null, campaign: null, referrerHost: null });
  });
  it("records a direct visit, and never replaces the first source or counts moves within the site", () => {
    expect(firstSourceValue(visit("/"))).toBe("direct");
    expect(firstSourceValue(visit("/?utm_source=x", { cookie: `${FIRST_SOURCE_COOKIE}=direct` }))).toBeNull();
    expect(firstSourceValue(visit("/login", { referer: "https://www.anshkosh.com/" }))).toBeNull();
  });
  it("sets a private first-party cookie from the proxy", async () => {
    const cookie = (await proxy(visit("/discover", { referer: "https://medium.com/@someone/post", cookie: `${ANALYTICS_CHOICE}=on` }))).cookies.get(FIRST_SOURCE_COOKIE);
    expect(cookie).toMatchObject({ value: "r=medium.com", httpOnly: true, secure: true, sameSite: "lax", maxAge: 2592000 });
  });
  it("does not set attribution without consent or with tracking opt-outs", async () => {
    for (const headers of [{}, { cookie: `${ANALYTICS_CHOICE}=off` },
      { cookie: `${ANALYTICS_CHOICE}=on`, dnt: "1" },
      { cookie: `${ANALYTICS_CHOICE}=on`, "sec-gpc": "1" }] as Record<string, string>[]) {
      expect((await proxy(visit("/discover", headers))).cookies.get(FIRST_SOURCE_COOKIE)).toBeUndefined();
    }
  });
  it("saves once per account and never blocks registration", async () => {
    await recordFirstSource("new", "s=x&r=t.co");
    expect(m.upsert).toHaveBeenCalledWith({ where: { userId: "new" }, create: { userId: "new", source: "x", medium: null, campaign: null, referrerHost: "t.co" }, update: {} });
    await recordFirstSource("new", undefined);
    expect(m.upsert).toHaveBeenCalledTimes(1);
    m.upsert.mockRejectedValue(new Error("unavailable"));
    await expect(recordFirstSource("new", "direct")).resolves.toBeUndefined();
  });
  it("is removed when an administrator removes the account", async () => {
    await auth.options.databaseHooks.user.delete.after({ id: "gone", name: "Gone", email: "gone@example.com", emailVerified: true, createdAt: new Date(), updatedAt: new Date() });
    expect(m.deleteMany).toHaveBeenCalledWith({ where: { userId: "gone" } });
  });
});
