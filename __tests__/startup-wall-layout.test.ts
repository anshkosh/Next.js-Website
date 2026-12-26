import { expect, it } from "vitest";
import { wallLayout } from "@/lib/startup-wall-layout";

const startups = (count: number, spotlights = 0) => Array.from({ length: count }, (_, i) => ({ spotlight: i < spotlights }));
const shapes = ["phone", "tablet", "wide"] as const;

// Wrap tiles the way the browser does: a new row starts when the next tile does not fit.
function wrap(widths: number[]) {
  const rows: number[] = [];
  for (const width of widths) {
    if (rows.length && rows[rows.length - 1] + width <= 100) rows[rows.length - 1] += width;
    else rows.push(width);
  }
  return rows;
}

it.each([1, 2, 3, 7, 25, 46, 100, 333, 1000, 5000])("fills every row and keeps to the planned row count with %i startups", count => {
  for (const spotlights of [0, 1, 3]) {
    const { rows, tiles } = wallLayout(startups(count, spotlights));
    expect(tiles).toHaveLength(count);
    for (const shape of shapes) {
      const wrapped = wrap(tiles.map(tile => tile[shape]));
      expect(wrapped).toHaveLength(rows[shape]);
      for (const width of wrapped) { expect(width).toBeLessThanOrEqual(100); expect(width).toBeGreaterThan(99.9); }
    }
  }
});

it("shrinks tiles as startups join", () => {
  const area = (count: number) => { const { rows, tiles } = wallLayout(startups(count)); return tiles[0].wide / rows.wide; };
  expect(area(25)).toBeGreaterThan(area(50));
  expect(area(50)).toBeGreaterThan(area(200));
  expect(area(200)).toBeGreaterThan(area(1000));
});

it("gives a spotlight twice the width of its neighbours", () => {
  const { tiles } = wallLayout(startups(25, 1));
  expect(tiles[0].wide / tiles[1].wide).toBeCloseTo(2, 3);
});

it("handles an empty wall", () => { expect(wallLayout([]).tiles).toEqual([]); });
