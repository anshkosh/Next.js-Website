// Some saved category names end in an emoji and others don't. Categories already
// have an icon, so every public label shows the words alone.
export function categoryLabel(name: string) {
  return name.replace(/[\p{Extended_Pictographic}\u200d\ufe0f]/gu, "").trim();
}

/** A to Z by the words shown, with "Other" last. */
export function sortCategories<T extends { name: string }>(categories: T[]): T[] {
  const isOther = (item: T) => categoryLabel(item.name).toLowerCase() === "other";
  return [...categories].sort((a, b) => Number(isOther(a)) - Number(isOther(b)) || categoryLabel(a.name).localeCompare(categoryLabel(b.name), "en"));
}
