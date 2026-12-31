export const SOCIAL_TERMS_COOKIE = "anshkosh_social_terms";
export const SOCIAL_TERMS_VERSION = "2026-12";

export function hasSocialTerms(value?: string | null) {
  return value === SOCIAL_TERMS_VERSION;
}
