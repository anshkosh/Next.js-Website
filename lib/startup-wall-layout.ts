// Typical wall shapes (width / height) below the page title. page.module.css
// picks one by screen shape, so the server can lay out the wall without scripts.
const wallShapes = { phone: 0.6, tablet: 0.95, wide: 1.9 } as const;
const TILE_SHAPE = 1.2;
const SPOTLIGHT_WEIGHT = 2;

export type WallTileWidths = Record<keyof typeof wallShapes, number>;

// Splits the wall into equal-height rows that are always full. More startups mean
// more rows and narrower tiles, never a taller wall. A spotlight is twice as wide.
function layoutFor(weights: number[], wallShape: number) {
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  const target = Math.max(1, Math.min(weights.length, Math.round(Math.sqrt(total * TILE_SHAPE / wallShape))));
  const rows = new Map<number, number>();
  let used = 0;
  const rowOf = weights.map(weight => {
    const row = Math.floor((used + weight / 2) * target / total);
    used += weight;
    rows.set(row, (rows.get(row) ?? 0) + weight);
    return row;
  });
  // Round down so a full row never adds up to more than 100% and wraps early.
  return { rows: rows.size, widths: weights.map((weight, i) => Math.floor(weight / rows.get(rowOf[i])! * 1e6) / 1e4) };
}

export function wallLayout(items: { spotlight: boolean }[]) {
  const weights = items.map(item => item.spotlight ? SPOTLIGHT_WEIGHT : 1);
  const phone = layoutFor(weights, wallShapes.phone);
  const tablet = layoutFor(weights, wallShapes.tablet);
  const wide = layoutFor(weights, wallShapes.wide);
  return {
    rows: { phone: phone.rows, tablet: tablet.rows, wide: wide.rows },
    tiles: items.map((_, i): WallTileWidths => ({ phone: phone.widths[i], tablet: tablet.widths[i], wide: wide.widths[i] })),
  };
}
