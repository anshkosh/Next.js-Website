export function founderEntrySlug(title: string) {
  const slug = title.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "founder-story";
  // Cut long slugs between words. Older mid-word links redirect to the new one.
  if (slug.length <= 80) return slug;
  const end = slug.lastIndexOf("-", 80);
  return slug.slice(0, end > 0 ? end : 80);
}
export function founderEntryPath(entry: { id: string; title: string }) {
  return `/founder-journal/${encodeURIComponent(entry.id)}/${founderEntrySlug(entry.title)}`;
}
export function founderEntryDescription(body: string, startupName: string) {
  const text = body.replace(/\[(Image|Video)\]/g, " ").replace(/\s+/g, " ").trim();
  return text ? text.length > 160 ? `${text.slice(0, 160).replace(/\s+\S*$/, "").slice(0, 159)}…` : text : `A founder story from ${startupName} on Anshkosh.`.slice(0, 160);
}
