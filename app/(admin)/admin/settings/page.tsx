import { db } from "@/lib/db";
import SettingsEditor from "./SettingsEditor";
import { freeReviewDays } from "@/lib/review-timing";
import { requireStaffPage } from "@/lib/staff-session";

export default async function AdminSettingsPage() {
  await requireStaffPage({ adminOnly: true });

  const dbSettings = await db.appSetting.findMany();
  
  const settingsMap = dbSettings.reduce((acc, curr) => {
    acc[curr.key] = curr.value;
    return acc;
  }, {} as Record<string, string>);

  const settings = {
    free_review_timing: String(freeReviewDays(settingsMap["free_review_timing"]) ?? ""),
    upvote_milestones: settingsMap["upvote_milestones"] || "[1, 10, 50, 100, 500]",
    max_startups_per_user: settingsMap["max_startups_per_user"] || "1",
    contact_notification_emails:
      settingsMap["contact_notification_emails"] || "",
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-2xl font-bold font-heading">System Settings</h1>
      </div>

      <SettingsEditor initialSettings={settings} />
    </div>
  );
}

export const metadata = { title: 'Settings | Anshkosh Admin' };
