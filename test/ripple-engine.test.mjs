import test from 'node:test';
import assert from 'node:assert/strict';
import ripple from '../lib/ripple-engine.cjs';

test('noise, cloudClear, patchClear, and parseCssColorToRgb produce bounded outputs', () => {
  for (let i = 0; i < 50; i++) {
    const n = ripple.fractalNoise(i * 0.37, i * 0.19);
    assert.ok(Number.isFinite(n) && n >= 0 && n <= 1, `fractalNoise out of [0,1]: ${n}`);
    const c = ripple.cloudClear(i * 15, i * 21);
    assert.ok(c >= 0.22 - 1e-6 && c <= 1 + 1e-6, `cloudClear out of range: ${c}`);
    const p = ripple.patchClear(i * 11, i * 13);
    assert.ok(p >= ripple.RIPPLE.patchFloor - 1e-6 && p <= 1 + 1e-6);
    const gi = ripple.glyphIndex(i, i + 3, 5);
    assert.ok(gi >= 0 && gi < ripple.GLYPHS.length);
  }

  assert.deepEqual(ripple.parseCssColorToRgb('#D97757'), [217, 119, 87]);
  assert.deepEqual(ripple.parseCssColorToRgb('#0f8'), [0, 255, 136]);
  assert.deepEqual(ripple.parseCssColorToRgb('rgba(163, 160, 150, 0.5)'), [163, 160, 150]);
  assert.equal(ripple.parseCssColorToRgb(''), null);
});

test('2D Wave PDE field wakes on disturb, propagates finitely, and settles to 0% idle', () => {
  const rng = () => 0.5;
  const field = ripple.createWaveField(36, 20, rng);
  assert.equal(field.active(), false);

  // Advancing while calm stays calm
  field.advance(0.05);
  assert.equal(field.active(), false);

  // Disturb center
  field.disturb(18, 10, 1);
  assert.equal(field.active(), true);

  field.advance(0.04);
  let maxH = 0;
  let neighborEnergy = 0;
  for (let i = 0; i < field.height.length; i++) {
    const h = field.height[i];
    assert.ok(Number.isFinite(h), 'Wave height must remain finite');
    maxH = Math.max(maxH, Math.abs(h));
  }
  // Check neighboring cells 3 columns away got wave displacement
  neighborEnergy = Math.abs(field.height[10 * 36 + 21]) + Math.abs(field.height[10 * 36 + 15]);
  assert.ok(maxH > 0.01, `Expected noticeable wave height, got ${maxH}`);
  assert.ok(neighborEnergy > 0, 'Expected wave to propagate to neighboring cells');

  // Advance enough damped time for wave to settle completely to rest (0% idle CPU guarantee)
  for (let step = 0; step < 400 && field.active(); step++) {
    field.advance(0.05);
  }
  assert.equal(field.active(), false, 'Wave field must settle back to inactive state');
  for (let i = 0; i < field.height.length; i++) {
    assert.equal(field.height[i], 0, 'Settled field must zero out height buffer');
  }
});

test('2D Wave PDE reset() and invalid dimensions are safe', () => {
  const field = ripple.createWaveField(16, 12, () => 0.4);
  field.disturb(8, 6);
  field.advance(0.02);
  assert.equal(field.active(), true);
  field.reset();
  assert.equal(field.active(), false);

  const empty = ripple.createWaveField(0, 0);
  empty.disturb(0, 0);
  empty.advance(NaN);
  assert.equal(empty.active(), false);
});
