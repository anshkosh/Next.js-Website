// @vitest-environment node
import { beforeEach, expect, it, vi } from "vitest";
const mock = vi.hoisted(() => ({ create: vi.fn(), startup: vi.fn(), comment: vi.fn(), error: vi.fn() }));
vi.mock("@/lib/db", () => ({ db: { staffActivity: { create: mock.create }, startup: { findUnique: mock.startup }, comment: { findUnique: mock.comment } } }));
vi.mock("@/lib/logger", () => ({ logger: { error: mock.error } }));
import { recordStaffActivity } from "@/lib/staff-activity";
beforeEach(() => vi.resetAllMocks());

it("stores who did what to which startup, with the reason", async () => {
  mock.startup.mockResolvedValue({ name: "Acme" });
  await recordStaffActivity({ id: "admin", name: "Kosh", role: "admin" }, "Suspended startup", { kind: "startup", id: "s1" }, " Broken website ");
  expect(mock.create).toHaveBeenCalledWith({ data: { actorId: "admin", actorName: "Kosh", actorRole: "admin", subjectKind: "startup", itemId: "s1", action: "Suspended startup", target: "Acme", subjectId: "s1", detail: "Broken website" } });
});
it("names a comment by its startup and never copies the commenter's name or text", async () => {
  mock.comment.mockResolvedValue({ startupId: "s1", startup: { name: "Acme" } });
  await recordStaffActivity({ id: "admin", name: "Kosh", role: "admin" }, "Hid comment", { kind: "comment", id: "c1" });
  expect(mock.create.mock.calls[0][0].data).toMatchObject({ target: "Comment on Acme", subjectId: "s1", subjectKind: "comment", itemId: "c1", detail: null });
});
it("keeps long values inside the columns", async () => {
  await recordStaffActivity({ id: "admin", name: "Kosh", role: "admin" }, "Changed setting", { name: "n".repeat(300) }, "d".repeat(900));
  expect(mock.create.mock.calls[0][0].data.target).toHaveLength(200);
  expect(mock.create.mock.calls[0][0].data.detail).toHaveLength(500);
});
it("does not fail a saved change when the log cannot be written", async () => {
  mock.create.mockRejectedValue(new Error("down"));
  await expect(recordStaffActivity({ id: "admin", name: "Kosh", role: "admin" }, "Edited listing", { name: "Acme" })).resolves.toBeUndefined();
  expect(mock.error).toHaveBeenCalled();
});
