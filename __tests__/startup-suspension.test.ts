// @vitest-environment node
import { beforeEach, expect, it, vi } from "vitest";
const mock = vi.hoisted(() => ({ staff: vi.fn(), find: vi.fn(), update: vi.fn(), removal: vi.fn() }));
vi.mock("@/lib/staff-session", () => ({ getStaffSession: mock.staff }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/db", () => ({ db: { startup: { findUnique: mock.find, update: mock.update }, contentRemoval: { findFirst: mock.removal } } }));
vi.mock("@/lib/notification-outbox", () => ({ storeNotification: vi.fn(), deliverNotification: vi.fn() }));
vi.mock("@/lib/jobs/queues", () => ({ emailQueue: { add: vi.fn() } }));
vi.mock("@/lib/logger", () => ({ logger: { error: vi.fn() } }));
import { suspendStartup, unsuspendStartup } from "@/app/actions/admin.actions";
beforeEach(() => { vi.resetAllMocks(); mock.staff.mockResolvedValue({ user: { id: "admin", role: "admin" } }); mock.update.mockResolvedValue({}); });

it("needs a reason and remembers the status a startup was suspended from", async () => {
  mock.find.mockResolvedValue({ status: "DRAFT" });
  expect(await suspendStartup("startup", "  no ")).toHaveProperty("error");
  expect(mock.update).not.toHaveBeenCalled();
  expect(await suspendStartup("startup", " Broken website ")).toEqual({ success: true });
  expect(mock.update).toHaveBeenCalledWith({ where: { id: "startup", status: "DRAFT" }, data: { status: "SUSPENDED", suspendedFrom: "DRAFT", suspensionReason: "Broken website" } });
});
it("does not suspend twice, which would lose the earlier status", async () => {
  mock.find.mockResolvedValue({ status: "SUSPENDED" });
  expect(await suspendStartup("startup", "Broken website")).toHaveProperty("error");
  expect(mock.update).not.toHaveBeenCalled();
});
it.each([["DRAFT", "DRAFT"], ["LIVE", "LIVE"], [null, "PENDING_REVIEW"]])("lifting a suspension from %s returns the startup to %s", async (suspendedFrom, status) => {
  mock.find.mockResolvedValue({ status: "SUSPENDED", suspendedFrom });
  expect(await unsuspendStartup("startup")).toEqual({ success: true });
  expect(mock.update.mock.calls[0][0].data).toEqual({ status, suspendedFrom: null, suspensionReason: null });
});
it("keeps a removed startup out of the lift action", async () => {
  mock.removal.mockResolvedValue({ id: "removal" });
  expect(await unsuspendStartup("startup")).toHaveProperty("error");
  expect(mock.update).not.toHaveBeenCalled();
});
