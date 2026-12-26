export const FOUNDER_CALL_BOOKING = "https://calendly.com/anshkosh/first-10-customers-1-hour-founder-call";
export const FOUNDER_CALL_END_DATE = "1 February 2027";
export const FOUNDER_SERVICE_PRICES = { priorityReview: "Rs 299", featuredWeek: "Rs 499", founderKit: "Rs 299", pilotPack: "Rs 499" } as const;
export const PRIORITY_REVIEW_TRUST_LINE = "Paying changes how fast we look, never what we decide.";

export const PAYHIP = {
  freeGuide: "https://payhip.com/b/eSTjL",
  founderKit: "https://payhip.com/b/Tma2R",
  store: "https://payhip.com/anshkosh",
  priorityReview: "https://payhip.com/b/7Jv9d",
  featuredWeek: "https://payhip.com/b/Dp8F2",
  launchBundle: "https://payhip.com/b/g5MGy",
} as const;

export function isPaidFeatured(startup: { featuredFrom: Date | null; featuredUntil: Date | null }, now = new Date()) {
  return Boolean(startup.featuredFrom && startup.featuredUntil &&
    startup.featuredFrom <= now && startup.featuredUntil > now);
}

export function featuredDaysRemaining(startup: { featuredFrom: Date | null; featuredUntil: Date | null }, now = new Date()) {
  return isPaidFeatured(startup, now) && startup.featuredUntil ? Math.ceil((startup.featuredUntil.getTime() - now.getTime()) / 86400000) : 0;
}

export function paidFeaturedWhere(now = new Date()) {
  return { featuredFrom: { lte: now }, featuredUntil: { gt: now } };
}

// Check every interval boundary so future reservations cannot exceed capacity.
export function hasFeatureCapacity(intervals: { featuredFrom: Date | null; featuredUntil: Date | null }[], from: Date, until: Date) {
  const points = [from.getTime(), ...intervals.flatMap(i => i.featuredFrom && i.featuredFrom > from && i.featuredFrom < until ? [i.featuredFrom.getTime()] : [])];
  return points.every(point => intervals.filter(i => i.featuredFrom && i.featuredUntil && i.featuredFrom.getTime() <= point && i.featuredUntil.getTime() > point).length < 3);
}

export function priorityHoursSince(at: Date | null) {
  return at ? Math.max(0, Math.floor((Date.now() - at.getTime()) / 3600000)) : 0;
}
