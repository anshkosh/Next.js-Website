"use server";
import { validStaffRemovalReason } from "@/lib/removal-reason";
import { recordStaffActivity } from "@/lib/staff-activity";
import { getCurrentSession, getStaffSession } from "@/lib/staff-session";
import { deleteRemovedStartup, removeContentRecord, restoreContentRecord, type RemovalKind } from "@/lib/content-removal";
import { getSettingValue } from "@/app/actions/settings.actions";
import { revalidatePath } from "next/cache";
const kindLabel = { STARTUP: "startup", UPDATE: "update", JOURNAL: "story" } as const;
function refresh() {
  for (const p of ["/", "/dashboard", "/admin/startups", "/admin/content-review", "/admin/founder-journal", "/admin/removals", "/sitemap.xml"]) revalidatePath(p);
  revalidatePath("/startups/[slug]", "page");
  revalidatePath("/founder-journal/[id]/[slug]", "page");
}
export async function removeAsStaff(kind: RemovalKind, id: string, reason: string) {
  if (!validStaffRemovalReason(reason)) return { error: "Enter a reason of at least three words and at most 500 characters." };
  if (!["STARTUP", "UPDATE", "JOURNAL"].includes(kind)) return { error: "Invalid item." };
  const staff = await getStaffSession({ adminOnly: kind === "STARTUP" });
  if (!staff) return { error: "Staff access required." };
  try {
    const r = await removeContentRecord(kind, id, staff.user.id, reason);
    if ("success" in r && r.success) { await recordStaffActivity(staff.user, `Removed ${kindLabel[kind]}`, { name: r.name, subjectId: r.subjectId, kind: kindLabel[kind], id }, reason); refresh(); }
    return r;
  }
  catch { return { error: "Removal failed. Refresh and try again." }; }
}
export async function restoreAsStaff(id: string) {
  const staff = await getStaffSession();
  if (!staff) return { error: "Staff access required to restore." };
  const { db } = await import("@/lib/db");
  const removal = await db.contentRemoval.findUnique({ where: { id }, select: { kind: true, targetId: true, actorId: true } });
  if (staff.user.role !== "admin") {
    if (!removal || removal.kind === "STARTUP" || removal.actorId !== staff.user.id) return { error: "Admin access required to restore." };
  }
  try {
    const r = await restoreContentRecord(id, staff.user.id);
    if (removal && "success" in r && r.success) { const kind = kindLabel[removal.kind as RemovalKind]; await recordStaffActivity(staff.user, `Restored ${kind}`, { kind, id: removal.targetId }); refresh(); }
    return r;
  }
  catch { return { error: "Restore failed." }; }
}
export async function deleteStartupForever(removalId: string, typedName: string) {
  const staff = await getStaffSession({ adminOnly: true });
  if (!staff) return { error: "Admin access required." };
  try { const r = await deleteRemovedStartup(removalId, typedName); if ("success" in r) { await recordStaffActivity(staff.user, "Deleted startup forever", { name: typedName.trim(), subjectId: r.founderId }); refresh(); } return r; }
  catch { return { error: "The startup could not be deleted. Nothing was changed." }; }
}
export async function restoreOwnStartup(id: string) {
  const session = await getCurrentSession();
  if (!session?.user.emailVerified || session.user.banned) return { error: "Sign in required." };
  try { const limit = Math.max(1, parseInt(await getSettingValue("max_startups_per_user", "1"), 10) || 1); const r = await restoreContentRecord(id, session.user.id, true, limit); if ("success" in r && r.success) refresh(); return r; }
  catch { return { error: "Restore failed." }; }
}
