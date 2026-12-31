import { describe, expect, it } from "vitest";
import { POLICY_REMINDER_SECONDS, POLICY_REMINDER_VERSION, policyReminderDue } from "@/lib/policy-reminder";

describe("policy reminder", () => {
  it("shows until acknowledged and again after a policy version change", () => {
    expect(policyReminderDue()).toBe(true);
    expect(policyReminderDue("older")).toBe(true);
    expect(policyReminderDue(POLICY_REMINDER_VERSION)).toBe(false);
  });

  it("expires within 90 days", () => {
    expect(POLICY_REMINDER_SECONDS).toBe(84 * 86400);
  });
});
