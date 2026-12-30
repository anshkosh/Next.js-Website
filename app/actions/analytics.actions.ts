"use server";
import { cookies, headers } from "next/headers";
import { ANALYTICS_CHOICE } from "@/lib/analytics-choice";
import { FIRST_SOURCE_COOKIE } from "@/lib/signup-source";
export async function saveAnalyticsChoice(enabled: boolean) {
  if (typeof enabled !== "boolean") throw new Error("Invalid choice");
  const jar = await cookies();
  const secure = (await headers()).get("x-forwarded-proto") === "https" || process.env.NODE_ENV === "production";
  jar.set(ANALYTICS_CHOICE, enabled ? "on" : "off", { httpOnly: true, secure, sameSite: "lax", path: "/", maxAge: 31536000 });
  if (!enabled) jar.delete(FIRST_SOURCE_COOKIE);
}
