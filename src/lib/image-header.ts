/**
 * Read the facts a print check needs from the first bytes of an image file:
 * pixel size, colour mode and the resolution the file claims. Written from the
 * PNG, JPEG/JFIF and SVG specifications; it decodes no pixels.
 */

export type ColourMode = 'RGB' | 'CMYK' | 'Grayscale' | 'Indexed' | 'Vector';

export interface ImageInfo {
  format: 'png' | 'jpeg' | 'svg';
  widthPx?: number;
  heightPx?: number;
  colourMode: ColourMode;
  /** Resolution written in the file, if any. Many files carry a wrong default. */
  declaredDpi?: number;
  /** Size of an SVG in millimetres, when its width and height use real units. */
  physicalMm?: { width: number; height: number };
  /** Width over height. Present for pixel images and for SVGs with a viewBox. */
  aspect?: number;
}

const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

export function sniffFormat(b: Uint8Array): 'png' | 'jpeg' | 'svg' | null {
  if (PNG_SIGNATURE.every((v, i) => b[i] === v)) return 'png';
  if (b[0] === 0xff && b[1] === 0xd8) return 'jpeg';
  const head = new TextDecoder().decode(b.subarray(0, Math.min(b.length, 2048))).toLowerCase();
  if (head.includes('<svg')) return 'svg';
  return null;
}

export function readImageInfo(b: Uint8Array): ImageInfo | null {
  const format = sniffFormat(b);
  if (format === 'png') return readPng(b);
  if (format === 'jpeg') return readJpeg(b);
  if (format === 'svg') return readSvg(b);
  return null;
}

function readPng(b: Uint8Array): ImageInfo | null {
  const dv = new DataView(b.buffer, b.byteOffset, b.byteLength);
  if (b.length < 33) return null;
  const widthPx = dv.getUint32(16);
  const heightPx = dv.getUint32(20);
  const colourType = b[25];
  const colourMode: ColourMode =
    colourType === 0 || colourType === 4 ? 'Grayscale' : colourType === 3 ? 'Indexed' : 'RGB';
  let declaredDpi: number | undefined;
  let pos = 8;
  while (pos + 12 <= b.length) {
    const len = dv.getUint32(pos);
    const type = String.fromCharCode(b[pos + 4]!, b[pos + 5]!, b[pos + 6]!, b[pos + 7]!);
    if (type === 'pHYs' && len === 9) {
      const perMetre = dv.getUint32(pos + 8);
      if (b[pos + 16] === 1 && perMetre > 0) declaredDpi = Math.round(perMetre * 0.0254);
    }
    if (type === 'IDAT' || type === 'IEND') break;
    pos += 12 + len;
  }
  return { format: 'png', widthPx, heightPx, colourMode, declaredDpi, aspect: widthPx / heightPx };
}

function readJpeg(b: Uint8Array): ImageInfo | null {
  const dv = new DataView(b.buffer, b.byteOffset, b.byteLength);
  let pos = 2;
  let declaredDpi: number | undefined;
  while (pos + 4 <= b.length) {
    if (b[pos] !== 0xff) return null;
    const marker = b[pos + 1]!;
    if (marker === 0xff) {
      pos += 1;
      continue;
    }
    // Markers without a length: SOI, EOI, TEM, RSTn.
    if (marker === 0xd8 || marker === 0xd9 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      pos += 2;
      continue;
    }
    const len = dv.getUint16(pos + 2);
    if (marker === 0xe0 && len >= 16 && String.fromCharCode(...b.subarray(pos + 4, pos + 8)) === 'JFIF') {
      const units = b[pos + 11];
      const density = dv.getUint16(pos + 12);
      if (units === 1 && density > 0) declaredDpi = density;
      if (units === 2 && density > 0) declaredDpi = Math.round(density * 2.54);
    }
    const isSof = marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc;
    if (isSof) {
      const heightPx = dv.getUint16(pos + 5);
      const widthPx = dv.getUint16(pos + 7);
      const components = b[pos + 9];
      const colourMode: ColourMode = components === 4 ? 'CMYK' : components === 1 ? 'Grayscale' : 'RGB';
      return { format: 'jpeg', widthPx, heightPx, colourMode, declaredDpi, aspect: widthPx / heightPx };
    }
    pos += 2 + len;
  }
  return null;
}

const SVG_UNIT_MM: Record<string, number> = { mm: 1, cm: 10, in: 25.4, pt: 25.4 / 72, pc: 25.4 / 6 };

function svgLength(value: string | undefined): number | null {
  if (!value) return null;
  const m = /^\s*([0-9.]+)\s*(mm|cm|in|pt|pc)\s*$/i.exec(value);
  if (!m || !m[1] || !m[2]) return null;
  return parseFloat(m[1]) * SVG_UNIT_MM[m[2].toLowerCase()]!;
}

function readSvg(b: Uint8Array): ImageInfo | null {
  const text = new TextDecoder().decode(b.subarray(0, Math.min(b.length, 8192)));
  const tag = /<svg\b[^>]*>/i.exec(text)?.[0];
  if (!tag) return null;
  const attr = (name: string) => new RegExp(`\\s${name}\\s*=\\s*["']([^"']*)["']`, 'i').exec(tag)?.[1];
  const info: ImageInfo = { format: 'svg', colourMode: 'Vector' };
  const viewBox = attr('viewBox')?.trim().split(/[\s,]+/).map(Number);
  if (viewBox && viewBox.length === 4 && viewBox.every(Number.isFinite) && viewBox[2]! > 0 && viewBox[3]! > 0) {
    info.aspect = viewBox[2]! / viewBox[3]!;
  }
  const w = svgLength(attr('width'));
  const h = svgLength(attr('height'));
  if (w && h) {
    info.physicalMm = { width: w, height: h };
    info.aspect ??= w / h;
  }
  return info;
}
