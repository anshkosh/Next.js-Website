import { isolatedE2E } from "./isolated-e2e";
import { timingSafeEqual } from "node:crypto";
import { db } from "@/lib/db";
import type { Prisma } from "@prisma/client";

function config() {
  const key = process.env.BREVO_MARKETING_API_KEY;
  const raw = process.env.BREVO_NEWSLETTER_LIST_ID;
  const listId = Number(raw);
  if (!key || !raw || !Number.isSafeInteger(listId) || listId < 1) throw new Error("Marketing Brevo configuration unavailable");
  return { key, listId };
}

export function validMarketingWebhook(header: string | null) {
  const secret = process.env.BREVO_MARKETING_WEBHOOK_TOKEN;
  if (!secret || secret.length < 32 || !header) return false;
  const expected = Buffer.from(`Bearer ${secret}`);
  const received = Buffer.from(header);
  return expected.length === received.length && timingSafeEqual(expected, received);
}

export async function updateMarketingContact(email: string, action: "add" | "remove") {
  const { key, listId } = config();
  if (isolatedE2E()) return;
  const path = action === "add" ? "/v3/contacts" : `/v3/contacts/lists/${listId}/contacts/remove`;
  const body = action === "add" ? { email, listIds: [listId], updateEnabled: true } : { emails: [email] };
  const response = await fetch("https://api.brevo.com" + path, {
    method: "POST", headers: { "api-key": key, "Content-Type": "application/json" },
    body: JSON.stringify(body), signal: AbortSignal.timeout(10000),
  });
  // A missing contact is already absent from the marketing list.
  if (!response.ok && !(action === "remove" && response.status === 404)) throw new Error(`Marketing contact sync failed (${response.status})`);
}

export async function lockNewsletterEmail(tx: Prisma.TransactionClient, email: string) {
  await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtext(${"brevo-newsletter:" + email.toLowerCase()}))::text`;
}

export async function syncNewsletterSubscriber(id: string) {
  const initial = await db.newsletterSubscriber.findUnique({ where: { id }, select: { email: true } });
  if (!initial) return;
  await db.$transaction(async tx => {
    await lockNewsletterEmail(tx, initial.email);
    const row = await tx.newsletterSubscriber.findUnique({ where: { id } });
    if (!row || !["pending_add", "pending_remove"].includes(row.brevoSyncState || "")) return;
    const state = row.brevoSyncState!;
    if (state === "pending_add" && (!row.confirmedAt || row.unsubscribedAt)) return;
    try {
      await updateMarketingContact(row.email, state === "pending_add" ? "add" : "remove");
      await tx.newsletterSubscriber.update({ where: { id }, data: { brevoSyncState: state === "pending_add" ? "synced" : "removed", brevoSyncAttempts: 0, brevoNextAttemptAt: null } });
    } catch {
      await tx.newsletterSubscriber.update({ where: { id }, data: { brevoSyncAttempts: { increment: 1 }, brevoNextAttemptAt: new Date(Date.now() + Math.min(3600000, 30000 * 2 ** Math.min(row.brevoSyncAttempts, 7))) } });
    }
  }, { timeout: 20000 });
}

export async function retryNewsletterSync() {
  const rows = await db.newsletterSubscriber.findMany({ where: { brevoSyncState: { in: ["pending_add", "pending_remove"] },
    OR: [{ brevoNextAttemptAt: null }, { brevoNextAttemptAt: { lte: new Date() } }] }, select: { id: true }, take: 50 });
  for (const row of rows) await syncNewsletterSubscriber(row.id);
  return { attempted: rows.length };
}

export async function withdrawNewsletter(email: string, eventTime = new Date()) {
  const normalized = email.trim().toLowerCase();
  return db.$transaction(async tx => {
    await lockNewsletterEmail(tx, normalized);
    const result = await tx.newsletterSubscriber.updateMany({ where: { email: normalized, unsubscribedAt: null,
      confirmedAt: { not: null, lte: eventTime } },
      data: { unsubscribedAt: eventTime, brevoSyncState: "pending_remove", brevoNextAttemptAt: null, brevoSyncAttempts: 0 } });
    return result.count;
  });
}
