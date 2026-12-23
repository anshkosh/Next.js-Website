// @vitest-environment node
import { afterEach, beforeEach, expect, it, vi } from "vitest";

const mock = vi.hoisted(() => ({ find: vi.fn(), update: vi.fn(), updateMany: vi.fn(), lock: vi.fn() }));
vi.mock("@/lib/db", () => {
  const tx = { $queryRaw: mock.lock, newsletterSubscriber: { findUnique: mock.find, update: mock.update, updateMany: mock.updateMany } };
  return { db: { ...tx, $transaction: async (fn: (tx: object) => unknown) => fn(tx) } };
});
import { syncNewsletterSubscriber, validMarketingWebhook, withdrawNewsletter } from "@/lib/brevo-marketing";
import { POST } from "@/app/api/newsletter/brevo-webhook/route";

beforeEach(() => {
  vi.resetAllMocks();
  mock.updateMany.mockResolvedValue({ count: 1 });
  vi.stubEnv("BREVO_MARKETING_API_KEY", "test-marketing-key");
  vi.stubEnv("BREVO_NEWSLETTER_LIST_ID", "3");
  vi.stubEnv("BREVO_MARKETING_WEBHOOK_TOKEN", "a".repeat(40));
});
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

it("sends only confirmed pending contacts to the marketing list", async () => {
  const fetcher = vi.fn().mockResolvedValue(new Response(null, { status: 201 }));
  vi.stubGlobal("fetch", fetcher);
  mock.find.mockResolvedValue({ id: "id", email: "person@example.test", confirmedAt: new Date(), unsubscribedAt: null, brevoSyncState: "pending_add", brevoSyncAttempts: 0 });
  await syncNewsletterSubscriber("id");
  expect(fetcher).toHaveBeenCalledWith("https://api.brevo.com/v3/contacts", expect.objectContaining({
    headers: expect.objectContaining({ "api-key": "test-marketing-key" }),
    body: JSON.stringify({ email: "person@example.test", listIds: [3], updateEnabled: true }),
  }));
  expect(mock.update).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ brevoSyncState: "synced" }) }));
});

it("retains failed syncs for retry and never sends unconfirmed addresses", async () => {
  const fetcher = vi.fn().mockRejectedValue(new Error("unavailable"));
  vi.stubGlobal("fetch", fetcher);
  const row = { id: "id", email: "person@example.test", confirmedAt: null, unsubscribedAt: null, brevoSyncState: "pending_add", brevoSyncAttempts: 0 };
  mock.find.mockResolvedValue(row);
  await syncNewsletterSubscriber("id");
  expect(fetcher).not.toHaveBeenCalled();
  mock.find.mockResolvedValue({ ...row, confirmedAt: new Date() });
  await syncNewsletterSubscriber("id");
  expect(mock.update).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ brevoNextAttemptAt: expect.any(Date) }) }));
});

it("authenticates webhook withdrawals and ignores stale events", async () => {
  expect(validMarketingWebhook("Bearer wrong")).toBe(false);
  const body = JSON.stringify({ event: "unsubscribe", email: "Person@example.test", ts_event: 1700000000 });
  expect((await POST(new Request("https://example.test", { method: "POST", body }))).status).toBe(401);
  expect(mock.updateMany).not.toHaveBeenCalled();
  const response = await POST(new Request("https://example.test", { method: "POST", body, headers: { authorization: "Bearer " + "a".repeat(40) } }));
  expect(response.status).toBe(204);
  expect(mock.updateMany).toHaveBeenCalledWith(expect.objectContaining({ where: expect.objectContaining({
    email: "person@example.test", confirmedAt: { not: null, lte: new Date(1700000000000) },
  }) }));
  await withdrawNewsletter("person@example.test");
});
