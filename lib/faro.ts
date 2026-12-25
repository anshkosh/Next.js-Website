// Grafana Faro reports page speed and browser errors. It is off unless NEXT_PUBLIC_FARO_URL holds the
// collector address when the site is built, and it never runs outside production.
export function faroUrl(value = process.env.NEXT_PUBLIC_FARO_URL) {
  if (process.env.NODE_ENV !== "production" || !value) return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && url.hostname.endsWith(".grafana.net") ? url : null;
  } catch {
    return null;
  }
}

const EMAIL = /[A-Z0-9._%+-]+(?:@|%40)[A-Z0-9.-]+\.[A-Z]{2,}/gi;
const QUERY = /((?:https?:\/\/|\/)[^\s"'<>?#]*)[?#][^\s"'<>)]*/g;
const PRIVATE_ID = /\/(?:c[a-z0-9]{24}|[a-f0-9]{16,}|[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12})(?=\/|$|[\s"'<>):])/gi;

export function cleanText(text: string) {
  return text.replace(QUERY, "$1").replace(PRIVATE_ID, "/:id").replace(EMAIL, "[email]");
}

/** Removes addresses' query strings, private ids and email addresses from everything a report carries. */
export function cleanReport<T>(value: T): T {
  if (typeof value === "string") return cleanText(value) as T;
  if (Array.isArray(value)) return value.map(cleanReport) as T;
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, cleanReport(item)])) as T;
  }
  return value;
}
