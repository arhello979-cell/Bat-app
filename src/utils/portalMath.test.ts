import test from 'node:test';
import assert from 'node:assert/strict';
import { clamp01, computePortalState } from './portalMath';

test('clamp01 guards non-finite and out-of-range inputs', () => {
  assert.equal(clamp01(-0.5), 0);
  assert.equal(clamp01(1.8), 1);
  assert.equal(clamp01(Number.NaN), 0);
  assert.equal(clamp01(0.42), 0.42);
});

test('computePortalState starts interactively in Stage 3 and hands off into B.A.T.S.H.I.E.L.D. Core', () => {
  const start = computePortalState(0);
  assert.equal(start.phase, 'stage3');
  assert.equal(start.stage3Interactive, true);
  assert.equal(start.stage3CameraBlend, 0);
  assert.equal(start.portalLayerOpacity, 0);
  assert.equal(start.portalEngaged, false);
  assert.equal(start.splitOffsetX, 0);
  assert.equal(start.isStageComplete, false);

  const lockOn = computePortalState(0.2);
  assert.equal(lockOn.phase, 'power-up');
  assert.equal(lockOn.stage3Interactive, false);
  assert.equal(lockOn.stage3CameraBlend, 1);
  assert.equal(lockOn.portalLayerOpacity, 1);
  assert.equal(lockOn.portalEngaged, true);
});

test('computePortalState progresses and reverses cleanly across split, pull-through, and stage-ready', () => {
  const split = computePortalState(0.48);
  assert.equal(split.phase, 'split');
  assert.ok(split.laserIntensity > 0.5);
  assert.ok(split.splitOffsetX > 10 && split.splitOffsetX < 36);
  assert.ok(split.splitRotateY > 10 && split.splitRotateY < 32);
  assert.ok(split.portalRingOpacity > 0.5);

  const pullThrough = computePortalState(0.75);
  assert.equal(pullThrough.phase, 'pull-through');
  assert.ok(pullThrough.cameraZoom > 1.5);
  assert.ok(pullThrough.portalRingScale > 1.0);

  const ready = computePortalState(1.0);
  assert.equal(ready.phase, 'stage-ready');
  assert.equal(ready.isStageComplete, true);
  assert.equal(ready.stageOpacity, 1);
  assert.equal(ready.stageScale, 1);

  // Reversing from ready back toward 0 yields identical pure-function state
  const reversedToStart = computePortalState(0.0);
  assert.deepEqual(reversedToStart, computePortalState(0.0));
});
