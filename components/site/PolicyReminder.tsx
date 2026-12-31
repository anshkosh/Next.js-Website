import Link from "next/link";
import { cookies } from "next/headers";
import { acknowledgePolicyReminder } from "@/app/actions/policy-reminder.actions";
import { POLICY_REMINDER_COOKIE, policyReminderDue } from "@/lib/policy-reminder";

export default async function PolicyReminder() {
  if (!policyReminderDue((await cookies()).get(POLICY_REMINDER_COOKIE)?.value)) return null;
  return <aside aria-label="Policy reminder" className="border-b border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-700">
    <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-3">
      <p className="flex-1">Please review our <Link href="/terms" className="font-semibold underline">Terms</Link> and <Link href="/privacy" className="font-semibold underline">Privacy Notice</Link>. We may suspend access or remove content that breaks our rules. Unlawful content may lead to penalties, and offences must be reported where the law requires.</p>
      <form action={acknowledgePolicyReminder}><button className="min-h-10 rounded-lg border border-gray-300 bg-white px-4 font-semibold" type="submit">Dismiss reminder</button></form>
    </div>
  </aside>;
}
