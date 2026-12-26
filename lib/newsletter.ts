import { createHash } from "node:crypto";

export const activeNewsletterWhere = { confirmedAt: { not: null }, unsubscribedAt: null };
export const newsletterToken = /^[0-9a-f]{64}$/;
export const newsletterHash = (value: string) => createHash("sha256").update(value).digest("hex");
/** One confirmation email a day for each address. */
export const newsletterEmailLimitKey = (email: string) => `newsletter:email:${newsletterHash(email)}`;
export const NEWSLETTER_CONSENT_VERSION = "2026-10-18-newsletter-v1";
export const NEWSLETTER_FOUNDER_CONSENT_VERSION = "2026-12-23-founder-signal-v1";
