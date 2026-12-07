/** Length units used in print and packaging. */

export const UNITS = ['mm', 'cm', 'm', 'in', 'pt', 'pc', 'px'] as const;
export type Unit = (typeof UNITS)[number];

const MM_PER_UNIT: Record<Exclude<Unit, 'px'>, number> = {
  mm: 1,
  cm: 10,
  m: 1000,
  in: 25.4,
  /** PostScript point, 1/72 inch. */
  pt: 25.4 / 72,
  /** Pica, 12 points. */
  pc: 25.4 / 6,
};

/** Millimetres covered by one pixel at the given resolution. */
export const mmPerPixel = (dpi: number): number => 25.4 / dpi;

/** Convert a length. Pixels need a resolution in dots per inch. */
export function convertLength(value: number, from: Unit, to: Unit, dpi = 300): number {
  const mm = from === 'px' ? value * mmPerPixel(dpi) : value * MM_PER_UNIT[from];
  return to === 'px' ? mm / mmPerPixel(dpi) : mm / MM_PER_UNIT[to];
}
