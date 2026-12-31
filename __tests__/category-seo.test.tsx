// @vitest-environment node
import { afterEach, beforeEach, expect, it, vi } from "vitest";
const mock = vi.hoisted(() => ({ category: vi.fn(), signals: vi.fn() }));
vi.mock("next/navigation", () => ({ notFound: () => { throw new Error("NOT_FOUND"); } }));
vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => undefined }) }));
vi.mock("@/lib/db", () => ({ db: { category: { findUnique: mock.category }, $transaction: async (read: (tx: object) => unknown) => read({}) } }));
vi.mock("@/lib/public-signals", () => ({ publicSignals: mock.signals }));
vi.mock("@/components/startup/StartupCard", () => ({ default: () => null }));
import { generateMetadata } from "@/app/(public)/category/[slug]/page";
import { sortBySignals } from "@/lib/leaderboard";

beforeEach(() => vi.stubEnv("DATABASE_URL", "test-only"));
afterEach(() => { vi.unstubAllEnvs(); vi.clearAllMocks(); });
const metadataFor = (startups: number) => {
  mock.category.mockResolvedValue({ name: "🚀 Deep Tech", description: null, _count: { startups } });
  return generateMetadata({ params: Promise.resolve({ slug: "deep-tech" }) });
};

it("keeps category pages indexable and drops the emoji from titles", async () => {
  expect(await metadataFor(0)).toMatchObject({ title: "Deep Tech Startups — Anshkosh" });
  expect(await metadataFor(0)).not.toHaveProperty("robots");
  expect(await metadataFor(2)).not.toHaveProperty("robots");
});

it("orders by votes plus activity and keeps the incoming order for ties", async () => {
  const row = (id: string, upvoteCount: number, founderDays: number) => ({ id, slug: id, name: id, upvoteCount, downvoteCount: 0, signalCount: upvoteCount, updateCount: founderDays, founderDays, backers: 0, discussions: 0 });
  mock.signals.mockResolvedValue([row("votes", 2, 0), row("active", 1, 5), row("tie", 2, 0)]);
  expect((await sortBySignals([{ id: "tie" }, { id: "votes" }, { id: "active" }])).map(item => item.id)).toEqual(["active", "tie", "votes"]);
});
