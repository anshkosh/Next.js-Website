// @vitest-environment node
import { beforeEach, expect, it, vi } from "vitest";
const mock = vi.hoisted(() => ({ session: vi.fn(), startup: vi.fn(), update: vi.fn(), revision: vi.fn(), revise: vi.fn(), history: vi.fn(), query: vi.fn() }));
vi.mock("@/lib/auth", () => ({ auth: { api: { getSession: mock.session } } }));
vi.mock("next/headers", () => ({ headers: async () => new Headers() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/logger", () => ({ logger: { error: vi.fn(), warn: vi.fn() } }));
vi.mock("@/lib/db", () => ({ db: { $transaction: async (fn: (tx: object) => unknown) => fn({ $queryRaw: mock.query, startup: { findUnique: mock.startup, update: mock.update }, startupRevision: { findUnique: mock.revision, update: mock.revise }, startupStaffEdit: { create: mock.history } }) } }));
import { saveStaffListingEdit } from "../app/actions/staff-listing.actions";

const id = "6b0ef103-2a8d-4232-8cff-68cf9a8a1ea9";
const admin = { user: { id: "admin", role: "admin", emailVerified: true, banned: false, twoFactorEnabled: true }, session: { twoFactorVerified: true } };
const listing = { id, slug: "dronehire", status: "LIVE", tagline: "Old", description: "Too short for today's rules", categoryId: "c", prototypeStatus: null, problemStatement: null, solutionStatement: null, targetAudience: null, tractionEvidence: "Reached out local pilots", metadata: { sourceId: "keep" } };
const traction = { tractionEvidence: { from: "Reached out local pilots", to: "Reached out to local pilots" } };
beforeEach(() => {
  vi.clearAllMocks();
  mock.session.mockResolvedValue(admin); mock.startup.mockResolvedValue(listing); mock.revision.mockResolvedValue(null);
  mock.update.mockImplementation(async ({ data }) => ({ ...listing, ...data }));
});

it("saves only the changed fields, keeps other metadata and records the old text", async () => {
  expect(await saveStaffListingEdit(id, { ...traction, city: { from: "", to: "hyderabad" }, foundedYear: { from: "", to: "2026" } })).toMatchObject({ success: true, values: { city: "Hyderabad", foundedYear: "2026" } });
  expect(mock.update).toHaveBeenCalledWith({ where: { id }, data: { tractionEvidence: "Reached out to local pilots", metadata: { sourceId: "keep", city: "Hyderabad", foundedYear: 2026 } } });
  expect(mock.history).toHaveBeenCalledWith({ data: expect.objectContaining({ startupId: id, actorId: "admin", before: { tractionEvidence: "Reached out local pilots", city: "", foundedYear: "" } }) });
});
it("waits for a founder's pending changes, which would otherwise undo the edit", async () => {
  mock.revision.mockResolvedValue({ status: "PENDING_REVIEW", data: {} });
  expect(await saveStaffListingEdit(id, traction)).toHaveProperty("error"); expect(mock.update).not.toHaveBeenCalled();
});
it("carries the edit into a rejected revision that refills the founder's form", async () => {
  mock.revision.mockResolvedValue({ status: "REJECTED", data: { name: "Kept", tractionEvidence: "Older" } });
  expect(await saveStaffListingEdit(id, traction)).toMatchObject({ success: true });
  expect(mock.revise).toHaveBeenCalledWith({ where: { startupId: id }, data: { data: { name: "Kept", tractionEvidence: "Reached out to local pilots" } } });
});
it.each([
  ["text that changed since the page opened", { tractionEvidence: { from: "Something else", to: "New" } }],
  ["a problem below the minimum length", { problemStatement: { from: "", to: "Too short" } }],
  ["an impossible year", { foundedYear: { from: "", to: "3026" } }],
  ["fields outside the form", { slug: { from: "dronehire", to: "other" } }],
  ["an empty save", {}],
])("refuses %s", async (_label, changes) => {
  expect(await saveStaffListingEdit(id, changes)).toHaveProperty("error");
  expect(mock.update).not.toHaveBeenCalled(); expect(mock.history).not.toHaveBeenCalled();
});
it("edits published listings only", async () => {
  mock.startup.mockResolvedValue({ ...listing, status: "SUSPENDED" });
  expect(await saveStaffListingEdit(id, traction)).toHaveProperty("error"); expect(mock.update).not.toHaveBeenCalled();
});
it.each([null, { ...admin, user: { ...admin.user, role: "reviewer" } }, { ...admin, user: { ...admin.user, role: "user" } }, { ...admin, session: {} }])("requires a verified admin %#", async session => {
  mock.session.mockResolvedValue(session);
  expect(await saveStaffListingEdit(id, traction)).toHaveProperty("error"); expect(mock.query).not.toHaveBeenCalled();
});
