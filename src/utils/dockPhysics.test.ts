import test from 'node:test';
import assert from 'node:assert/strict';
import {
  TAHOE_DOCK_METRICS,
  computeIconMagnification,
  computeDockSlots,
} from './dockPhysics';

test('computeIconMagnification peaks at distance 0 and decays smoothly to 1 outside radius', () => {
  const peak = computeIconMagnification(0, 0.5);
  const near = computeIconMagnification(45, 0.5);
  const far = computeIconMagnification(200, 0.5);
  const idle = computeIconMagnification(null, 0.5);

  assert.ok(peak.scale > near.scale);
  assert.ok(near.scale > 1);
  assert.equal(far.scale, 1);
  assert.equal(far.liftY, 0);
  assert.equal(idle.scale, 1);
  assert.ok(peak.liftY < 0);
});

test('computeDockSlots lays out 5 apps + separator + trash with non-overlapping monotonic centers', () => {
  const idle = computeDockSlots(5, null, 0.42, TAHOE_DOCK_METRICS);
  assert.equal(idle.appSlots.length, 5);
  assert.ok(idle.totalWidth > 400);
  assert.equal(idle.totalHeight, TAHOE_DOCK_METRICS.baseIconSize + TAHOE_DOCK_METRICS.paddingY * 2);

  for (let i = 1; i < idle.appSlots.length; i++) {
    assert.ok(idle.appSlots[i].centerX > idle.appSlots[i - 1].centerX);
  }
  assert.ok(idle.separatorX > idle.appSlots[4].centerX);
  assert.ok(idle.trashSlot.centerX > idle.separatorX);
});

test('dock expands smoothly when hovering an app icon', () => {
  const idle = computeDockSlots(5, null, 0.5, TAHOE_DOCK_METRICS);
  const targetX = idle.appSlots[2].centerX;
  const hovered = computeDockSlots(5, targetX, 0.5, TAHOE_DOCK_METRICS);

  assert.ok(hovered.totalWidth > idle.totalWidth);
  assert.ok(hovered.appSlots[2].scale > hovered.appSlots[0].scale);
  assert.ok(hovered.appSlots[2].scale > hovered.trashSlot.scale);
});
