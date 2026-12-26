"use server";

import { db } from "@/lib/db";
import { revalidateSavedPath } from "@/lib/cache-after-save";
import { logger } from "@/lib/logger";
import {
  FeaturedStartupError, featurePermanentStartup, featureLatestLiveStartup, placePublicStartup,
  removeFeaturedEntry, setFeaturedEntryOrder, reorderFeaturedEntries,
} from "@/lib/featured-startup-store";
import { recordStaffActivity } from "@/lib/staff-activity";
import { getStaffSession } from "@/lib/staff-session";

type FeaturedResult = { success: true; error?: never } | { error: string; success?: never };

async function moderator() {
  return (await getStaffSession())?.user ?? null;
}
function refreshFeatured() {
  for (const path of ["/admin/featured", "/startup-wall"]) revalidateSavedPath(path);
}
function failure(error: unknown, message: string) {
  if (error instanceof FeaturedStartupError) return { error: error.message };
  logger.error(message, error);
  return { error: message };
}

export async function addFeaturedStartup(startupId: string, sortOrder?: number): Promise<FeaturedResult> {
  const staff = await moderator();
  if (!staff) return { error: "Unauthorized" };
  try {
    await featurePermanentStartup(startupId, sortOrder);
    await recordStaffActivity(staff, "Added to Startup Wall", { kind: "startup", id: startupId });
    refreshFeatured();
    return { success: true };
  } catch (error) { return failure(error, "Failed to add Wall startup"); }
}

export async function addAdminWallPlacement(startupId: string): Promise<FeaturedResult> {
  const session = await getStaffSession({ adminOnly: true });
  if (!session) return { error: "Unauthorized" };
  try {
    await placePublicStartup(startupId);
    await recordStaffActivity(session.user, "Added to Startup Wall", { kind: "startup", id: startupId }, "Admin placement");
    refreshFeatured();
    return { success: true };
  } catch (error) { return failure(error, "Failed to add the public profile to the Wall"); }
}
export async function featureLatestStartupForOneDay(): Promise<
  { success: true; startupName: string; featuredUntil: Date } | { error: string }
> {
  const staff = await moderator();
  if (!staff) return { error: "Unauthorized" };
  try {
    const result = await featureLatestLiveStartup();
    await recordStaffActivity(staff, "Spotlighted for 24 hours", { name: result.startupName, subjectId: result.startupId });
    refreshFeatured();
    return { success: true, startupName: result.startupName, featuredUntil: result.featuredUntil };
  } catch (error) { return failure(error, "Failed to spotlight the newest eligible startup."); }
}
export async function removeFeaturedStartup(id: string): Promise<FeaturedResult> {
  const staff = await moderator();
  if (!staff) return { error: "Unauthorized" };
  try {
    const entry = await db.featuredStartup.findUnique({ where: { id }, select: { startupId: true } });
    await removeFeaturedEntry({ id });
    if (entry) await recordStaffActivity(staff, "Removed from Startup Wall", { kind: "startup", id: entry.startupId });
    refreshFeatured();
    return { success: true };
  } catch (error) { return failure(error, "Failed to remove Wall startup"); }
}
export async function unfeatureStartupById(startupId: string): Promise<FeaturedResult> {
  const staff = await moderator();
  if (!staff) return { error: "Unauthorized" };
  try {
    await removeFeaturedEntry({ startupId });
    await recordStaffActivity(staff, "Removed from Startup Wall", { kind: "startup", id: startupId });
    refreshFeatured();
    return { success: true };
  } catch (error) { return failure(error, "Failed to remove Wall startup"); }
}
export async function setFeaturedStartupSortOrder(id: string, sortOrder: number): Promise<FeaturedResult> {
  const staff = await moderator();
  if (!staff) return { error: "Unauthorized" };
  try {
    await setFeaturedEntryOrder(id, sortOrder);
    await recordStaffActivity(staff, "Changed order", { name: "Startup Wall" });
    refreshFeatured();
    return { success: true };
  } catch (error) { return failure(error, "Failed to update Wall order"); }
}
export async function reorderFeaturedStartups(orderedIds: string[]): Promise<FeaturedResult> {
  const staff = await moderator();
  if (!staff) return { error: "Unauthorized" };
  try {
    await reorderFeaturedEntries(orderedIds);
    await recordStaffActivity(staff, "Changed order", { name: "Startup Wall" });
    refreshFeatured();
    return { success: true };
  } catch (error) { return failure(error, "Failed to reorder Wall spotlights"); }
}
