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
// cells in the middle, and small tiles fill the space above, beside and below.
function arrange(promoted: number, small: number, columns: number, scale: number) {
  const perBand = Math.max(1, Math.floor(columns / scale));
  const bands: { big: number; left: number; right: number; side: number }[] = [];
  let rest = small, offCenter = 0;
  for (let waiting = promoted; waiting > 0; waiting -= perBand) {
    const big = Math.min(waiting, perBand);
    const side = Math.max(0, columns - big * scale);
    const beside = Math.min(rest, side * scale);
    const left = Math.min(Math.floor(beside / 2), Math.floor(side / 2) * scale);
    bands.push({ big, left, right: beside - left, side });
    rest -= beside;
    offCenter = Math.max(offCenter, side % 2);
  }
  const rows = Math.ceil(rest / columns);
  const rowsAbove = promoted ? Math.floor(rows / 2) : rows;
  const above = rows ? Math.round(rest * rowsAbove / rows) : 0;
  if (promoted) offCenter += rows % 2;

  const bigBoxes: Box[] = [];
  const smallBoxes = fillRows(above, rowsAbove, { x: 0, y: 0, width: columns, height: rowsAbove });
  let y = rowsAbove;
  for (const { big, left, right, side } of bands) {
    const leftWidth = left ? Math.floor(side / 2) : 0;
    const rightWidth = right ? side - leftWidth : 0;
    const bigWidth = columns - leftWidth - rightWidth;
    smallBoxes.push(...fillRows(left, Math.min(scale, left), { x: 0, y, width: leftWidth, height: scale }));
    bigBoxes.push(...fillRows(big, 1, { x: leftWidth, y, width: bigWidth, height: scale }));
    smallBoxes.push(...fillRows(right, Math.min(scale, right), { x: leftWidth + bigWidth, y, width: rightWidth, height: scale }));
    y += scale;
  }
  const rowsBelow = rows - rowsAbove;
  smallBoxes.push(...fillRows(rest - above, rowsBelow, { x: 0, y, width: columns, height: rowsBelow }));
  return { boxes: [...bigBoxes, ...smallBoxes], height: y + rowsBelow, offCenter };
}

function layoutFor(promoted: number, small: number, wallShape: number) {
  // Three times as wide and tall as a small tile, and more on a crowded wall so
  // a promoted startup still stands out.
  const scale = small < 9 ? 2 : Math.max(3, Math.round(Math.sqrt(small * 0.06)));
  let best = arrange(promoted, small, 1, scale), bestColumns = 1, bestScore = Infinity;
  const cells = small + promoted * scale ** 2;
  // Try each sensible column count and keep the one with the best-shaped tiles,
  // leaning towards counts that put the promoted block exactly in the middle.
  for (let columns = 1; columns <= Math.min(cells, Math.ceil(2 * Math.sqrt(cells * wallShape)) + scale); columns++) {
    const option = arrange(promoted, small, columns, scale);
    const score = Math.abs(Math.log(wallShape * option.height / columns / TILE_SHAPE)) + option.offCenter * 0.2;
    if (score < bestScore) { best = option; bestColumns = columns; bestScore = score; }
  }
  const percent = (part: number, whole: number) => `${+(part / whole * 100).toFixed(3)}%`;
  return best.boxes.map(({ x, y, width, height }) => [
    percent(y, best.height), percent(Math.max(0, bestColumns - x - width), bestColumns),
    percent(Math.max(0, best.height - y - height), best.height), percent(x, bestColumns),
  ].join(" "));
}

// Returns the places of promoted startups first, then the rest in reading order. More startups mean smaller
// tiles, never a taller wall.
export function wallLayout(promoted: number, small: number): WallTilePlace[] {
  if (promoted + small === 0) return [];
  const phone = layoutFor(promoted, small, wallShapes.phone);
  const tablet = layoutFor(promoted, small, wallShapes.tablet);
  const wide = layoutFor(promoted, small, wallShapes.wide);
  return phone.map((place, i) => ({ phone: place, tablet: tablet[i], wide: wide[i] }));
}
