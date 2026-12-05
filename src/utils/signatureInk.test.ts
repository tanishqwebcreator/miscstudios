import test from 'node:test';
import assert from 'node:assert/strict';
import {
  TANISHQ_STROKES,
  buildSignatureSvgMarkup,
  estimateStrokeLength,
  getPenBaseWidth,
  pointsToSmoothSvgPath,
} from './signatureInk';

test('TANISHQ_STROKES contains all 4 non-empty cursive strokes for tanishq', () => {
  assert.equal(TANISHQ_STROKES.length, 4);
  for (const stroke of TANISHQ_STROKES) {
    assert.ok(stroke.length >= 2);
    assert.ok(estimateStrokeLength(stroke) > 2);
  }
});

test('pointsToSmoothSvgPath converts multi-point stroke into quadratic Bezier path', () => {
  const d = pointsToSmoothSvgPath([
    { x: 10, y: 20 },
    { x: 30, y: 40 },
    { x: 50, y: 25 },
  ]);
  assert.ok(d.startsWith('M 10.00 20.00'));
  assert.ok(d.includes(' Q 30.00 40.00 40.00 32.50'));
  assert.ok(d.endsWith('L 50.00 25.00'));
});

test('getPenBaseWidth scales per pen style and clamps thickness', () => {
  assert.ok(getPenBaseWidth('ballpoint') < getPenBaseWidth('fountain'));
  assert.ok(getPenBaseWidth('fountain') < getPenBaseWidth('marker'));
  assert.ok(getPenBaseWidth('fountain', 0) > 0);
});

test('buildSignatureSvgMarkup outputs valid standalone SVG markup', () => {
  const svg = buildSignatureSvgMarkup({
    strokes: TANISHQ_STROKES,
    pen: 'fountain',
    inkColor: '#161412',
  });
  assert.ok(svg.startsWith('<svg xmlns="http://www.w3.org/2000/svg"'));
  assert.ok(svg.includes('stroke="#161412"'));
  assert.equal((svg.match(/<path /g) || []).length, 4);
});
