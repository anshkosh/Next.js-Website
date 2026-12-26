"use server";

import { db } from "@/lib/db";
import { revalidatePath } from "next/cache";
import { recordStaffActivity } from "@/lib/staff-activity";
import { freeReviewDays } from "@/lib/review-timing";
import { getStaffSession } from "@/lib/staff-session";

/**
 * Read a single AppSetting value from the database.
 * Returns `defaultValue` when the key does not exist yet.
 */
export async function getSettingValue(key: string, defaultValue: string): Promise<string> {
  const setting = await db.appSetting.findUnique({ where: { key } });
  return setting?.value ?? defaultValue;
}

export async function updateSetting(key: string, value: string) {
  const session = await getStaffSession({ adminOnly: true });

  if (!session) {
    return { error: "Unauthorized. Admin role required." };
  }

  if (key === "free_review_timing" && !(/^\d+$/.test(value) && freeReviewDays(value))) return { error: "Enter a whole number of working days from 1 to 60." };
  if (key === "upvote_milestones") {
    try { const n: unknown = JSON.parse(value); if (!Array.isArray(n) || n.length > 30 || n.some(v => !Number.isSafeInteger(v) || v < 1 || v > 1000000) || new Set(n).size !== n.length) return { error: "Enter distinct positive whole-number milestones." }; } catch { return { error: "Invalid milestones." }; }
  }
  try {
    await db.appSetting.upsert({
      where: { key },
      update: { value },
      create: { key, value },
    });

    await recordStaffActivity(session.user, "Changed setting", { name: key.replaceAll("_", " ") }, `New value: ${value || "empty"}`);
    revalidatePath("/admin/settings");
    return { success: true };
  } catch (error) {
    console.error("Update setting error:", error);
    return { error: "Internal server error" };
  }
}
