import test from 'node:test';
import assert from 'node:assert/strict';
import { computeBridgeState, STAGE3_REST_PROGRESS } from './bridgeMath';

test('computeBridgeState begins interactively on Stage 1 Hero with zero vignette, blur, or zoom', () => {
  const s = computeBridgeState(0);
  assert.equal(s.stage1Opacity, 1);
  assert.equal(s.stage1Scale, 1);
  assert.equal(s.stage1BlurPx, 0);
  assert.equal(s.stage1VignetteOpacity, 0);
  assert.equal(s.stage1Interactive, true);
  assert.equal(s.stage2Opacity, 0);
  assert.equal(s.stage2HorizonRingOpacity, 0);
  assert.equal(s.stage3Opacity, 0);
  assert.equal(s.portalProgress, 0);
});

test('computeBridgeState pulls Hero inward with vignette while igniting hyperspace streaks into Question Lock', () => {
  const pullIn = computeBridgeState(0.12);
  assert.ok(pullIn.stage1Opacity > 0 && pullIn.stage1Opacity < 1);
  assert.ok(pullIn.stage1Scale > 1.05);
  assert.ok(pullIn.stage1VignetteOpacity > 0.5);
  assert.ok(pullIn.stage2Opacity > 0.6);
  assert.equal(pullIn.stage2ShouldStartTyping, true);

  const warpPeak = computeBridgeState(0.24);
  assert.equal(warpPeak.stage1Opacity, 0);
  assert.equal(warpPeak.stage2Opacity, 1);
  assert.ok(warpPeak.stage2MistOpacity > 0.85);
  assert.ok(warpPeak.stage2WarpSpeed > 1.9);
  assert.equal(warpPeak.stage2QuestionVisible, true);
});

test('computeBridgeState unfolds streaks into dark horizon ring while Stage 3 dome settles on Core plateau', () => {
  const unfold = computeBridgeState(0.37);
  assert.equal(unfold.stage2QuestionOpacity, 0);
  assert.ok(unfold.stage2Opacity > 0 && unfold.stage2Opacity < 1);
  assert.ok(unfold.stage2HorizonRingOpacity > 0.4);
  assert.ok(unfold.stage2HorizonRingScale > 0.7 && unfold.stage2HorizonRingScale < 1.24);
  assert.ok(unfold.stage3Opacity > 0 && unfold.stage3Opacity < 1);
  assert.ok(unfold.stage3Scale > 1 && unfold.stage3Scale < 1.12);
  assert.ok(unfold.stage2WarpSpeed < 1.3);

  const stage3Rest = computeBridgeState(STAGE3_REST_PROGRESS);
  assert.equal(stage3Rest.stage2Opacity, 0);
  assert.equal(stage3Rest.stage2HorizonRingOpacity, 0);
  assert.equal(stage3Rest.stage3Opacity, 1);
  assert.equal(stage3Rest.stage3Scale, 1);
  assert.equal(stage3Rest.stage3BlurPx, 0);
  assert.equal(stage3Rest.stage3Interactive, true);
  assert.equal(stage3Rest.portalProgress, 0);
});

test('computeBridgeState honors reduced motion and SwiftShader blur bypass cleanly', () => {
  const portalEnd = computeBridgeState(1.0);
  assert.equal(portalEnd.stage3Interactive, false);
  assert.equal(portalEnd.portalProgress, 1);

  const reduced = computeBridgeState(0.12, true);
  assert.equal(reduced.stage1Scale, 1);
  assert.equal(reduced.stage1BlurPx, 0);
  assert.equal(reduced.stage2QuestionScale, 1);

  const noBlur = computeBridgeState(0.12, false, true);
  assert.ok(noBlur.stage1Scale > 1);
  assert.equal(noBlur.stage1BlurPx, 0);
});
