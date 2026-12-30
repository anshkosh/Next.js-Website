"use server";
import { lockWallSlots, placeApprovedStartup } from "@/lib/featured-startup-store";
import { logger } from "@/lib/logger";

import { db } from "@/lib/db";
import { revalidateSavedPath as revalidatePath } from "@/lib/cache-after-save";
import { storeNotification, deliverNotification } from "@/lib/notification-outbox";
import { addFeaturedStartup, unfeatureStartupById, setFeaturedStartupSortOrder } from "./featured";
import { recordStaffActivity } from "@/lib/staff-activity";
import { getStaffSession } from "@/lib/staff-session";

export async function approveStartup(id: string) {
  const session = await getStaffSession();

  if (!session) {
    return { error: "Unauthorized" };
  }

  try {
    const { event } = await db.$transaction(async tx => {
    await lockWallSlots(tx);
    const startup = await tx.startup.update({
      where: { id, status: "PENDING_REVIEW" },
      data: {
        status: "LIVE",
        priorityReview: false,
        priorityReviewAt: null,
        reviewedBy: session.user.id,
        reviewedAt: new Date(),
      },
      include: { founder: true }
    });

    await placeApprovedStartup(tx, id);
    const event = await storeNotification(tx, "email", "startup_approved", {
      template: "startup_approved",
      to: startup.founder.email,
      data: {
        startupName: startup.name,
        slug: startup.slug,
      }
    });

    return { event };
    });
    const delivered = await deliverNotification(event.id);
    await recordStaffActivity(session.user, "Approved startup", { kind: "startup", id });
    revalidatePath("/admin/featured");
    revalidatePath("/startup-wall");
    revalidatePath("/admin/moderation");
    revalidatePath("/");
    
    return { success: true, ...(!delivered ? { notificationPending: true } : {}) };
  } catch (error) {
    logger.error("Approve startup error:", error);
    return { error: "Failed to approve startup" };
  }
}

export async function rejectStartup(formData: FormData) {
  const session = await getStaffSession();

  if (!session) {
    return { error: "Unauthorized" };
  }

  const id = formData.get("id") as string;
  const adminNotes = formData.get("adminNotes") as string;

  if (!id || !adminNotes || adminNotes.trim() === "") {
    return { error: "Admin notes are required for rejection" };
  }

  try {
    const { event } = await db.$transaction(async tx => {
    const startup = await tx.startup.update({
      where: { id, status: "PENDING_REVIEW" },
      data: {
        status: "REJECTED",
        priorityReview: false,
        priorityReviewAt: null,
        adminNotes,
        reviewedBy: session.user.id,
        reviewedAt: new Date(),
      },
      include: { founder: true }
    });

    const event = await storeNotification(tx, "email", "startup_rejected", {
      template: "startup_rejected",
      to: startup.founder.email,
      data: {
        startupName: startup.name,
        startupId: startup.id,
        notes: adminNotes,
      }
    });

    return { event };
    });
    const delivered = await deliverNotification(event.id);
    await recordStaffActivity(session.user, "Rejected startup", { kind: "startup", id }, adminNotes);
    revalidatePath("/admin/moderation");
    
    return { success: true, ...(!delivered ? { notificationPending: true } : {}) };
  } catch (error) {
    logger.error("Reject startup error:", error);
    return { error: "Failed to reject startup" };
  }
}

export async function suspendStartup(id: string, reason: string) {
  if (typeof reason !== "string" || reason.trim().length < 5 || reason.length > 500) return { error: "Enter a reason of 5 to 500 characters." };
  const session = await getStaffSession({ adminOnly: true });

  if (!session) {
    return { error: "Unauthorized. Admin role required." };
  }

  try {
    const startup = await db.startup.findUnique({ where: { id }, select: { status: true } });
    if (!startup || startup.status === "SUSPENDED") return { error: "This startup is already suspended or removed." };
    await db.startup.update({
      where: { id, status: startup.status },
      data: { status: "SUSPENDED", suspendedFrom: startup.status, suspensionReason: reason.trim() },
    });

    await recordStaffActivity(session.user, "Suspended startup", { kind: "startup", id }, reason);
    revalidatePath("/admin/startups");
    revalidatePath("/");
    
    return { success: true };
  } catch (error) {
    logger.error("Suspend startup error:", error);
    return { error: "Failed to suspend startup" };
  }
}

export async function unsuspendStartup(id: string) {
  const session = await getStaffSession({ adminOnly: true });

  if (!session) {
    return { error: "Unauthorized. Admin role required." };
  }

  try {
    if (await db.contentRemoval.findFirst({ where: { kind: "STARTUP", targetId: id, restoredAt: null } })) return { error: "Restore this startup from removed content first." };
    const startup = await db.startup.findUnique({ where: { id }, select: { status: true, suspendedFrom: true } });
    if (startup?.status !== "SUSPENDED") return { error: "This startup is not suspended." };
    await db.startup.update({
      where: { id, status: "SUSPENDED" },
      // Suspended before the earlier status was recorded: review it rather than publish it.
      data: { status: startup.suspendedFrom ?? "PENDING_REVIEW", suspendedFrom: null, suspensionReason: null },
    });

    await recordStaffActivity(session.user, "Lifted suspension", { kind: "startup", id });
    revalidatePath("/admin/startups");
    revalidatePath("/admin/moderation");
    revalidatePath("/");
    
    return { success: true };
  } catch (error) {
    logger.error("Unsuspend startup error:", error);
    return { error: "Failed to unsuspend startup" };
  }
}

// Old clients use these names; all feature writes share the same checked service.
export async function featureStartup(startupId: string, sortOrder: number = 0) {
  return addFeaturedStartup(startupId, sortOrder);
}

export async function unfeatureStartup(startupId: string) {
  return unfeatureStartupById(startupId);
}

export async function updateFeaturedSortOrder(featuredId: string, sortOrder: number) {
  return setFeaturedStartupSortOrder(featuredId, sortOrder);
}

