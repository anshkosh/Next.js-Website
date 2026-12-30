// Bump the version when policies change materially to show the notice again.
export const POLICY_REMINDER_VERSION = "2026-12";
export const POLICY_REMINDER_COOKIE = "anshkosh_policy_reminder";
export const POLICY_REMINDER_SECONDS = 84 * 24 * 60 * 60;

export function policyReminderDue(value?: string) {
  return value !== POLICY_REMINDER_VERSION;
}
