"use server";
import { cookies, headers } from "next/headers";
export async function confirmSocialAge() {
  (await cookies()).set("anshkosh_adult", "yes", { httpOnly: true, sameSite: "lax", secure: (await headers()).get("x-forwarded-proto") === "https" || process.env.NODE_ENV === "production", path: "/", maxAge: 600 });
}
