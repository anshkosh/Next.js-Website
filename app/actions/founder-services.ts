"use server";

import { db } from "@/lib/db";
import { recordStaffActivity } from "@/lib/staff-activity";
import { getStaffSession } from "@/lib/staff-session";
import { revalidateSavedPath } from "@/lib/cache-after-save";
import { hasFeatureCapacity } from "@/lib/founder-services";

function refresh() {
  for (const path of ["/admin/startups", "/admin/moderation", "/discover", "/startup-wall", "/startups/[slug]"]) revalidateSavedPath(path);
}

export async function setPaidFeature(id: string, start: string | null) {
  const session = await getStaffSession({ adminOnly: true });
  if (!session) return { error: "Unauthorized" };
  try {
    const from = start === null ? null : new Date(start);
    if (from && (!Number.isFinite(from.getTime()) || from.getTime() < Date.now() - 60_000)) return { error: "Choose a valid current or future start date." };
    const until = from ? new Date(from.getTime() + 7 * 86400_000) : null;
    const result = await db.$transaction(async tx => {
      // Serialize all paid placement changes, including future reservations.
      await tx.$queryRaw`SELECT pg_advisory_xact_lock(78234019)::text`;
      const startup = await tx.startup.findUnique({ where: { id }, select: { status: true } });
      if (!startup || (from && startup.status !== "LIVE")) return { error: "Only published startups can be featured." };
      if (from && until) {
        const overlaps = await tx.startup.findMany({
          where: { id: { not: id }, status: "LIVE", featuredFrom: { lt: until }, featuredUntil: { gt: from } },
          select: { featuredFrom: true, featuredUntil: true },
        });
        if (!hasFeatureCapacity(overlaps, from, until)) return { error: "Three startups are already featured during this period." };
      }
      await tx.startup.update({ where: { id }, data: { featuredFrom: from, featuredUntil: until } });
      return { success: true };
    });
    if (result.success) {
      await recordStaffActivity(session.user, from ? "Set paid placement" : "Removed paid placement", { kind: "startup", id });
      refresh();
    }
    return result;
  } catch { return { error: "Could not save the placement. Please try again." }; }
}

export async function setPriorityReview(id: string, enabled: boolean) {
  const session = await getStaffSession();
  if (!session) return { error: "Unauthorized" };
  try {
    const result = await db.startup.updateMany({
      where: { id, status: "PENDING_REVIEW", priorityReview: { not: enabled } },
      data: { priorityReview: enabled, priorityReviewAt: enabled ? new Date() : null },
    });
    if (!result.count) return { error: "This submission has changed. Refresh the queue." };
    await recordStaffActivity(session.user, enabled ? "Marked as priority review" : "Removed priority review", { kind: "startup", id });
    refresh();
    return { success: true };
  } catch { return { error: "Could not save priority. Please try again." }; }
}
