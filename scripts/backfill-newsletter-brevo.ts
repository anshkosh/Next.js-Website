import { loadEnvConfig } from "@next/env";
import { z } from "zod";

loadEnvConfig(process.cwd());

async function main() {
  const { db } = await import("../lib/db");
  const { activeNewsletterWhere } = await import("../lib/newsletter");
  const { lockNewsletterEmail, syncNewsletterSubscriber } = await import("../lib/brevo-marketing");
  try {
    const withdrawIndex = process.argv.indexOf("--withdraw");
    if (withdrawIndex !== -1) {
      const email = z.string().trim().toLowerCase().email().parse(process.argv[withdrawIndex + 1]);
      if (!process.argv.includes("--execute")) throw new Error("Withdrawal requires --execute");
      const { withdrawNewsletter, retryNewsletterSync } = await import("../lib/brevo-marketing");
      await withdrawNewsletter(email);
      await retryNewsletterSync();
      console.log("Withdrawal recorded.");
      return;
    }
    const count = await db.newsletterSubscriber.count({ where: { ...activeNewsletterWhere, brevoSyncState: null } });
    console.log(`${count} confirmed, active subscribers eligible for backfill.`);
    if (!process.argv.includes("--execute")) return;
    const rows = await db.newsletterSubscriber.findMany({ where: { ...activeNewsletterWhere, brevoSyncState: null }, select: { id: true, email: true } });
    for (const row of rows) {
      const marked = await db.$transaction(async tx => {
        await lockNewsletterEmail(tx, row.email);
        return tx.newsletterSubscriber.updateMany({ where: { id: row.id, ...activeNewsletterWhere, brevoSyncState: null }, data: { brevoSyncState: "pending_add" } });
      });
      if (marked.count) await syncNewsletterSubscriber(row.id);
    }
    console.log("Backfill queued and attempted. The sync worker retries failures.");
  } finally { await db.$disconnect(); }
}
main().catch(() => { console.error("Newsletter maintenance failed. Check configuration and database access."); process.exitCode = 1; });
