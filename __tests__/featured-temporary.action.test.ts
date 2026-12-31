import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getSession: vi.fn(),
  startupFindFirst: vi.fn(),
  startupFindUnique: vi.fn(),
  startupUpdate: vi.fn(),
  featuredAggregate: vi.fn(),
  featuredUpsert: vi.fn(),
  revalidatePath: vi.fn(),
}));

vi.mock("@/lib/staff-activity", () => ({ recordStaffActivity: vi.fn() }));
vi.mock("@/lib/auth", () => ({ auth: { api: { getSession: mocks.getSession } } }));
vi.mock("next/headers", () => ({ headers: vi.fn(async () => new Headers()) }));
vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidatePath }));
vi.mock("@/lib/db", () => ({
  db: {
    $transaction: (callback: (tx: unknown) => unknown) => callback({
      $queryRaw: async () => [],
      startup: { findFirst: mocks.startupFindFirst, findUnique: mocks.startupFindUnique, update: mocks.startupUpdate },
      featuredStartup: {
        aggregate: mocks.featuredAggregate,
        upsert: mocks.featuredUpsert,
      },
    }),
  },
}));

import { newestWallOrder, spotlightStartupWhere, wallStartupWhere } from "@/lib/startup-wall";
import { featureLatestStartupForOneDay } from "@/app/actions/featured";

describe("feature newest live startup for one day", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-10-18T10:00:00.000Z"));
    mocks.getSession.mockResolvedValue({ user: { role: "admin", emailVerified: true, banned: false, twoFactorEnabled: true }, session: { twoFactorVerified: true } });
    mocks.startupFindFirst.mockImplementation(async ({ where }) =>
      where.id ? { id: "latest" } : { id: "latest", name: "Latest startup" });
    mocks.startupFindUnique.mockResolvedValue({ id: "latest", name: "Latest startup" });
    mocks.featuredAggregate.mockResolvedValue({ _min: { sortOrder: 0 } });
    mocks.featuredUpsert.mockResolvedValue({});
  });

  afterEach(() => { vi.useRealTimers(); vi.clearAllMocks(); });

  it("adds the newest live listing at the top with an exact 24-hour expiry", async () => {
    const result = await featureLatestStartupForOneDay();

    expect(mocks.startupFindFirst).toHaveBeenNthCalledWith(1, {
      where: spotlightStartupWhere, orderBy: newestWallOrder, select: { id: true },
    });
    expect(spotlightStartupWhere).toMatchObject({ logoUrl: { not: "" } });
    expect(newestWallOrder).toEqual([
      { publishedAt: { sort: "desc", nulls: "last" } },
      { createdAt: "desc" }, { id: "desc" },
    ]);
    expect(mocks.startupFindFirst).toHaveBeenNthCalledWith(2, {
      where: { id: "latest", ...wallStartupWhere }, select: { id: true },
    });
    expect(mocks.featuredUpsert).toHaveBeenCalledWith({
      where: { startupId: "latest" },
      create: {
        startupId: "latest",
        sortOrder: -1,
        featuredUntil: new Date("2026-10-19T10:00:00.000Z"),
      },
      update: {
        sortOrder: -1,
        featuredFrom: null,
        featuredUntil: new Date("2026-10-19T10:00:00.000Z"),
      },
    });
    expect(result).toEqual({
      success: true,
      startupName: "Latest startup",
      featuredUntil: new Date("2026-10-19T10:00:00.000Z"),
    });
  });

  it("does not feature anything when there are no live startups", async () => {
    mocks.startupFindFirst.mockResolvedValue(null);
    const result = await featureLatestStartupForOneDay();

    expect(result).toEqual({ error: "There are no eligible startups for the Wall yet." });
    expect(mocks.featuredUpsert).not.toHaveBeenCalled();
  });
});

it("places the newest eligible unassigned profile without changing founder consent", async () => {
  mocks.getSession.mockResolvedValue({ user: { role: "admin", emailVerified: true, twoFactorEnabled: true }, session: { twoFactorVerified: true } });
  mocks.startupFindFirst.mockResolvedValueOnce({ id: "unassigned" }).mockResolvedValueOnce(null);
  mocks.startupFindUnique.mockResolvedValue({ id: "unassigned", name: "Unassigned" });
  mocks.featuredAggregate.mockResolvedValue({ _min: { sortOrder: 0 }, _max: { sortOrder: 4 } });
  const result = await featureLatestStartupForOneDay();
  expect(result).toMatchObject({ success: true, startupName: "Unassigned" });
  expect(mocks.startupUpdate).toHaveBeenCalledWith({ where: { id: "unassigned" }, data: { wallAdminPlacement: true } });
  expect(mocks.featuredUpsert).toHaveBeenCalledWith(expect.objectContaining({ where: { startupId: "unassigned" } }));
});

it("requires a public live logo and excludes explicit withdrawals from selection", async () => {
  const { adminWallStartupWhere, wallStartupWhere } = await import("@/lib/startup-wall");
  expect(spotlightStartupWhere).toEqual({
    OR: [wallStartupWhere, adminWallStartupWhere], logoUrl: { not: "" },
  });
  expect(adminWallStartupWhere).toMatchObject({
    status: "LIVE", founder: { founderMode: true }, wallOptIn: false,
    OR: [{ wallAdminPlacement: null }, { wallAdminPlacement: true }],
  });
  expect(wallStartupWhere).toMatchObject({ status: "LIVE", founder: { founderMode: true }, wallOptIn: true });
});
