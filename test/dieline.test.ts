import assert from 'node:assert/strict';
import { test } from 'node:test';
import { STYLES, makeDieline } from '../src/lib/dieline.js';

test('rsc: flat size and line counts', () => {
  // 300 x 200 x 150, glue 35: width 35 + 2*300 + 2*200, height 2 * 100 + 150.
  const d = makeDieline({ style: 'rsc', length: 300, width: 200, height: 150 });
  assert.deepEqual(d.flat, { width: 1035, height: 350 });
  assert.equal(d.creases.length, 6);
  // 2 body edges + 8 flap outlines.
  assert.equal(d.cuts.length, 10);
});

test('straight tuck end: flat size and line counts', () => {
  // 60 x 40 x 80, glue 15, tuck 15: width 15 + 200, height 2 * (40 + 15) + 80.
  const d = makeDieline({ style: 'straight-tuck-end', length: 60, width: 40, height: 80 });
  assert.deepEqual(d.flat, { width: 215, height: 190 });
  assert.equal(d.creases.length, 12);
});

test('reverse tuck end has the same sheet size, with the bottom closure on the front panel', () => {
  const straight = makeDieline({ style: 'straight-tuck-end', length: 60, width: 40, height: 80 });
  const reverse = makeDieline({ style: 'reverse-tuck-end', length: 60, width: 40, height: 80 });
  assert.deepEqual(reverse.flat, straight.flat);
  assert.equal(reverse.creases.length, straight.creases.length);
  assert.notDeepEqual(reverse.cuts, straight.cuts);
});

test('sleeve: flat size and creases', () => {
  const d = makeDieline({ style: 'sleeve', length: 100, width: 50, height: 30 });
  assert.deepEqual(d.flat, { width: 15 + 300, height: 30 });
  assert.equal(d.creases.length, 4);
});

test('every style gives a valid SVG with cut and crease paths and a positive cut length', () => {
  for (const style of STYLES) {
    const d = makeDieline({ style, length: 120, width: 80, height: 60 });
    assert.match(d.svg, /^<svg xmlns=/);
    assert.match(d.svg, /id="cut"/);
    assert.match(d.svg, /id="crease"/);
    assert.ok(d.cutLengthMm > 0 && d.creaseLengthMm > 0);
    for (const line of [...d.cuts, ...d.creases]) {
      for (const [x, y] of line) {
        assert.ok(x >= -0.001 && x <= d.flat.width + 0.001, `${style} x ${x}`);
        assert.ok(y >= -0.001 && y <= d.flat.height + 0.001, `${style} y ${y}`);
      }
    }
  }
});

test('sizes outside 10 to 2000 mm are refused', () => {
  assert.throws(() => makeDieline({ style: 'rsc', length: 5, width: 100, height: 100 }), RangeError);
  assert.throws(() => makeDieline({ style: 'rsc', length: 100, width: 100, height: 5000 }), RangeError);
});
