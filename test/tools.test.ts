import assert from 'node:assert/strict';
import { mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { handleMessage, type ServerInfo } from '../src/server.js';
import { judgeArtwork } from '../src/tools/check-artwork.js';
import { TOOLS } from '../src/tools/index.js';
import { jpegHeader, pngHeader } from './fixtures.js';
import { readImageInfo } from '../src/lib/image-header.js';

const info: ServerInfo = { name: 'test', title: 'Test', version: '0.0.0', instructions: '' };

async function call(name: string, args: Record<string, unknown>) {
  const reply = (await handleMessage({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name, arguments: args } }, TOOLS, info)) as {
    result: { isError: boolean; structuredContent?: Record<string, unknown>; content: { text: string }[] };
  };
  return reply.result;
}

test('server lists every tool with read-only annotations', async () => {
  const reply = (await handleMessage({ jsonrpc: '2.0', id: 1, method: 'tools/list' }, TOOLS, info)) as {
    result: { tools: { name: string; annotations: { readOnlyHint: boolean } }[] };
  };
  assert.deepEqual(
    reply.result.tools.map((t) => t.name).sort(),
    ['check_artwork', 'container_volume', 'convert_colour', 'convert_units', 'food_box_size', 'make_dieline', 'plan_sheet_layout'],
  );
  assert.ok(reply.result.tools.every((t) => t.annotations.readOnlyHint));
});

test('make_dieline through the server', async () => {
  const r = await call('make_dieline', { style: 'rsc', length_mm: 300, width_mm: 200, height_mm: 150 });
  assert.equal(r.isError, false);
  assert.deepEqual(r.structuredContent?.flat_sheet_mm, { width: 1035, height: 350 });
  assert.equal(r.structuredContent?.fefco, '0201');
});

test('make_dieline reports a bad size as a tool error', async () => {
  const r = await call('make_dieline', { style: 'rsc', length_mm: 1, width_mm: 200, height_mm: 150 });
  assert.equal(r.isError, true);
  assert.match(r.content[0]!.text, /length must be between/);
});

test('plan_sheet_layout: quantity, sheets and weight', async () => {
  const r = await call('plan_sheet_layout', { blank_width_mm: 100, blank_height_mm: 100, quantity: 1000, gsm: 300 });
  assert.equal(r.structuredContent?.boxes_per_sheet, 54);
  assert.equal(r.structuredContent?.sheets_for_run, 19);
  assert.equal(r.structuredContent?.sheets_to_buy, 19 + 1);
  assert.equal(r.structuredContent?.board_weight_kg, 4.4);
});

test('plan_sheet_layout refuses a blank that does not fit', async () => {
  const r = await call('plan_sheet_layout', { blank_width_mm: 2500, blank_height_mm: 2500 });
  assert.equal(r.isError, true);
});

test('food_box_size: cake and item grid', async () => {
  const cake = await call('food_box_size', { kind: 'cake', cake_size_mm: 200, cake_height_mm: 100 });
  assert.deepEqual(cake.structuredContent?.inside_mm, { length: 225, width: 225, height: 135 });
  const grid = await call('food_box_size', { kind: 'item_grid', item_length_mm: 50, item_width_mm: 50, item_height_mm: 30, columns: 3, rows: 2 });
  assert.deepEqual(grid.structuredContent?.inside_mm, { length: 170, width: 115, height: 35 });
});

test('container_volume: forward and reverse', async () => {
  const forward = await call('container_volume', { shape: 'box', length_mm: 100, width_mm: 100, height_mm: 100, portion_ml: 250 });
  assert.equal(forward.structuredContent?.brim_volume_ml, 1000);
  assert.equal(forward.structuredContent?.usable_volume_ml, 900);
  assert.equal(forward.structuredContent?.portions, 3);
  const reverse = await call('container_volume', { shape: 'box', height_mm: 100, target_ml: 900, fill_pct: 90 });
  assert.deepEqual(reverse.structuredContent?.inside_mm, { length: 100, width: 100, height: 100 });
  const tub = await call('container_volume', { shape: 'cylinder', diameter_mm: 100, height_mm: 100 });
  assert.equal(tub.structuredContent?.brim_volume_ml, 785);
});

test('convert_colour: needs exactly one input and warns about heavy ink', async () => {
  const two = await call('convert_colour', { hex: '#fff', rgb: [1, 2, 3] });
  assert.equal(two.isError, true);
  const heavy = await call('convert_colour', { cmyk: [100, 100, 100, 100] });
  assert.equal(heavy.structuredContent?.total_ink_percent, 400);
  assert.match(JSON.stringify(heavy.structuredContent?.notes), /Total ink is 400/);
  const red = await call('convert_colour', { hex: '#E4002B' });
  assert.equal(red.structuredContent?.hex, '#E4002B');
});

test('convert_units through the server', async () => {
  const r = await call('convert_units', { value: 3, from: 'mm', to: 'px', dpi: 300 });
  assert.equal(r.structuredContent?.result, 35.4331);
});

test('judgeArtwork: blocks low resolution, warns on RGB and proportions, passes good CMYK', () => {
  const opts = { bleedMm: 3, safeMm: 4, targetDpi: 300 };
  // Panel 100 x 50 mm, 106 x 56 mm with bleed: 300 dpi needs 1252 x 662 px.
  const low = judgeArtwork(readImageInfo(pngHeader(500, 264))!, 100, 50, opts);
  assert.equal(low.verdict, 'blocked');
  const rgb = judgeArtwork(readImageInfo(pngHeader(1252, 662))!, 100, 50, opts);
  assert.equal(rgb.verdict, 'warnings');
  assert.ok(rgb.findings.some((f) => /RGB file/.test(f.message)));
  const stretched = judgeArtwork(readImageInfo(jpegHeader(2000, 2000, 4))!, 100, 50, opts);
  assert.ok(stretched.findings.some((f) => /Proportions/.test(f.message) && f.level === 'warn'));
  const good = judgeArtwork(readImageInfo(jpegHeader(1252, 662, 4))!, 100, 50, opts);
  assert.equal(good.verdict, 'ready');
  assert.deepEqual(good.safe_area_mm.width, 92);
});

test('check_artwork reads a file from disk and refuses a missing or unknown file', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'mbx-'));
  const file = join(dir, 'art.png');
  await writeFile(file, pngHeader(1252, 662, 2));
  const ok = await call('check_artwork', { path: file, panel_width_mm: 100, panel_height_mm: 50 });
  assert.equal(ok.isError, false);
  assert.equal(ok.structuredContent?.format, 'png');
  assert.equal(ok.structuredContent?.effective_dpi, 300);
  const missing = await call('check_artwork', { path: join(dir, 'nope.png'), panel_width_mm: 100, panel_height_mm: 50 });
  assert.equal(missing.isError, true);
  const text = join(dir, 'notes.txt');
  await writeFile(text, 'plain text');
  const unknown = await call('check_artwork', { path: text, panel_width_mm: 100, panel_height_mm: 50 });
  assert.equal(unknown.isError, true);
  assert.match(unknown.content[0]!.text, /Not a PNG, JPEG or SVG/);
});

test('server: ping, unknown tool, notification', async () => {
  assert.deepEqual(await handleMessage({ jsonrpc: '2.0', id: 1, method: 'ping' }, TOOLS, info), { jsonrpc: '2.0', id: 1, result: {} });
  const unknown = (await handleMessage({ jsonrpc: '2.0', id: 2, method: 'tools/call', params: { name: 'nope' } }, TOOLS, info)) as { error: { code: number } };
  assert.equal(unknown.error.code, -32602);
  assert.equal(await handleMessage({ jsonrpc: '2.0', method: 'notifications/initialized' }, TOOLS, info), null);
});
