import { db } from "@/lib/db";
import { logger } from "@/lib/logger";

type Subject =
  | { kind: "startup" | "user" | "comment" | "update" | "story"; id: string }
  // For things that are gone, or that have no owner.
  | { name: string; subjectId?: string };

// subjectId is the account or startup the entry is about, so erasing an account can clear it.
async function describe(subject: Subject): Promise<{ target: string; subjectId?: string }> {
  if ("name" in subject) return { target: subject.name, subjectId: subject.subjectId };
  const { kind, id } = subject;
  if (kind === "startup") return { target: (await db.startup.findUnique({ where: { id }, select: { name: true } }))?.name ?? "Unknown startup", subjectId: id };
  if (kind === "user") return { target: (await db.user.findUnique({ where: { id }, select: { name: true } }))?.name ?? "Unknown user", subjectId: id };
  if (kind === "comment") {
    const row = await db.comment.findUnique({ where: { id }, select: { startupId: true, startup: { select: { name: true } } } });
    return { target: row ? `Comment on ${row.startup.name}` : "Unknown comment", subjectId: row?.startupId };
  }
  if (kind === "update") {
    const row = await db.startupUpdate.findUnique({ where: { id }, select: { title: true, startupId: true } });
    return { target: row?.title ?? "Unknown update", subjectId: row?.startupId };
  }
  const row = await db.founderJournalEntry.findUnique({ where: { id }, select: { title: true, authorId: true } });
  return { target: row?.title ?? "Unknown story", subjectId: row?.authorId };
}

/** Call after the change is saved. A logging failure must not make a saved change look failed. */
export async function recordStaffActivity(actor: { id: string }, action: string, subject: Subject, detail?: string | null) {
  try {
    const { target, subjectId } = await describe(subject);
    await db.staffActivity.create({ data: {
      actorId: actor.id, action, target: target.slice(0, 200), subjectId: subjectId ?? null, detail: detail?.trim().slice(0, 500) || null,
    } });
  } catch (error) {
    logger.error("Staff activity could not be recorded", error);
  }
}
