/** Smallest valid-enough image headers for tests. The parsers read headers only. */

const u32 = (n: number) => [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255];
const ascii = (s: string) => [...s].map((c) => c.charCodeAt(0));

function pngChunk(type: string, data: number[]): number[] {
  return [...u32(data.length), ...ascii(type), ...data, 0, 0, 0, 0];
}

/** A PNG header. colourType: 0 grey, 2 RGB, 3 indexed, 6 RGBA. dpi writes a pHYs chunk. */
export function pngHeader(width: number, height: number, colourType = 2, dpi?: number): Uint8Array {
  const bytes = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  bytes.push(...pngChunk('IHDR', [...u32(width), ...u32(height), 8, colourType, 0, 0, 0]));
  if (dpi) bytes.push(...pngChunk('pHYs', [...u32(Math.round(dpi / 0.0254)), ...u32(Math.round(dpi / 0.0254)), 1]));
  bytes.push(...pngChunk('IDAT', [0]), ...pngChunk('IEND', []));
  return Uint8Array.from(bytes);
}

/** A JPEG header with an optional JFIF density in dpi. components: 1 grey, 3 RGB, 4 CMYK. */
export function jpegHeader(width: number, height: number, components = 3, dpi?: number): Uint8Array {
  const bytes = [0xff, 0xd8];
  if (dpi) bytes.push(0xff, 0xe0, 0, 16, ...ascii('JFIF'), 0, 1, 1, 1, (dpi >> 8) & 255, dpi & 255, (dpi >> 8) & 255, dpi & 255, 0, 0);
  const sofLen = 8 + 3 * components;
  bytes.push(0xff, 0xc0, 0, sofLen, 8, (height >> 8) & 255, height & 255, (width >> 8) & 255, width & 255, components);
  for (let i = 0; i < components; i++) bytes.push(i + 1, 0x11, 0);
  bytes.push(0xff, 0xd9);
  return Uint8Array.from(bytes);
}

export const svgBytes = (attrs: string): Uint8Array => new TextEncoder().encode(`<svg xmlns="http://www.w3.org/2000/svg" ${attrs}><rect/></svg>`);
