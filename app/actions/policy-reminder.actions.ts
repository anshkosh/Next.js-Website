"use server";

import { cookies, headers } from "next/headers";
import { POLICY_REMINDER_COOKIE, POLICY_REMINDER_SECONDS, POLICY_REMINDER_VERSION } from "@/lib/policy-reminder";

export async function acknowledgePolicyReminder() {
  const secure = (await headers()).get("x-forwarded-proto") === "https" || process.env.NODE_ENV === "production";
  (await cookies()).set(POLICY_REMINDER_COOKIE, POLICY_REMINDER_VERSION, {
    httpOnly: true, secure, sameSite: "lax", path: "/", maxAge: POLICY_REMINDER_SECONDS,
  });
}
