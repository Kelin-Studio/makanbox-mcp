import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cmykToRgb, parseHex, rgbToCmyk, rgbToHsl, toHex, totalInk } from '../src/lib/colour.js';
import { readImageInfo } from '../src/lib/image-header.js';
import { bestLayout, sheetsNeeded } from '../src/lib/sheet-layout.js';
import { convertLength } from '../src/lib/units.js';
import { jpegHeader, pngHeader, svgBytes } from './fixtures.js';

test('units: mm, inches, points and pixels agree', () => {
  assert.equal(convertLength(25.4, 'mm', 'in'), 1);
  assert.ok(Math.abs(convertLength(72, 'pt', 'in') - 1) < 1e-9);
  assert.equal(Math.round(convertLength(1, 'in', 'px', 300)), 300);
  assert.equal(Math.round(convertLength(3, 'mm', 'px', 300)), 35);
});

test('colour: hex parsing and round trips', () => {
  assert.deepEqual(parseHex('#E4002B'), [228, 0, 43]);
  assert.deepEqual(parseHex('fa0'), [255, 170, 0]);
  assert.equal(parseHex('nope'), null);
  assert.equal(toHex([228, 0, 43]), '#E4002B');
  assert.deepEqual(rgbToCmyk([0, 0, 0]), [0, 0, 0, 100]);
  assert.deepEqual(rgbToCmyk([255, 255, 255]), [0, 0, 0, 0]);
  const back = cmykToRgb(rgbToCmyk([228, 0, 43]));
  assert.ok(back.every((v, i) => Math.abs(v - [228, 0, 43][i]!) < 0.5));
  assert.equal(totalInk([100, 100, 100, 100]), 400);
  assert.deepEqual(rgbToHsl([255, 0, 0]).map(Math.round), [0, 100, 50]);
});

test('image header: PNG size, colour type and dpi', () => {
  const info = readImageInfo(pngHeader(2400, 1200, 6, 300));
  assert.equal(info?.format, 'png');
  assert.equal(info?.widthPx, 2400);
  assert.equal(info?.heightPx, 1200);
  assert.equal(info?.colourMode, 'RGB');
  assert.equal(info?.declaredDpi, 300);
  assert.equal(readImageInfo(pngHeader(10, 10, 0))?.colourMode, 'Grayscale');
  assert.equal(readImageInfo(pngHeader(10, 10, 3))?.colourMode, 'Indexed');
});

test('image header: JPEG size, components and dpi', () => {
  const info = readImageInfo(jpegHeader(1800, 900, 4, 72));
  assert.equal(info?.format, 'jpeg');
  assert.equal(info?.widthPx, 1800);
  assert.equal(info?.heightPx, 900);
  assert.equal(info?.colourMode, 'CMYK');
  assert.equal(info?.declaredDpi, 72);
  assert.equal(readImageInfo(jpegHeader(10, 10, 3))?.colourMode, 'RGB');
  assert.equal(readImageInfo(jpegHeader(10, 10, 1))?.colourMode, 'Grayscale');
});

test('image header: SVG viewBox and physical size', () => {
  const info = readImageInfo(svgBytes('width="200mm" height="100mm" viewBox="0 0 400 200"'));
  assert.equal(info?.format, 'svg');
  assert.equal(info?.aspect, 2);
  assert.deepEqual(info?.physicalMm, { width: 200, height: 100 });
  assert.equal(readImageInfo(svgBytes('viewBox="0 0 10 10"'))?.physicalMm, undefined);
});

test('image header: unknown bytes return null', () => {
  assert.equal(readImageInfo(new TextEncoder().encode('hello world')), null);
});

test('sheet layout: grid count, turning and spoilage', () => {
  // 100 x 100 mm blanks on 720 x 1020 with 10 mm margins and 3 mm gaps: 6 x 9.
  const grid = bestLayout({ blankWidth: 100, blankHeight: 100, sheetWidth: 720, sheetHeight: 1020, margin: 10, gap: 3 });
  assert.equal(grid.ups, 54);
  // A tall blank only fits that way round when turned.
  const turned = bestLayout({ blankWidth: 900, blankHeight: 300, sheetWidth: 720, sheetHeight: 1020, margin: 10, gap: 0 });
  assert.equal(turned.rotated, true);
  assert.equal(turned.ups, 2);
  assert.equal(bestLayout({ blankWidth: 2000, blankHeight: 2000, sheetWidth: 720, sheetHeight: 1020, margin: 0, gap: 0 }).ups, 0);
  assert.deepEqual(sheetsNeeded({ quantity: 1000, ups: 8, spoilagePct: 5, makereadySheets: 20 }), { base: 125, total: 125 + 7 + 20 });
});
