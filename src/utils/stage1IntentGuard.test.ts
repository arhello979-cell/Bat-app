import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createStage1TouchIntentState,
  evaluateStage1TouchIntent,
  isDeliberateStage1WheelDown,
  isExplicitStage1ScrollExit,
  STAGE1_ORBIT_COOLDOWN_MS,
  STAGE1_SCROLL_EXIT_MIN_PROGRESS,
  STAGE1_TOUCH_SWIPE_MIN_DY_PX,
  STAGE1_WHEEL_DEADZONE_PX,
} from './stage1IntentGuard';

test('isDeliberateStage1WheelDown blocks zoom, orbiting, cooldown inertia, horizontal pans, and micro-jitter', () => {
  const base = {
    deltaX: 0,
    deltaY: 120,
    ctrlKey: false,
    metaKey: false,
    isMouseOrbiting: false,
    lastOrbitEndMs: 0,
    nowMs: 2000,
  };

  assert.equal(isDeliberateStage1WheelDown(base), true);
  assert.equal(isDeliberateStage1WheelDown({ ...base, ctrlKey: true }), false);
  assert.equal(isDeliberateStage1WheelDown({ ...base, metaKey: true }), false);
  assert.equal(isDeliberateStage1WheelDown({ ...base, isMouseOrbiting: true }), false);
  assert.equal(
    isDeliberateStage1WheelDown({ ...base, lastOrbitEndMs: 2000 - STAGE1_ORBIT_COOLDOWN_MS + 40 }),
    false
  );
  assert.equal(isDeliberateStage1WheelDown({ ...base, deltaY: STAGE1_WHEEL_DEADZONE_PX }), false);
  assert.equal(isDeliberateStage1WheelDown({ ...base, deltaX: 90, deltaY: 100 }), false);
  assert.equal(isDeliberateStage1WheelDown({ ...base, deltaX: 20, deltaY: 60 }), true);
});

test('evaluateStage1TouchIntent locks horizontal/diagonal drags to orbit and requires vertical dominance', () => {
  // Micro-movement never triggers
  let state = createStage1TouchIntentState(200, 400);
  let res = evaluateStage1TouchIntent(state, 202, 385);
  assert.equal(res.triggerStage2, false);
  assert.equal(res.nextState.lockedToOrbit, false);

  // Horizontal orbit drag locks the entire gesture even if finger later curves upward strongly
  res = evaluateStage1TouchIntent(res.nextState, 240, 390);
  assert.equal(res.triggerStage2, false);
  assert.equal(res.nextState.lockedToOrbit, true);
  const curved = evaluateStage1TouchIntent(res.nextState, 242, 220);
  assert.equal(curved.triggerStage2, false);

  // Diagonal 1:1 drag also locks to orbit (|dy| <= |dx| * 1.4)
  state = createStage1TouchIntentState(200, 400);
  const diag = evaluateStage1TouchIntent(state, 230, 365);
  assert.equal(diag.triggerStage2, false);
  assert.equal(diag.nextState.lockedToOrbit, true);

  // Deliberate vertical swipe exceeding threshold with |dy| > |dx| * 1.4 triggers Stage 2
  state = createStage1TouchIntentState(200, 400);
  const vertical = evaluateStage1TouchIntent(
    state,
    210,
    400 - STAGE1_TOUCH_SWIPE_MIN_DY_PX - 12
  );
  assert.equal(vertical.triggerStage2, true);
});

test('isExplicitStage1ScrollExit ignores small bounce offsets and orbit states', () => {
  const base = {
    movedDown: true,
    rawProgress: STAGE1_SCROLL_EXIT_MIN_PROGRESS + 0.01,
    isMouseOrbiting: false,
    isTouchLockedToOrbit: false,
    lastOrbitEndMs: 0,
    nowMs: 3000,
  };

  assert.equal(isExplicitStage1ScrollExit(base), true);
  assert.equal(isExplicitStage1ScrollExit({ ...base, movedDown: false }), false);
  assert.equal(isExplicitStage1ScrollExit({ ...base, rawProgress: 0.03 }), false);
  assert.equal(isExplicitStage1ScrollExit({ ...base, isMouseOrbiting: true }), false);
  assert.equal(isExplicitStage1ScrollExit({ ...base, isTouchLockedToOrbit: true }), false);
  assert.equal(
    isExplicitStage1ScrollExit({ ...base, lastOrbitEndMs: 3000 - STAGE1_ORBIT_COOLDOWN_MS + 20 }),
    false
  );
});
