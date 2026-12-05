import test from 'node:test';
import assert from 'node:assert/strict';
import { clamp, padTwo, computeStepVisuals, computeIdleSnapTarget } from './processMath';
import { GLASS_DEFAULTS, glassFrameAt, endOfGlass, hexToRgb } from './glassTimeline';

test('processMath clamps, pads, and computes sharp center vs blurred neighbor', () => {
  assert.equal(clamp(1.5, 0, 1), 1);
  assert.equal(padTwo(3), '03');

  const center = computeStepVisuals(2, 2.0);
  assert.equal(center.blurPx, 0);
  assert.equal(center.opacity, 1);
  assert.equal(center.hidden, false);

  const neighbor = computeStepVisuals(3, 2.0);
  assert.ok(Math.abs(neighbor.blurPx - 12) < 1e-9);
  assert.ok(neighbor.opacity < 0.05);

  const far = computeStepVisuals(4, 2.0);
  assert.equal(far.hidden, true);
});

test('computeIdleSnapTarget snaps gently when within snapRange of a step', () => {
  // total scrollable = 5200 - 1000 = 4200, lastIndex = 4 -> 1050px per step
  // rectTop = -1150 -> stepPos = 1150/4200 * 4 = 1.095 -> off = -0.095 (within 0.3)
  const target = computeIdleSnapTarget(-1150, 5200, 1000, 2000, 4);
  assert.ok(target !== null);
  assert.equal(Math.round(target), 1900);

  // Midpoint between steps (off = 0.5) should NOT snap
  const mid = computeIdleSnapTarget(-525, 5200, 1000, 2000, 4);
  assert.equal(mid, null);
});

test('glassTimeline produces valid start and end frames', () => {
  assert.deepEqual(hexToRgb('#0022ff'), [0, 0x22 / 255, 1]);
  const start = glassFrameAt(0, GLASS_DEFAULTS);
  const end = glassFrameAt(endOfGlass(GLASS_DEFAULTS), GLASS_DEFAULTS);
  assert.ok(start.uDrop > 0.9);
  assert.ok(end.uDrop < 0.01);
  assert.ok(end.uBare > 0.99);
});
