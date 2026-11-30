import test from 'node:test';
import assert from 'node:assert/strict';
import {
  TAHOE_EXACT_OPTICS,
  clampOpticsConfig,
  roundedBoxSDF,
  roundedBoxGradient,
  computeBevelNormal,
  computeSnellDisplacement,
  computeChromaticDisplacements,
  schlickFresnel,
  computeAdaptiveBackingDpr,
} from './glassOptics';

test('roundedBoxSDF returns negative inside, zero on edge, positive outside', () => {
  const halfW = 240;
  const halfH = 42;
  const radius = 26;

  // Center is deeply inside
  assert.ok(roundedBoxSDF(0, 0, halfW, halfH, radius) < -40);
  // Top edge midpoint is exactly on boundary
  assert.ok(Math.abs(roundedBoxSDF(0, -halfH, halfW, halfH, radius)) < 1e-6);
  // Outside point is positive
  assert.ok(roundedBoxSDF(halfW + 10, 0, halfW, halfH, radius) > 9);
  // Corner outside the rounded arc is positive
  assert.ok(roundedBoxSDF(halfW, halfH, halfW, halfH, radius) > 0);
});

test('roundedBoxGradient points outward on all four edges', () => {
  const halfW = 200;
  const halfH = 40;
  const r = 24;

  const top = roundedBoxGradient(0, -halfH + 4, halfW, halfH, r);
  assert.ok(top.gy < -0.95 && Math.abs(top.gx) < 0.05);

  const bottom = roundedBoxGradient(0, halfH - 4, halfW, halfH, r);
  assert.ok(bottom.gy > 0.95 && Math.abs(bottom.gx) < 0.05);

  const left = roundedBoxGradient(-halfW + 4, 0, halfW, halfH, r);
  assert.ok(left.gx < -0.95 && Math.abs(left.gy) < 0.05);

  const right = roundedBoxGradient(halfW - 4, 0, halfW, halfH, r);
  assert.ok(right.gx > 0.95 && Math.abs(right.gy) < 0.05);
});

test('computeBevelNormal is steep near rim and flat in center plateau', () => {
  const rim = computeBevelNormal(1, -1, 0, 20, 2.4);
  const mid = computeBevelNormal(10, -1, 0, 20, 2.4);
  const center = computeBevelNormal(28, -1, 0, 20, 2.4);

  assert.ok(Math.abs(rim.nx) > Math.abs(mid.nx));
  assert.ok(Math.abs(mid.nx) > Math.abs(center.nx));
  assert.ok(center.nz > 0.99);
  assert.ok(rim.nx < 0);
});

test('Snell refraction bends inward (-N.xy) when IOR > 1 and zero when normal is flat', () => {
  // Left edge normal points left (-x)
  const leftRefract = computeSnellDisplacement(-0.7, 0, Math.sqrt(1 - 0.49), 1.52, 26);
  // Sample displacement shifts inward (+x) to pull interior/background outward around the bevel
  assert.ok(leftRefract.dx > 3);
  assert.ok(Math.abs(leftRefract.dy) < 1e-6);

  const flatRefract = computeSnellDisplacement(0, 0, 1, 1.52, 26);
  assert.equal(flatRefract.dx, 0);
  assert.equal(flatRefract.dy, 0);
});

test('Cauchy chromatic dispersion separates R, G, B monotonically on curved bevel', () => {
  const disp = computeChromaticDisplacements(-0.72, 0, Math.sqrt(1 - 0.72 * 0.72), 1.52, 26, 0.05);
  assert.ok(disp.b.dx > disp.g.dx);
  assert.ok(disp.g.dx > disp.r.dx);
  assert.ok(disp.b.dx - disp.r.dx > 0.4);
});

test('Schlick Fresnel increases sharply at grazing angles', () => {
  const headOn = schlickFresnel(1.0, 1.52);
  const grazing = schlickFresnel(0.15, 1.52);
  assert.ok(headOn > 0.03 && headOn < 0.06);
  assert.ok(grazing > 0.45);
});

test('clampOpticsConfig clamps extreme inputs and preserves valid defaults', () => {
  const clamped = clampOpticsConfig({
    ior: 99,
    blurRadius: -10,
    dispersion: Number.NaN,
    bevelWidth: 2,
  });
  assert.equal(clamped.ior, 2.2);
  assert.equal(clamped.blurRadius, 0);
  assert.equal(clamped.dispersion, TAHOE_EXACT_OPTICS.dispersion);
  assert.equal(clamped.bevelWidth, 6);
});

test('computeAdaptiveBackingDpr scales up smoothly on zoom and respects GPU texture limits', () => {
  // 2x Retina + 2.5x pinch zoom on a 580x226 dock -> 5x crisp supersampling
  const zoomedDock = computeAdaptiveBackingDpr(2, 2.5, 1, 580, 226, 4096, 6);
  assert.equal(zoomedDock, 5);

  // Full viewport 1440x900 at 4x zoom safely clamps to 4096/1440 ≈ 2.844
  const fullScene = computeAdaptiveBackingDpr(2, 2, 1, 1440, 900, 4096, 4);
  assert.ok(fullScene * 1440 <= 4096.001);
  assert.ok(fullScene > 2.8);

  // Extreme zoom respects maxDpr cap
  const capped = computeAdaptiveBackingDpr(4, 3, 1.55, 580, 226, 4096, 6);
  assert.equal(capped, 6);
});
