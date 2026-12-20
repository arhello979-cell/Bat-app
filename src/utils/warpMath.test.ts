import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clampWarp,
  computeTrackScrollProgress,
  computeWarpSpeed,
  pickStreakColorIndex,
  smoothstepWarp,
} from './warpMath.ts';

test('clampWarp and smoothstepWarp stay strictly bounded', () => {
  assert.equal(clampWarp(-2, 0, 1), 0);
  assert.equal(clampWarp(2.5, 0, 1), 1);
  assert.equal(smoothstepWarp(0, 1, -0.5), 0);
  assert.equal(smoothstepWarp(0, 1, 0.5), 0.5);
  assert.equal(smoothstepWarp(0, 1, 1.5), 1);
});

test('computeWarpSpeed ramps smoothly and settles near exit', () => {
  const entrySpeed = computeWarpSpeed(0);
  const peakSpeed = computeWarpSpeed(0.4);
  const exitSpeed = computeWarpSpeed(1);
  assert.ok(Math.abs(entrySpeed - 0.88) < 1e-6);
  assert.ok(peakSpeed > entrySpeed);
  assert.ok(exitSpeed < peakSpeed);
});

test('computeTrackScrollProgress maps track top offset into 0..1 cleanly', () => {
  assert.equal(computeTrackScrollProgress(200, 1980, 900), 0);
  assert.equal(computeTrackScrollProgress(-540, 1980, 900), 0.5);
  assert.equal(computeTrackScrollProgress(-1400, 1980, 900), 1);
});

test('pickStreakColorIndex distributes weighted palette rolls cleanly', () => {
  assert.equal(pickStreakColorIndex(0.1), 0);
  assert.equal(pickStreakColorIndex(0.55), 1);
  assert.equal(pickStreakColorIndex(0.8), 2);
  assert.equal(pickStreakColorIndex(0.95), 3);
});
