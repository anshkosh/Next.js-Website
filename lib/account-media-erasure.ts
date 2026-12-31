import { DeleteObjectCommand } from "@aws-sdk/client-s3";
import { db } from "./db";
import { r2 } from "./storage/r2";

// Only recorded application uploads; never operations backups or arbitrary keys.
export function isErasableUploadKey(key: string) {
  return /^(logos|gallery|founders|pitch-decks|journal|update-images|founder-journal)\/[a-zA-Z0-9._/-]+$/.test(key)
    && key.split("/").every(part => part && part !== "." && part !== "..");
}
export async function eraseQueuedAccountMedia() {
  // Filter before limiting so held objects cannot starve unrelated erasures.
  const pending = await db.$queryRaw<{ id: string; userId: string }[]>`
    SELECT id, "userId" FROM "MediaUpload"
    WHERE "erasureRequestedAt" IS NOT NULL AND NOT public.queued_upload_held(id)
    ORDER BY "erasureAttempts", "erasureRequestedAt" LIMIT 20`;
  let removed = 0;
  for (const record of pending) {
    try {
      removed += await db.$transaction(async tx => {
        await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtext(${`uploads:${record.userId}`}))::text`;
        const upload = await tx.mediaUpload.findUnique({ where: { id: record.id } });
        if (!upload?.erasureRequestedAt) return 0;
        if (!isErasableUploadKey(upload.key)) throw new Error("Unsupported queued upload key");
        const [check] = await tx.$queryRaw<{ held: boolean }[]>`SELECT public.queued_upload_held(${record.id}) AS held`;
        if (check?.held !== false) return 0;
        await r2.send(new DeleteObjectCommand({ Bucket: process.env.R2_BUCKET_NAME, Key: upload.key }), { abortSignal: AbortSignal.timeout(10000) });
        await tx.mediaUpload.delete({ where: { id: upload.id } });
        return 1;
      }, { timeout: 15000 });
    } catch {
      // Rotate failed records behind untouched work; keep retrying without logging private keys.
      await db.mediaUpload.updateMany({ where: { id: record.id, erasureRequestedAt: { not: null } }, data: { erasureAttempts: { increment: 1 } } }).catch(() => {});
    }
  }
  return { attempted: pending.length, removed, remainingFromBatch: pending.length - removed };
}
