export function normalizeWebsite(raw: string): string {
  let value = raw.trim();
  if (!value) return "";
  try {
    const url = new URL(value);
    if ((url.hostname === "www.google.com" || url.hostname === "google.com") && url.pathname === "/url") {
      value = url.searchParams.get("q") || url.searchParams.get("url") || value;
    }
  } catch { /* A bare domain is handled below. */ }
  return /^[a-z][a-z\d+.-]*:/i.test(value) ? value : "https://" + value;
}
