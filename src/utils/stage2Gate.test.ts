import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createInitialStage2GateState,
  decayStage3BackDelta,
  evaluateStage2Gesture,
  onStage2LockArrived,
  onStage3Arrived,
  STAGE2_LOCK_COOLDOWN_MS,
  STAGE3_BACK_ENTRY_COOLDOWN_MS,
  STAGE3_BACK_REQUIRED_DELTA_PX,
} from './stage2Gate';

test('Step 1 enters Stage 2 and locks comfortably without skipping into Stage 3', () => {
  const initial = createInitialStage2GateState();

  const step1 = evaluateStage2Gesture(initial, {
    direction: 'down',
    source: 'wheel',
    nowMs: 1000,
    currentProgress: 0,
  });
  assert.equal(step1.action.type, 'animate-to-stage2');
  assert.equal(step1.nextState.phase, 'entering-stage2');

  // Arrive and lock at Stage 2 Question
  const locked = onStage2LockArrived(step1.nextState, 1900);
  assert.equal(locked.phase, 'stage2-locked');

  // Immediate inertia wheel tick inside cooldown must stay locked on Question
  const inertia = evaluateStage2Gesture(locked, {
    direction: 'down',
    source: 'wheel',
    nowMs: 2050,
    currentProgress: 0.24,
  });
  assert.equal(inertia.action.type, 'none');
  assert.equal(inertia.nextState.phase, 'stage2-locked');
});

test('Step 2 advances from locked Stage 2 into Stage 3 on deliberate second downward gesture', () => {
  const entered = evaluateStage2Gesture(createInitialStage2GateState(), {
    direction: 'down',
    source: 'wheel',
    nowMs: 1000,
    currentProgress: 0,
  });
  const locked = onStage2LockArrived(entered.nextState, 1900);

  const step2 = evaluateStage2Gesture(locked, {
    direction: 'down',
    source: 'wheel',
    nowMs: 1900 + STAGE2_LOCK_COOLDOWN_MS + 100,
    currentProgress: 0.24,
  });
  assert.equal(step2.action.type, 'animate-to-stage3');
  assert.equal(step2.nextState.phase, 'entering-stage3');

  const arrived = onStage3Arrived(3000);
  assert.equal(arrived.phase, 'stage3');
  assert.equal(arrived.stage3EnteredAtMs, 3000);
});

test('Stage 2 backward behavior remains an immediate direct jump to Stage 1', () => {
  const locked = onStage2LockArrived(
    {
      ...createInitialStage2GateState(),
      phase: 'entering-stage2',
      lastDownwardEventMs: 1000,
    },
    1900
  );

  const fromStage2 = evaluateStage2Gesture(locked, {
    direction: 'up',
    source: 'wheel',
    nowMs: 2200,
    currentProgress: 0.24,
    deltaPx: 80,
  });
  assert.equal(fromStage2.action.type, 'jump-direct-stage1');
  assert.equal(fromStage2.nextState.phase, 'stage1');
});

test('Stage 3 -> Stage 1 requires moderate cooldown and cumulative upward delta before jumping', () => {
  let state = onStage3Arrived(3000);

  // Inside entry cooldown (450ms): even a large upward swipe is absorbed and settles at Stage 3
  const duringCooldown = evaluateStage2Gesture(state, {
    direction: 'up',
    source: 'wheel',
    nowMs: 3000 + STAGE3_BACK_ENTRY_COOLDOWN_MS - 80,
    currentProgress: 0.48,
    deltaPx: STAGE3_BACK_REQUIRED_DELTA_PX + 100,
  });
  assert.equal(duringCooldown.action.type, 'none');
  assert.equal(duringCooldown.nextState.phase, 'stage3');
  assert.equal(duringCooldown.nextState.stage3BackDeltaPx, 0);

  // Past cooldown: a single quick flick (110px) stays in Stage 3
  const t1 = 3000 + STAGE3_BACK_ENTRY_COOLDOWN_MS + 80;
  const firstTick = evaluateStage2Gesture(duringCooldown.nextState, {
    direction: 'up',
    source: 'wheel',
    nowMs: t1,
    currentProgress: 0.48,
    deltaPx: 110,
  });
  assert.equal(firstTick.action.type, 'none');
  assert.equal(firstTick.nextState.phase, 'stage3');
  assert.equal(firstTick.nextState.stage3BackDeltaPx, 110);

  // Downward scroll immediately resets accumulated upward delta
  const afterDown = evaluateStage2Gesture(firstTick.nextState, {
    direction: 'down',
    source: 'wheel',
    nowMs: t1 + 60,
    currentProgress: 0.48,
    deltaPx: 60,
  });
  assert.equal(afterDown.action.type, 'none');
  assert.equal(afterDown.nextState.stage3BackDeltaPx, 0);

  // Two deliberate upward ticks (~120px each, even with a brief mid-swipe pause) succeed
  const swipe1 = evaluateStage2Gesture(afterDown.nextState, {
    direction: 'up',
    source: 'wheel',
    nowMs: t1 + 120,
    currentProgress: 0.48,
    deltaPx: 120,
  });
  assert.equal(swipe1.action.type, 'none');

  const swipe2 = evaluateStage2Gesture(swipe1.nextState, {
    direction: 'up',
    source: 'wheel',
    nowMs: t1 + 320,
    currentProgress: 0.48,
    deltaPx: 125,
  });
  assert.equal(swipe2.action.type, 'jump-direct-stage1');
  assert.equal(swipe2.nextState.phase, 'stage1');

  // Inside Stage 4 portal scrub (> 0.495), upward scroll never skips Stage 3 to Stage 1
  const fromPortal = evaluateStage2Gesture(onStage3Arrived(1000), {
    direction: 'up',
    source: 'wheel',
    nowMs: 5000,
    currentProgress: 0.72,
    deltaPx: 600,
  });
  assert.equal(fromPortal.action.type, 'none');
  assert.equal(fromPortal.nextState.phase, 'stage3');
});

test('decayStage3BackDelta gently decays upward delta during pauses and clears to zero over longer idle time', () => {
  const withDelta = evaluateStage2Gesture(onStage3Arrived(1000), {
    direction: 'up',
    source: 'touch',
    nowMs: 2500,
    currentProgress: 0.48,
    deltaPx: 150,
  }).nextState;

  // Brief 250ms pause retains most progress (~102.5px left)
  const partial = decayStage3BackDelta(withDelta, 2750);
  assert.ok(partial.stage3BackDeltaPx > 95 && partial.stage3BackDeltaPx < 110);

  // Longer idle (> 1s) clears accumulated delta cleanly back to 0
  const cleared = decayStage3BackDelta(partial, 3900);
  assert.equal(cleared.stage3BackDeltaPx, 0);
  assert.equal(cleared.stage3LastBackEventMs, 0);
});
