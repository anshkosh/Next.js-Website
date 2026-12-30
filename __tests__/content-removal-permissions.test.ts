import { beforeEach, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({ staff: vi.fn(), remove: vi.fn(), restore: vi.fn(), revalidate: vi.fn(), current: vi.fn(), setting: vi.fn() }));
vi.mock("@/lib/staff-activity", () => ({ recordStaffActivity: vi.fn() }));
vi.mock("@/app/actions/settings.actions", () => ({ getSettingValue: mocks.setting }));
vi.mock("@/lib/staff-session", () => ({ getStaffSession: mocks.staff, getCurrentSession: mocks.current }));
vi.mock("@/lib/content-removal", () => ({ removeContentRecord: mocks.remove, restoreContentRecord: mocks.restore }));
vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidate }));
import { removeAsStaff, restoreOwnStartup } from "@/app/actions/content-removal.actions";
import { staffAccessState } from "@/lib/staff-access";
beforeEach(() => { vi.resetAllMocks(); mocks.remove.mockResolvedValue({ success: true, removalId: "r", name: "Item" }); });
it.each(["admin", "reviewer"])("uses verified %s role for journal and update removal", async role => {
  mocks.staff.mockResolvedValue({ user: { id: "second-staff", role } });
  expect(await removeAsStaff("JOURNAL", "entry", "Duplicate story submitted")).toHaveProperty("success", true);
  expect(mocks.remove).toHaveBeenCalledWith("JOURNAL", "entry", "second-staff", "Duplicate story submitted");
  expect(mocks.staff).toHaveBeenCalledWith({ adminOnly: false });
});
it("requires admin access for startup removal", async () => {
  mocks.staff.mockResolvedValue(null);
  expect(await removeAsStaff("STARTUP", "id", "Duplicate story submitted")).toHaveProperty("error");
  expect(mocks.staff).toHaveBeenCalledWith({ adminOnly: true });
  expect(mocks.remove).not.toHaveBeenCalled();
});
it.each(["admin", "reviewer"])("accepts any verified %s account under the staff guard", role => {
  expect(staffAccessState({ user: { role, emailVerified: true, twoFactorEnabled: true }, session: { twoFactorVerified: true } })).toBe("ok");
  expect(staffAccessState({ user: { role, emailVerified: true, twoFactorEnabled: true }, session: { twoFactorVerified: false } })).toBe("reauth");
});
it("does not restore an owner startup without a verified session", async () => {
  mocks.current.mockResolvedValue({ user: { id: "owner", emailVerified: false } });
  expect(await restoreOwnStartup("r")).toHaveProperty("error");
  expect(mocks.restore).not.toHaveBeenCalled();
});
it("holds an owner restore to the current startup allowance", async () => {
  mocks.current.mockResolvedValue({ user: { id: "owner", emailVerified: true } });
  mocks.setting.mockResolvedValue("2");
  mocks.restore.mockResolvedValue({ success: true });
  await restoreOwnStartup("r");
  expect(mocks.restore).toHaveBeenCalledWith("r", "owner", true, 2);
});

it("rejects short removal reasons without removing content", async () => {
  mocks.staff.mockResolvedValue({ user: { id: "staff", role: "admin" } });
  expect(await removeAsStaff("JOURNAL", "entry", "Valid reason")).toHaveProperty("error");
  expect(mocks.remove).not.toHaveBeenCalled();
});
