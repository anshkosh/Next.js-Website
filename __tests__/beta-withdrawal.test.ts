// @vitest-environment node
import { beforeEach, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({
  create: vi.fn(), findFirst: vi.fn(), deleteMany: vi.fn(), findMany: vi.fn(), updateMany: vi.fn(),
  send: vi.fn(), check: vi.fn(), captcha: vi.fn(), refresh: vi.fn(),
}));
vi.mock("@/lib/db", () => {
  const tx = { verification: m, betaTesterRequest: m };
  return { db: { ...tx, $transaction: (fn: (client: typeof tx) => unknown) => fn(tx) } };
});
vi.mock("next/headers", () => ({ headers: async () => new Headers() }));
vi.mock("next/cache", () => ({ revalidatePath: m.refresh }));
vi.mock("@/lib/email/adapter", () => ({ sendEmail: m.send }));
vi.mock("@/lib/utils/rate-limit", () => ({ checkRateLimit: m.check }));
vi.mock("@/lib/utils/turnstile", () => ({ verifyTurnstileToken: m.captcha }));
import { listWithdrawalChoices, requestWithdrawalCode, withdrawBetaRequest } from "@/app/actions/beta-withdrawal.actions";

const email = "test@example.com";
const proof = { email, code: "a".repeat(32), id: "selected" };
const createdAt = new Date();
beforeEach(() => {
  vi.resetAllMocks();
  m.check.mockResolvedValue(true);
  m.captcha.mockResolvedValue(true);
  m.findFirst.mockResolvedValue({ id: "proof", createdAt });
  m.deleteMany.mockResolvedValue({ count: 1 });
  m.updateMany.mockResolvedValue({ count: 1 });
});

it("binds a secret to the mailbox without looking up accounts or persisting the code", async () => {
  expect(await requestWithdrawalCode({ email: email.toUpperCase(), token: "captcha" })).toEqual({});
  expect(m.findMany).not.toHaveBeenCalled();
  const code = m.send.mock.calls[0][0].text.split("\n").pop();
  const saved = m.create.mock.calls[0][0].data;
  expect(JSON.stringify(saved)).not.toContain(code);
  expect(JSON.stringify(saved)).not.toContain(email);
  m.findMany.mockResolvedValue([{ id: "one", program: { startup: { name: "Example", slug: "example" } } }]);
  expect(await listWithdrawalChoices({ email, code })).toEqual({ choices: [{ id: "one", name: "Example", slug: "example" }] });
  expect(m.findFirst.mock.calls[0][0].where.identifier).toBe(saved.identifier);
  await listWithdrawalChoices({ email: "other@example.com", code });
  expect(m.findFirst.mock.calls[1][0].where.identifier).not.toBe(saved.identifier);
});
it("blocks automated requests and discards unsent proofs", async () => {
  m.captcha.mockResolvedValueOnce(false);
  m.check.mockResolvedValueOnce(false);
  for (let i = 0; i < 2; i++) expect((await requestWithdrawalCode({ email, token: "captcha" })).error).toBeTruthy();
  expect(m.create).not.toHaveBeenCalled();
  m.send.mockRejectedValueOnce(new Error("offline"));
  expect((await requestWithdrawalCode({ email, token: "captcha" })).error).toBeTruthy();
  expect(m.deleteMany).toHaveBeenCalledWith({ where: { id: m.create.mock.calls[0][0].data.id } });
});
it("rejects expired or already consumed codes without exposing or modifying any requests", async () => {
  m.findFirst.mockResolvedValueOnce(null);
  expect((await listWithdrawalChoices(proof)).error).toBeTruthy();
  expect(m.findFirst.mock.calls[0][0].where.expiresAt.gt).toBeInstanceOf(Date);
  expect(m.findMany).not.toHaveBeenCalled();
  m.deleteMany.mockResolvedValueOnce({ count: 0 });
  expect((await withdrawBetaRequest(proof)).error).toBeTruthy();
  expect(m.updateMany).not.toHaveBeenCalled();
});
it("closes only the chosen existing request, removing contact details even after approval", async () => {
  expect(await withdrawBetaRequest(proof)).toEqual({});
  expect(m.updateMany).toHaveBeenCalledWith({
    where: { id: proof.id, email, createdAt: { lte: createdAt }, status: { in: ["PENDING", "APPROVED"] } },
    data: { name: null, email: null, message: null, status: "DECLINED", reviewedAt: expect.any(Date) },
  });
  m.updateMany.mockResolvedValueOnce({ count: 0 });
  expect((await withdrawBetaRequest(proof)).error).toBeTruthy();
});
