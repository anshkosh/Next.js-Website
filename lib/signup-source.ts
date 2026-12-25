import type { NextRequest } from "next/server";
import { db } from "@/lib/db";

// Where a visitor first came from: campaign tags and the referring site's name only. Never a full
// address, a search phrase or anything about the person. Read once, when an account is created.
export const FIRST_SOURCE_COOKIE = "anshkosh_first_source";
export const FIRST_SOURCE_MAX_AGE = 60 * 60 * 24 * 30;

const TAG = /^[a-z0-9][a-z0-9._ -]{0,59}$/;
const HOST = /^(?=.{4,100}$)[a-z0-9-]+(\.[a-z0-9-]+)+$/;
const clean = (value: string | null, pattern: RegExp) => {
  const text = value?.trim().toLowerCase() ?? "";
  return pattern.test(text) ? text : null;
};

function externalReferrer(referer: string | null) {
  try {
    return clean(new URL(referer ?? "").hostname.replace(/^www\./, ""), HOST);
  } catch {
    return null;
  }
}

/** The cookie value for a first page view, or null when one is already set or this is a move within the site. */
export function firstSourceValue(request: NextRequest): string | null {
  if (request.method !== "GET" || request.cookies.has(FIRST_SOURCE_COOKIE)) return null;
  const params = request.nextUrl.searchParams;
  const referrer = externalReferrer(request.headers.get("referer"));
  const source = clean(params.get("utm_source"), TAG);
  if (!source && referrer === request.nextUrl.hostname.replace(/^www\./, "")) return null;
  const value = new URLSearchParams();
  if (source) value.set("s", source);
  const medium = clean(params.get("utm_medium"), TAG);
  if (medium) value.set("m", medium);
  const campaign = clean(params.get("utm_campaign"), TAG);
  if (campaign) value.set("c", campaign);
  if (referrer) value.set("r", referrer);
  return value.toString() || "direct";
}

export function parseFirstSource(value: unknown) {
  if (typeof value !== "string" || !value || value.length > 400) return null;
  const params = new URLSearchParams(value === "direct" ? "" : value);
  return {
    source: clean(params.get("s"), TAG),
    medium: clean(params.get("m"), TAG),
    campaign: clean(params.get("c"), TAG),
    referrerHost: clean(params.get("r"), HOST),
  };
}

export async function recordFirstSource(userId: string, value: unknown) {
  const data = parseFirstSource(value);
  if (!data) return;
  try {
    await db.signupSource.upsert({ where: { userId }, create: { userId, ...data }, update: {} });
  } catch { /* Attribution must never prevent account creation. */ }
}

/** For accounts removed through Better Auth. A person deleting their own account goes through lib/account-privacy.ts. */
export async function removeFirstSource(userId: string) {
  await db.signupSource.deleteMany({ where: { userId } });
}
