"use server";
import { cookies, headers } from "next/headers";
import { SOCIAL_TERMS_COOKIE, SOCIAL_TERMS_VERSION } from "@/lib/social-consent";
export async function confirmSocialAge(accepted: boolean) {
  if (accepted !== true) throw new Error("Confirm your age and acceptance of the Terms first.");
  (await cookies()).set("anshkosh_adult", "yes", { httpOnly: true, sameSite: "lax", secure: (await headers()).get("x-forwarded-proto") === "https" || process.env.NODE_ENV === "production", path: "/", maxAge: 600 });
  (await cookies()).set(SOCIAL_TERMS_COOKIE, SOCIAL_TERMS_VERSION, { httpOnly: true, sameSite: "lax", secure: (await headers()).get("x-forwarded-proto") === "https" || process.env.NODE_ENV === "production", path: "/", maxAge: 600 });
}
