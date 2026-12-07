/** How many flat blanks fit on a press sheet, and what the board costs in waste. */

export const SHEET_PRESETS: Record<string, { width: number; height: number }> = {
  '720x1020': { width: 720, height: 1020 },
  'B1': { width: 707, height: 1000 },
  'SRA1': { width: 640, height: 900 },
  'A1': { width: 594, height: 841 },
  '31x43in': { width: 787.4, height: 1092.2 },
};

export interface LayoutInput {
  blankWidth: number;
  blankHeight: number;
  sheetWidth: number;
  sheetHeight: number;
  /** Unprintable margin on every side of the sheet, mm. */
  margin: number;
  /** Space between neighbouring blanks, mm. */
  gap: number;
}

export interface Layout {
  ups: number;
  columns: number;
  rows: number;
  /** True when the blank is turned 90 degrees to fit more. */
  rotated: boolean;
  utilisationPct: number;
  wastePct: number;
}

const fit = (usable: number, size: number, gap: number): number =>
  size <= 0 || usable < size ? 0 : Math.floor((usable + gap) / (size + gap));

/** Best simple grid, trying the blank upright and turned. */
export function bestLayout(i: LayoutInput): Layout {
  const usableW = i.sheetWidth - 2 * i.margin;
  const usableH = i.sheetHeight - 2 * i.margin;
  const upright = { columns: fit(usableW, i.blankWidth, i.gap), rows: fit(usableH, i.blankHeight, i.gap), rotated: false };
  const turned = { columns: fit(usableW, i.blankHeight, i.gap), rows: fit(usableH, i.blankWidth, i.gap), rotated: true };
  const best = upright.columns * upright.rows >= turned.columns * turned.rows ? upright : turned;
  const ups = best.columns * best.rows;
  const used = ups * i.blankWidth * i.blankHeight;
  const utilisationPct = (used / (i.sheetWidth * i.sheetHeight)) * 100;
  return { ups, ...best, utilisationPct, wastePct: 100 - utilisationPct };
}

export interface Order {
  quantity: number;
  ups: number;
  /** Extra sheets as a percentage of the base count, for spoilage. */
  spoilagePct: number;
  /** Fixed sheets used to set up the press. */
  makereadySheets: number;
}

/** Sheets to buy for a run. */
export function sheetsNeeded(o: Order): { base: number; total: number } {
  const base = Math.ceil(o.quantity / o.ups);
  return { base, total: base + Math.ceil((base * o.spoilagePct) / 100) + o.makereadySheets };
}
