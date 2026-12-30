import { db } from "@/lib/db";
import { logger } from "@/lib/logger";

type Subject =
  | { kind: "startup" | "user" | "comment" | "update" | "story"; id: string }
  | { name: string; subjectId?: string; kind?: string; id?: string };

type Actor = { id: string; name?: string | null; role?: string | null };

// subjectId identifies the owning account or startup for account erasure.
async function describe(subject: Subject): Promise<{ target: string; subjectId?: string; subjectKind?: string; itemId?: string }> {
  if ("name" in subject) return { target: subject.name, subjectId: subject.subjectId, subjectKind: subject.kind, itemId: subject.id };
  const { kind, id } = subject;
  const context = { subjectKind: kind, itemId: id };
  if (kind === "startup") return { ...context, target: (await db.startup.findUnique({ where: { id }, select: { name: true } }))?.name ?? "Unknown startup", subjectId: id };
  if (kind === "user") return { ...context, target: (await db.user.findUnique({ where: { id }, select: { name: true } }))?.name ?? "Unknown user", subjectId: id };
  if (kind === "comment") {
    const row = await db.comment.findUnique({ where: { id }, select: { startupId: true, startup: { select: { name: true } } } });
    return { ...context, target: row ? `Comment on ${row.startup.name}` : "Unknown comment", subjectId: row?.startupId };
  }
  if (kind === "update") {
    const row = await db.startupUpdate.findUnique({ where: { id }, select: { title: true, startupId: true } });
    return { ...context, target: row?.title ?? "Unknown update", subjectId: row?.startupId };
  }
  const row = await db.founderJournalEntry.findUnique({ where: { id }, select: { title: true, authorId: true } });
  return { ...context, target: row?.title ?? "Unknown story", subjectId: row?.authorId };
}

/** Call after saving. Logging failures must not make a saved change look failed. */
export async function recordStaffActivity(actor: Actor, action: string, subject: Subject, detail?: string | null) {
  try {
    const { target, subjectId, subjectKind, itemId } = await describe(subject);
    const identity = actor.name !== undefined && actor.role !== undefined ? actor
      : await db.user.findUnique({ where: { id: actor.id }, select: { name: true, role: true } });
    await db.staffActivity.create({ data: {
      actorId: actor.id, actorName: identity?.name?.slice(0, 200) ?? null,
      actorRole: identity?.role?.slice(0, 40) ?? null,
      subjectKind: subjectKind ?? null, itemId: itemId ?? null,
      action, target: target.slice(0, 200), subjectId: subjectId ?? null, detail: detail?.trim().slice(0, 500) || null,
    } });
  } catch (error) {
    logger.error("Staff activity could not be recorded", error);
  }
}
