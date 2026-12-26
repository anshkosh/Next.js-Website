// Some saved category names end in an emoji and others don't. Categories already
// have an icon, so every public label shows the words alone.
export function categoryLabel(name: string) {
  return name.replace(/[\p{Extended_Pictographic}\u200d\ufe0f]/gu, "").trim();
}
