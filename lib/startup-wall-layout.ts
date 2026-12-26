// Typical wall shapes (width / height) below the page title. page.module.css
// picks one by screen shape, so the server can lay out the wall without scripts.
const wallShapes = { phone: 0.68, tablet: 0.85, wide: 1.85 } as const;
const TILE_SHAPE = 1.2;

// CSS `inset` values: where the tile sits on the wall, in percent.
export type WallTilePlace = Record<keyof typeof wallShapes, string>;

type Box = { x: number; y: number; width: number; height: number };

// Splits a box into full rows, so a crowd of any size leaves no gaps.
function fillRows(count: number, rows: number, box: Box): Box[] {
  return Array.from({ length: rows }, (_, row) => {
    const inRow = Math.floor((row + 1) * count / rows) - Math.floor(row * count / rows);
    return Array.from({ length: inRow }, (_, i) => ({
      x: box.x + i * box.width / inRow, y: box.y + row * box.height / rows,
      width: box.width / inRow, height: box.height / rows,
    }));
  }).flat();
}

// Lays the wall out on a grid of small tiles. Promoted tiles take scale × scale
// cells at the top, small tiles fill the space beside them, then the rows below.
function arrange(promoted: number, small: number, columns: number, scale: number) {
  const perBand = Math.max(1, Math.floor(columns / scale));
  const big: Box[] = [];
  const little: Box[] = [];
  let y = 0;
  for (let left = promoted; left > 0; left -= perBand, y += scale) {
    const inBand = Math.min(left, perBand);
    const beside = Math.min(small - little.length, Math.max(0, columns - inBand * scale) * scale);
    const bigWidth = beside ? inBand * scale : columns;
    big.push(...fillRows(inBand, 1, { x: 0, y, width: bigWidth, height: scale }));
    if (beside) little.push(...fillRows(beside, Math.min(scale, beside), { x: bigWidth, y, width: columns - bigWidth, height: scale }));
  }
  const rest = small - little.length;
  const rows = rest ? Math.ceil(rest / columns) : 0;
  little.push(...fillRows(rest, rows, { x: 0, y, width: columns, height: rows }));
  return { boxes: [...big, ...little], height: y + rows };
}

function layoutFor(promoted: number, small: number, wallShape: number) {
  // Three times as wide and tall as a small tile, and more on a crowded wall so
  // a promoted startup still stands out.
  const scale = small < 9 ? 2 : Math.max(3, Math.round(Math.sqrt(small * 0.06)));
  let best = arrange(promoted, small, 1, scale), bestColumns = 1, bestScore = Infinity;
  const cells = small + promoted * scale ** 2;
  // Try each sensible column count and keep the one with the best-shaped tiles.
  for (let columns = 1; columns <= Math.min(cells, Math.ceil(2 * Math.sqrt(cells * wallShape)) + scale); columns++) {
    const option = arrange(promoted, small, columns, scale);
    const score = Math.abs(Math.log(wallShape * option.height / columns / TILE_SHAPE));
    if (score < bestScore) { best = option; bestColumns = columns; bestScore = score; }
  }
  const percent = (part: number, whole: number) => `${+(part / whole * 100).toFixed(3)}%`;
  return best.boxes.map(({ x, y, width, height }) => [
    percent(y, best.height), percent(Math.max(0, bestColumns - x - width), bestColumns),
    percent(Math.max(0, best.height - y - height), best.height), percent(x, bestColumns),
  ].join(" "));
}

// Places promoted startups first, then the rest. More startups mean smaller
// tiles, never a taller wall.
export function wallLayout(promoted: number, small: number): WallTilePlace[] {
  if (promoted + small === 0) return [];
  const phone = layoutFor(promoted, small, wallShapes.phone);
  const tablet = layoutFor(promoted, small, wallShapes.tablet);
  const wide = layoutFor(promoted, small, wallShapes.wide);
  return phone.map((place, i) => ({ phone: place, tablet: tablet[i], wide: wide[i] }));
}
