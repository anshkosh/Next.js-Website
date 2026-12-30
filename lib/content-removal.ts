import type { Prisma, StartupStatus, CommentStatus } from "@prisma/client";
import { db } from "@/lib/db";
import { removedStartupIds } from "@/lib/removed-startups";
export type RemovalKind = "STARTUP" | "UPDATE" | "JOURNAL";
export const validRemovalReason = (r: unknown): r is string => typeof r === "string" && r.trim().length >= 5 && r.trim().length <= 500;
const validId = (id: unknown): id is string => typeof id === "string" && id.length > 0 && id.length <= 128;
type Snapshot = { status?: string; visibility?: string; publishedAt?: string | null; approvedAt?: string | null; revisionId?: string; revisionStatus?: string };
async function lock(tx: Prisma.TransactionClient, kind: RemovalKind, id: string) {
  await tx.$queryRawUnsafe("SELECT 1 FROM pg_advisory_xact_lock(hashtext($1))", kind + ":" + id);
}
export async function removeContentRecord(kind: RemovalKind, id: string, actorId: string, reason: string, ownerId?: string) {
  if (!validId(id) || !validRemovalReason(reason)) return { error: "Enter a reason of 5 to 500 characters." };
  return db.$transaction(async tx => {
    await lock(tx, kind, id);
    if (await tx.contentRemoval.findFirst({ where: { kind, targetId: id, restoredAt: null } })) return { error: "This item has already been removed." };
    let snapshot: Snapshot;
    let name: string;
    let target = id;
    let subjectId = id;
    if (kind === "STARTUP") {
      const row = await tx.startup.findUnique({ where: { id }, select: { name: true, status: true, founderId: true } });
      if (!row || ownerId && row.founderId !== ownerId) return { error: "Startup unavailable." };
      snapshot = { status: row.status }; name = row.name;
      await tx.startup.update({ where: { id }, data: { status: "SUSPENDED" } });
    } else if (kind === "UPDATE") {
      const row = await tx.startupUpdate.findUnique({ where: { id }, select: { title: true, status: true, startupId: true } });
      if (!row) return { error: "Update unavailable." };
      snapshot = { status: row.status }; name = row.title; subjectId = row.startupId;
      await tx.startupUpdate.update({ where: { id }, data: { status: "REJECTED" } });
      await tx.startup.update({ where: { id: row.startupId }, data: { updateCount: await tx.startupUpdate.count({ where: { startupId: row.startupId, status: "APPROVED" } }) } });
    } else {
      const row = await tx.founderJournalEntry.findUnique({ where: { id }, include: { revision: true } });
      if (!row) return { error: "Journal entry unavailable." };
      snapshot = { visibility: row.visibility, publishedAt: row.publishedAt?.toISOString() ?? null, approvedAt: row.approvedAt?.toISOString() ?? null, revisionId: row.revision?.id, revisionStatus: row.revision?.status };
      name = row.title; subjectId = row.authorId; target = row.revision?.id ?? id;
      await tx.founderJournalEntry.update({ where: { id }, data: { visibility: "PRIVATE", publishedAt: null } });
      if (row.revision) await tx.founderJournalRevision.update({ where: { id: row.revision.id }, data: { status: "CHANGES_REQUESTED", scheduledAt: null, reviewerNotes: "Removed by staff." } });
    }
    if (kind !== "STARTUP") await tx.contentModeration.updateMany({ where: { kind, targetId: target }, data: { status: "REJECTED", leaseToken: null, reviewedBy: actorId, reviewedAt: new Date() } });
    const removal = await tx.contentRemoval.create({ data: { kind, targetId: id, actorId, reason: reason.trim(), snapshot: JSON.parse(JSON.stringify(snapshot)) } });
    return { success: true as const, removalId: removal.id, name, subjectId };
  });
}
export async function restoreContentRecord(id: string, actorId: string, ownerOnly = false, ownerLimit = Infinity) {
  if (!validId(id)) return { error: "Invalid removal." };
  return db.$transaction(async tx => {
    const first = await tx.contentRemoval.findUnique({ where: { id } });
    if (!first || !["STARTUP", "UPDATE", "JOURNAL"].includes(first.kind)) return { error: "Removal unavailable." };
    await lock(tx, first.kind as RemovalKind, first.targetId);
    const r = await tx.contentRemoval.findUniqueOrThrow({ where: { id } });
    if (r.restoredAt) return { error: "Already restored." };
    if (ownerOnly && (r.actorId !== actorId || r.kind !== "STARTUP" || !await tx.startup.findFirst({ where: { id: r.targetId, founderId: actorId } }))) return { error: "Unauthorized." };
    const s = r.snapshot as Snapshot;
    if (r.kind === "STARTUP" && s.status) {
      if (ownerOnly) {
        // Removed startups free the founder's allowance, so restoring one must fit it again.
        await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtext(${`startup-quota:${actorId}`}))::text`;
        const active = await tx.startup.count({ where: { founderId: actorId, id: { notIn: await removedStartupIds(tx) } } });
        if (active >= ownerLimit) return { error: "Your startup allowance is in use. Contact us to restore this startup." };
      }
      await tx.startup.update({ where: { id: r.targetId }, data: { status: s.status as StartupStatus } });
    } else if (r.kind === "UPDATE" && s.status) {
      const row = await tx.startupUpdate.update({ where: { id: r.targetId }, data: { status: s.status as CommentStatus } });
      await tx.startup.update({ where: { id: row.startupId }, data: { updateCount: await tx.startupUpdate.count({ where: { startupId: row.startupId, status: "APPROVED" } }) } });
      if (s.status === "PENDING") await tx.contentModeration.updateMany({ where: { kind: "UPDATE", targetId: row.id }, data: { status: "PENDING", nextAttemptAt: new Date(), leaseToken: null } });
    } else if (r.kind === "JOURNAL" && s.visibility) {
      await tx.founderJournalEntry.update({ where: { id: r.targetId }, data: { visibility: s.visibility, publishedAt: s.publishedAt ? new Date(s.publishedAt) : null, approvedAt: s.approvedAt ? new Date(s.approvedAt) : null } });
      if (s.revisionId && s.revisionStatus) {
        const status = ["PENDING_REVIEW", "SCHEDULED"].includes(s.revisionStatus) ? "PENDING_REVIEW" : s.revisionStatus;
        await tx.founderJournalRevision.updateMany({ where: { id: s.revisionId, entryId: r.targetId }, data: { status, scheduledAt: null } });
        if (status === "PENDING_REVIEW") await tx.contentModeration.updateMany({ where: { kind: "JOURNAL", targetId: s.revisionId }, data: { status: "PENDING", nextAttemptAt: new Date(), leaseToken: null } });
      }
    } else return { error: "Invalid saved state." };
    await tx.contentRemoval.update({ where: { id }, data: { restoredAt: new Date() } });
    return { success: true as const };
  });
}
// Permanent. Only a startup that is already removed can be deleted, after its exact name is typed.
export async function deleteRemovedStartup(removalId: string, typedName: string): Promise<{ error: string } | { success: true; founderId: string; error?: undefined }> {
  if (!validId(removalId) || typeof typedName !== "string") return { error: "Invalid removal." };
  return db.$transaction(async tx => {
    const first = await tx.contentRemoval.findUnique({ where: { id: removalId } });
    if (first?.kind !== "STARTUP") return { error: "Removal unavailable." };
    await lock(tx, "STARTUP", first.targetId);
    const removal = await tx.contentRemoval.findUnique({ where: { id: removalId } });
    if (!removal || removal.restoredAt) return { error: "This startup was already restored or deleted." };
    const startupId = removal.targetId;
    const startup = await tx.startup.findUnique({ where: { id: startupId }, select: { name: true, status: true, founderId: true } });
    if (startup?.status !== "SUSPENDED") return { error: "Startup unavailable." };
    if (typedName.trim() !== startup.name.trim()) return { error: "The name does not match." };
    // Founders keep their writing, but it can no longer be public without its startup.
    await tx.founderJournalRevision.updateMany({ where: { entry: { startupId }, status: { in: ["PENDING_REVIEW", "SCHEDULED"] } }, data: { status: "CHANGES_REQUESTED", scheduledAt: null, reviewerNotes: "The startup for this story was deleted." } });
    await tx.founderJournalEntry.updateMany({ where: { startupId }, data: { startupId: null, visibility: "PRIVATE", publishedAt: null, approvedAt: null } });
    const updates = await tx.startupUpdate.findMany({ where: { startupId }, select: { id: true } });
    await tx.contentRemoval.deleteMany({ where: { OR: [{ kind: "STARTUP", targetId: startupId }, { kind: "UPDATE", targetId: { in: updates.map(update => update.id) } }] } });
    // These four have no cascade in the database. Everything else goes with the startup.
    await tx.commentStaffEvent.deleteMany({ where: { comment: { startupId } } });
    await tx.startupRevision.deleteMany({ where: { startupId } });
    await tx.startupStaffEdit.deleteMany({ where: { startupId } });
    await tx.founderToolDraft.deleteMany({ where: { startupId } });
    // The log outlives the startup, so hand its entries to the founder: erasing that account then clears them.
    await tx.staffActivity.updateMany({ where: { subjectId: startupId }, data: { subjectId: startup.founderId } });
    await tx.startup.delete({ where: { id: startupId } });
    return { success: true as const, founderId: startup.founderId };
  }, { timeout: 30000 });
}
