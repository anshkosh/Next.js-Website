// The free_review_timing setting holds a whole number of working days. Older saved
// values such as "5 Days" still count, so nothing needs migrating.
export function freeReviewDays(value: string | null | undefined): number | null {
  const days = Number(/^\s*(\d{1,3})\b/.exec(value ?? "")?.[1]);
  return days >= 1 && days <= 60 ? days : null;
}

export function freeReviewTiming(value: string | null | undefined): string {
  const days = freeReviewDays(value);
  return days ? `within ${days} working day${days === 1 ? "" : "s"}` : "to be confirmed";
}
