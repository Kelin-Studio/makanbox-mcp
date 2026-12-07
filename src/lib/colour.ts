/**
 * Colour maths for print work.
 *
 * RGB to CMYK here is the plain device formula: it needs no colour profile and
 * is only an estimate. A press converts with an ICC profile and the result
 * differs, mostly in saturated blues, greens and oranges.
 */

export type Rgb = [number, number, number];
/** Percentages, 0 to 100. */
export type Cmyk = [number, number, number, number];

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

export function parseHex(hex: string): Rgb | null {
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(hex.trim());
  if (!m || !m[1]) return null;
  let h = m[1];
  if (h.length === 3) h = [...h].map((c) => c + c).join('');
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}

export function toHex([r, g, b]: Rgb): string {
  return '#' + [r, g, b].map((v) => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0')).join('').toUpperCase();
}

export function rgbToCmyk([r, g, b]: Rgb): Cmyk {
  const rr = r / 255;
  const gg = g / 255;
  const bb = b / 255;
  const k = 1 - Math.max(rr, gg, bb);
  if (k >= 1) return [0, 0, 0, 100];
  const c = (1 - rr - k) / (1 - k);
  const m = (1 - gg - k) / (1 - k);
  const y = (1 - bb - k) / (1 - k);
  return [c * 100, m * 100, y * 100, k * 100];
}

export function cmykToRgb([c, m, y, k]: Cmyk): Rgb {
  const kk = 1 - k / 100;
  return [
    255 * (1 - c / 100) * kk,
    255 * (1 - m / 100) * kk,
    255 * (1 - y / 100) * kk,
  ];
}

/** Hue in degrees, saturation and lightness in percent. */
export function rgbToHsl([r, g, b]: Rgb): [number, number, number] {
  const rr = r / 255;
  const gg = g / 255;
  const bb = b / 255;
  const max = Math.max(rr, gg, bb);
  const min = Math.min(rr, gg, bb);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l * 100];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h: number;
  if (max === rr) h = (gg - bb) / d + (gg < bb ? 6 : 0);
  else if (max === gg) h = (bb - rr) / d + 2;
  else h = (rr - gg) / d + 4;
  return [h * 60, s * 100, l * 100];
}

/** Total ink coverage: the sum of the four CMYK percentages. */
export const totalInk = ([c, m, y, k]: Cmyk): number => c + m + y + k;
