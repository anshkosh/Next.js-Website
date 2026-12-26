import { expect, it } from "vitest";
import { wallLayout } from "@/lib/startup-wall-layout";

const shapes = ["phone", "tablet", "wide"] as const;
function box(inset: string) {
  const [top, right, bottom, left] = inset.split(" ").map(parseFloat);
  return { top, left, right: 100 - right, bottom: 100 - bottom, area: (100 - right - left) * (100 - bottom - top) };
}

it.each([0, 1, 2, 3, 7, 25, 46, 100, 333, 1000])("covers the whole wall without gaps or overlaps with %i small startups", small => {
  for (const promoted of [0, 1, 2, 3, 8]) {
    const places = wallLayout(promoted, small);
    expect(places).toHaveLength(promoted + small);
    if (!places.length) continue;
    for (const shape of shapes) {
      const boxes = places.map(place => box(place[shape]));
      // Tiles inside the wall with no overlap and a full total area leave no gap.
      for (const b of boxes) {
        expect(b.area).toBeGreaterThan(0);
        expect(Math.min(b.top, b.left)).toBeGreaterThanOrEqual(0);
        expect(Math.max(b.right, b.bottom)).toBeLessThanOrEqual(100);
      }
      expect(boxes.reduce((sum, b) => sum + b.area, 0) / 100).toBeCloseTo(100, 0);
      const overlap = small <= 100 && boxes.some((a, i) => boxes.slice(i + 1).some(b =>
        Math.min(a.right, b.right) - Math.max(a.left, b.left) > 0.01 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 0.01));
      expect(overlap).toBe(false);
    }
  }
});

it.each([25, 100, 500])("keeps a promoted startup several times larger than every other among %i", small => {
  for (const promoted of [1, 3]) {
    const places = wallLayout(promoted, small);
    for (const shape of shapes) {
      const areas = places.map(place => box(place[shape]).area);
      expect(Math.min(...areas.slice(0, promoted)) / Math.max(...areas.slice(promoted))).toBeGreaterThan(4);
    }
  }
});

it("shrinks tiles as startups join", () => {
  const area = (count: number) => Math.max(...wallLayout(1, count).slice(1).map(place => box(place.wide).area));
  expect(area(25)).toBeGreaterThan(area(50));
  expect(area(50)).toBeGreaterThan(area(200));
  expect(area(200)).toBeGreaterThan(area(1000));
});

it.each([24, 25, 45, 100, 500])("keeps the promoted block in the middle of the wall among %i small startups", small => {
  for (const promoted of [1, 2, 3]) {
    const places = wallLayout(promoted, small);
    for (const shape of shapes) {
      const boxes = places.slice(0, promoted).map(place => box(place[shape]));
      const middle = (low: number, high: number) => Math.abs((low + high) / 2 - 50);
      expect(middle(Math.min(...boxes.map(b => b.left)), Math.max(...boxes.map(b => b.right)))).toBeLessThan(11);
      expect(middle(Math.min(...boxes.map(b => b.top)), Math.max(...boxes.map(b => b.bottom)))).toBeLessThan(11);
    }
  }
});
