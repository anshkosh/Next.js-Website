"use server";
import { db } from "@/lib/db";
import { getStaffSession } from "@/lib/staff-session";
import { removeAsStaff } from "./content-removal.actions";
import { setCommentModerationStatus, deleteCommentAsStaff } from "./moderation-controls.actions";
import { reviewContent } from "./content-moderation.actions";
import { reviewFounderEntry } from "./founder-journal-review.actions";
import { approveStartup, suspendStartup } from "./admin.actions";

export type BulkKind = "comments" | "content" | "journal" | "startups";
export type BulkAction = "approve" | "hide" | "delete";
export async function runAdminBulk(kind: BulkKind, action: BulkAction, ids: string[], reason: string) {
  const staff = await getStaffSession();
  if (!staff) return { error: "Staff access required." };
  if (!["comments","content","journal","startups"].includes(kind) || !["approve","hide","delete"].includes(action) || !Array.isArray(ids) || ids.length < 1 || ids.length > 50 || new Set(ids).size !== ids.length || ids.some(id => typeof id !== "string" || !id || id.length > 128)) return { error: "Invalid selection." };
  if (action !== "approve" && (typeof reason !== "string" || reason.trim().length < 5 || reason.length > 500)) return { error: "Enter a reason of 5 to 500 characters." };
  if (kind === "startups" && action !== "approve" && staff.user.role !== "admin") return { error: "Admin access required." };
  let done = 0; const failed: string[] = [];
  for (const id of ids) {
    try {
      let result: object;
      if (kind === "comments") {
        if (action === "delete") result = await deleteCommentAsStaff(id, reason);
        else {
          const row = await db.comment.findUnique({ where: { id }, select: { status: true, deletedAt: true } });
          if (!row || row.deletedAt) { failed.push(id); continue; }
          result = await setCommentModerationStatus(id, row.status, action === "approve" ? "APPROVED" : "REJECTED", reason);
        }
      } else if (kind === "startups") {
        result = action === "approve" ? await approveStartup(id) : action === "hide" ? await suspendStartup(id, reason) : await removeAsStaff("STARTUP", id, reason);
      } else if (kind === "journal") {
        const row = await db.founderJournalRevision.findUnique({ where: { id }, select: { entryId: true, version: true } });
        if (!row) { failed.push(id); continue; }
        result = action === "delete" ? await removeAsStaff("JOURNAL", row.entryId, reason) : await reviewFounderEntry(id, row.version, action === "approve" ? "APPROVE" : "CHANGES", reason);
      } else {
        const row = await db.contentModeration.findUnique({ where: { id }, select: { kind: true, targetId: true, contentHash: true } });
        if (!row || row.kind === "JOURNAL") { failed.push(id); continue; }
        if (action === "delete") {
          result = row.kind === "UPDATE" ? await removeAsStaff("UPDATE", row.targetId, reason) : row.kind === "COMMENT" ? await deleteCommentAsStaff(row.targetId, reason) : { error: "Delete replies from their discussion." };
        } else result = await reviewContent(id, row.contentHash, action === "approve");
      }
      if ("error" in result && result.error) failed.push(id); else done++;
    } catch { failed.push(id); }
  }
  return { done, failed };
}
