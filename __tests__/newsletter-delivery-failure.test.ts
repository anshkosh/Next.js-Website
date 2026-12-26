// @vitest-environment node
import { afterEach, beforeEach, expect, it, vi } from "vitest";

type Job = { id: string; data: Record<string, unknown>; attemptsMade: number; opts: { attempts: number } };
const mock = vi.hoisted(() => ({ counts: new Map<string, number>(), process: undefined as undefined | ((job: unknown) => Promise<void>), queue: vi.fn(), find: vi.fn(), create: vi.fn(), error: vi.fn(), delFails: false }));
vi.mock("ioredis", () => ({ default: class {
  on() {} disconnect() {}
  async eval(_script: string, _keys: number, key: string) { const n = (mock.counts.get(key) || 0) + 1; mock.counts.set(key, n); return n; }
  async del(key: string) { if (mock.delFails) throw new Error("redis down"); return mock.counts.delete(key) ? 1 : 0; }
} }));
vi.mock("bullmq", () => ({ Worker: class { constructor(_name: string, handler: (job: unknown) => Promise<void>) { mock.process = handler; } on() {} } }));
vi.mock("@/lib/jobs/connection", () => ({ connection: {} }));
vi.mock("@/lib/jobs/queues", () => ({ emailQueue: { add: mock.queue } }));
vi.mock("@/lib/email/preferences", () => ({ emailPreferenceAllows: async () => true }));
vi.mock("@/lib/logger", () => ({ logger: { info: vi.fn(), error: mock.error } }));
vi.mock("next/headers", () => ({ headers: async () => new Headers({ "x-real-ip": "192.0.2.1" }) }));
vi.mock("@/lib/db", () => ({ db: { newsletterSubscriber: { findFirst: mock.find }, verification: { create: mock.create, deleteMany: vi.fn() } } }));

import { subscribeToNewsletter } from "@/app/actions/newsletter.actions";
import "@/lib/jobs/workers/email.worker";

const signup = { email: "person@example.test", consent: true };
const refused = () => new Response(JSON.stringify({ code: "permission_denied", message: "not allowed for person@example.test" }), { status: 403 });

beforeEach(() => {
  vi.clearAllMocks(); mock.counts.clear(); mock.delFails = false;
  mock.find.mockResolvedValue(null); mock.create.mockResolvedValue({ id: "verification" }); mock.queue.mockResolvedValue({});
  vi.stubEnv("DATABASE_URL", "test-only-not-connected"); vi.stubEnv("BREVO_MARKETING_API_KEY", "test-key"); vi.stubEnv("BREVO_API_KEY", "test-key");
});
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

/** Runs the queued job the way BullMQ does, up to `attempts` tries. Returns the last error. */
async function deliver(attempts = 3, template?: string) {
  const [, data] = mock.queue.mock.calls.at(-1)!;
  let last: unknown;
  for (let attemptsMade = 0; attemptsMade < attempts; attemptsMade++) {
    const job: Job = { id: "job", data: { ...data, ...(template && { template }) }, attemptsMade, opts: { attempts: 3 } };
    try { await mock.process!(job); return undefined; } catch (error) { last = error; }
  }
  return last;
}

it("lets an address try again after its confirmation could not be delivered", async () => {
  vi.stubGlobal("fetch", vi.fn(async () => refused()));
  expect(await subscribeToNewsletter(signup)).toEqual({});
  expect(await deliver()).toBeInstanceOf(Error);
  expect(await subscribeToNewsletter(signup)).toEqual({});
  expect(mock.queue).toHaveBeenCalledTimes(2);
});

it("keeps the daily limit while delivery is still being retried", async () => {
  vi.stubGlobal("fetch", vi.fn(async () => refused()));
  await subscribeToNewsletter(signup); await deliver(2);
  expect(await subscribeToNewsletter(signup)).toEqual({});
  expect(mock.queue).toHaveBeenCalledTimes(1);
});

it("keeps the daily limit after a delivered confirmation", async () => {
  vi.stubGlobal("fetch", vi.fn(async () => new Response("{}", { status: 201 })));
  await subscribeToNewsletter(signup); expect(await deliver()).toBeUndefined();
  expect(await subscribeToNewsletter(signup)).toEqual({});
  expect(mock.queue).toHaveBeenCalledTimes(1);
});

it("keeps the daily limit after a timeout, because the email may have been accepted", async () => {
  vi.stubGlobal("fetch", vi.fn(async () => { throw new DOMException("timed out", "TimeoutError"); }));
  await subscribeToNewsletter(signup); expect(await deliver()).toHaveProperty("name", "TimeoutError");
  await subscribeToNewsletter(signup);
  expect(mock.queue).toHaveBeenCalledTimes(1);
});

it("does not touch the newsletter limit when another email fails", async () => {
  vi.stubGlobal("fetch", vi.fn(async () => refused()));
  await subscribeToNewsletter(signup); await deliver(3, "welcome");
  await subscribeToNewsletter(signup);
  expect(mock.queue).toHaveBeenCalledTimes(1);
});

it("keeps the network limit across failed deliveries", async () => {
  vi.stubGlobal("fetch", vi.fn(async () => refused()));
  for (let i = 0; i < 3; i++) { await subscribeToNewsletter(signup); await deliver(); }
  expect(await subscribeToNewsletter(signup)).toHaveProperty("error");
  expect(mock.queue).toHaveBeenCalledTimes(3);
});

it("lets an address try again when the confirmation could not be saved or queued", async () => {
  mock.queue.mockRejectedValueOnce(new Error("queue down"));
  expect(await subscribeToNewsletter(signup)).toHaveProperty("error");
  mock.create.mockRejectedValueOnce(new Error("database down"));
  expect(await subscribeToNewsletter(signup)).toHaveProperty("error");
  expect(await subscribeToNewsletter(signup)).toEqual({});
  expect(mock.queue).toHaveBeenCalledTimes(2);
});

it("reports the provider's reason code without its message or the address", async () => {
  vi.stubGlobal("fetch", vi.fn(async () => refused()));
  await subscribeToNewsletter(signup);
  expect(await deliver()).toHaveProperty("message", "Email provider request failed (403 permission_denied)");
});

it("still reports the delivery error when the limit cannot be released", async () => {
  vi.stubGlobal("fetch", vi.fn(async () => refused())); mock.delFails = true;
  await subscribeToNewsletter(signup);
  expect(await deliver()).toHaveProperty("message", expect.stringContaining("403"));
});
