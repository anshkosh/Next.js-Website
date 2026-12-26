"use server";
import { db } from "@/lib/db";
import { revalidatePath } from "next/cache";
import { lockFounderEntry, publishFounderRevision } from "@/lib/journal-publication";
import { recordStaffActivity } from "@/lib/staff-activity";
import { getStaffSession } from "@/lib/staff-session";

async function reviewer() {
  return (await getStaffSession())?.user ?? null;
}
function refreshJournal() {
  revalidatePath("/"); revalidatePath("/leaderboard");
  revalidatePath("/admin/founder-journal"); revalidatePath("/dashboard/journal"); revalidatePath("/sitemap.xml");
  revalidatePath("/founder-journal/[id]/[slug]", "page"); revalidatePath("/startups/[slug]", "page");
}
export async function reviewFounderEntry(id: string, version: number, decision: "APPROVE" | "CHANGES", notes = "") {
  const user = await reviewer();
  if (!user) return { error: "Reviewer access required." };
  if (typeof id !== "string" || id.length > 100 || !Number.isSafeInteger(version) || !["APPROVE", "CHANGES"].includes(decision)) return { error: "Invalid review." };
  if (typeof notes !== "string" || notes.length > 2000 || decision === "CHANGES" && !notes.trim()) return { error: "Add a note explaining the changes needed (up to 2,000 characters)." };
  try {
    const result = await db.$transaction(async tx => {
      const first = await tx.founderJournalRevision.findUnique({ where: { id } });
      if (!first) return { error: "Submission no longer available." };
      await lockFounderEntry(tx, first.entryId);
      const revision = await tx.founderJournalRevision.findUnique({ where: { id }, include: { entry: true } });
      if (!revision || revision.version !== version || revision.entry.visibility !== "PUBLIC" || !["PENDING_REVIEW", "SCHEDULED"].includes(revision.status)) return { error: "This submission changed. Refresh before reviewing it." };
      const now = new Date();
      if (decision === "APPROVE" && revision.status !== "PENDING_REVIEW") return { error: "This entry is already approved and scheduled." };
      const changes = decision === "CHANGES" || revision.status === "PENDING_REVIEW" && revision.scheduledAt && revision.scheduledAt <= now;
      await tx.contentModeration.updateMany({ where: { kind: "JOURNAL", targetId: id }, data: { status: changes ? "REJECTED" : "APPROVED", leaseToken: null, reviewedBy: user.id, reviewedAt: now } });
      const entryId = revision.entryId;
      if (changes) {
        const note = decision === "CHANGES" ? notes.trim() : "The requested publication time passed before approval. Choose a new future time or publish after approval, then submit again.";
        await tx.founderJournalRevision.update({ where: { id }, data: { status: "CHANGES_REQUESTED", reviewerNotes: note, reviewedBy: user.id, reviewedAt: now } });
        return { success: true, entryId, returned: true, message: "Returned to the founder with a note." };
      }
      await tx.founderJournalRevision.update({ where: { id }, data: { reviewedBy: user.id, reviewedAt: now, reviewerNotes: notes.trim() || null, status: revision.scheduledAt ? "SCHEDULED" : "PENDING_REVIEW" } });
      if (!revision.scheduledAt) {
        const published = await publishFounderRevision(tx, revision, now);
        return { success: true, entryId, returned: !published, message: published ? "Approved and published." : "Returned to the founder: a live owned startup is required." };
      }
      return { success: true, entryId, returned: false, message: "Approved for scheduled publication." };
    });
    if ("error" in result) return { error: result.error };
    await recordStaffActivity(user, result.returned ? "Returned founder story" : "Approved founder story", { kind: "story", id: result.entryId }, notes);
    refreshJournal(); return { success: true, message: result.message };
  } catch { return { error: "The review could not be saved. Refresh and try again." }; }
}
