"use server";

import { createHash, randomBytes, randomUUID } from "node:crypto";
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { sendEmail } from "@/lib/email/adapter";
import { clientIp } from "@/lib/utils/client-ip";
import { checkRateLimit } from "@/lib/utils/rate-limit";
import { verifyTurnstileToken } from "@/lib/utils/turnstile";

const address = z.string().trim().toLowerCase().email().max(254);
const digest = (text: string) => createHash("sha256").update(text).digest("hex");
const identifier = (email: string, code: string) => "beta-withdrawal:" + digest(email + ":" + code);
const unavailable = { error: "Please try again later or email hello@anshkosh.com for help." };
const invalid = { error: "The code is invalid or expired. Check your email or request a new code." };

export async function requestWithdrawalCode(input: unknown): Promise<{ error?: string }> {
  const parsed = z.object({ email: address, token: z.string().min(1).max(2048) }).safeParse(input);
  if (!parsed.success) return { error: "Enter your email and complete the security check." };
  const { email, token } = parsed.data;
  try {
    if (!await verifyTurnstileToken(token)) return { error: "Please repeat the security check." };
    const ip = clientIp(await headers());
    if (!await checkRateLimit("beta-withdrawal:ip:" + digest(ip), 8, 3600) ||
        !await checkRateLimit("beta-withdrawal:email:" + digest(email), 3, 3600)) return unavailable;

    // Verify mailbox control before looking up any applications. No address or raw code in storage.
    const code = randomBytes(16).toString("hex");
    const id = randomUUID();
    await db.verification.create({ data: {
      id, identifier: identifier(email, code), value: "beta-withdrawal",
      expiresAt: new Date(Date.now() + 15 * 60_000),
    } });
    try {
      const text = "Enter this code on the Anshkosh beta withdrawal form to choose a request to withdraw. " +
        "It expires in 15 minutes. Do not share it. If you did not request it, ignore this email.";
      await sendEmail({ to: email, subject: "Your Anshkosh beta withdrawal code",
        text: text + "\n\n" + code, html: "<p>" + text + "</p><p><strong>" + code + "</strong></p>" });
    } catch {
      await db.verification.deleteMany({ where: { id } });
      return unavailable;
    }
    return {};
  } catch { return unavailable; }
}

const proof = z.object({ email: address, code: z.string().trim().toLowerCase().regex(/^[a-f0-9]{32}$/) });
const proofWhere = ({ email, code }: z.infer<typeof proof>) => ({
  identifier: identifier(email, code), value: "beta-withdrawal", expiresAt: { gt: new Date() },
});

export async function listWithdrawalChoices(input: unknown): Promise<{
  error?: string; choices?: { id: string; name: string; slug: string }[];
}> {
  const parsed = proof.safeParse(input);
  if (!parsed.success) return invalid;
  try {
    const verified = await db.verification.findFirst({ where: proofWhere(parsed.data), select: { createdAt: true } });
    if (!verified) return invalid;
    const rows = await db.betaTesterRequest.findMany({
      where: { email: parsed.data.email, createdAt: { lte: verified.createdAt }, status: { in: ["PENDING", "APPROVED"] } },
      select: { id: true, program: { select: { startup: { select: { name: true, slug: true } } } } },
    });
    return { choices: rows.map(row => ({ id: row.id, ...row.program.startup })) };
  } catch { return unavailable; }
}

export async function withdrawBetaRequest(input: unknown): Promise<{ error?: string }> {
  const parsed = proof.extend({ id: z.string().min(1).max(128) }).safeParse(input);
  if (!parsed.success) return invalid;
  try {
    const result = await db.$transaction(async tx => {
      const where = proofWhere(parsed.data);
      const verified = await tx.verification.findFirst({ where, select: { id: true, createdAt: true } });
      if (!verified) return invalid;
      const consumed = await tx.verification.deleteMany({ where: { ...where, id: verified.id } });
      if (consumed.count !== 1) return invalid;
      // A concurrent founder approval must still be withdrawable. Never touch a later reapplication.
      const closed = await tx.betaTesterRequest.updateMany({
        where: { id: parsed.data.id, email: parsed.data.email, createdAt: { lte: verified.createdAt },
          status: { in: ["PENDING", "APPROVED"] } },
        data: { status: "DECLINED", reviewedAt: new Date(), name: null, email: null, message: null },
      });
      return closed.count === 1 ? {} : { error: "This request is no longer available. Request a fresh code to check again." };
    });
    if (!("error" in result)) revalidatePath("/startup/[id]/beta-testers", "page");
    return result;
  } catch { return unavailable; }
}
