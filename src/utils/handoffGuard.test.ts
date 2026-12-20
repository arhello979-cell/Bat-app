import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CORE_ALIGN_FOV_DEG,
  CORE_ALIGN_LAT_DEG,
  CORE_ALIGN_LON_DEG,
  createInitialHandoffState,
  DOWNWARD_INPUT_WINDOW_MS,
  evaluateArmedPortalGesture,
  HANDOFF_DWELL_MS,
  HANDOFF_EXIT_PROGRESS,
  isCoreAligned,
  onPortalArmedArrived,
  onPortalLaunchComplete,
  PORTAL_ARMED_COOLDOWN_MS,
  PORTAL_ARMED_PROGRESS,
  stepHandoffGuard,
} from './handoffGuard';
import { computeBridgeState } from './bridgeMath';
import { computePortalState } from './portalMath';

test('isCoreAligned wraps 360-degree longitude shortest arc accurately', () => {
  assert.equal(isCoreAligned(CORE_ALIGN_LON_DEG, CORE_ALIGN_LAT_DEG, CORE_ALIGN_FOV_DEG), true);
  assert.equal(isCoreAligned(-60, 0.5, 44.5), true);
  assert.equal(isCoreAligned(660, 0, 44), true);
  assert.equal(isCoreAligned(120, 0, 44), false);
  assert.equal(isCoreAligned(300, 12, 44), false);
});

test('PORTAL_ARMED_PROGRESS frames Core shield fully closed with zero laser or split', () => {
  const bridge = computeBridgeState(PORTAL_ARMED_PROGRESS);
  const portal = computePortalState(bridge.portalProgress);
  assert.equal(portal.portalEngaged, true);
  assert.equal(portal.portalLayerOpacity, 1);
  assert.equal(portal.stage3HudOpacity, 0);
  assert.equal(portal.laserIntensity, 0);
  assert.equal(portal.splitOffsetX, 0);
  assert.equal(portal.portalRingOpacity, 0);
  assert.equal(portal.stageOpacity, 0);
});

test('stepHandoffGuard requires Core alignment before 2s dwell and arms without auto-splitting', () => {
  assert.equal(HANDOFF_DWELL_MS, 2000);
  assert.equal(DOWNWARD_INPUT_WINDOW_MS, 160);

  let state = createInitialHandoffState();
  let now = 1000;

  // Not aligned -> stays aligning at 0ms
  const unaligned = stepHandoffGuard(state, {
    globalProgress: HANDOFF_EXIT_PROGRESS + 0.01,
    coreAligned: false,
    nowMs: now,
    dtMs: 100,
    lastDownwardInputAtMs: now - 20,
    upwardScroll: false,
  });
  assert.equal(unaligned.phase, 'aligning');
  assert.equal(unaligned.dwellMs, 0);
  assert.equal(unaligned.portalUnlocked, false);

  // 1000ms active downward scroll while aligned
  for (let i = 0; i < 10; i++) {
    now += 100;
    state = stepHandoffGuard(state, {
      globalProgress: HANDOFF_EXIT_PROGRESS + 0.01,
      coreAligned: true,
      nowMs: now,
      dtMs: 100,
      lastDownwardInputAtMs: now - 30,
      upwardScroll: false,
    });
  }
  assert.equal(state.phase, 'dwelling');
  assert.equal(state.dwellMs, 1000);

  // Inactivity > 160ms pauses immediately at 1000ms
  now += 180;
  const paused = stepHandoffGuard(state, {
    globalProgress: HANDOFF_EXIT_PROGRESS + 0.01,
    coreAligned: true,
    nowMs: now,
    dtMs: 100,
    lastDownwardInputAtMs: now - 180,
    isTouchDraggingDown: false,
    upwardScroll: false,
  });
  assert.equal(paused.phase, 'paused');
  assert.equal(paused.dwellMs, 1000);

  // Drifting off Core lock cancels cleanly back to aligning with dwellMs = 0
  const lostCore = stepHandoffGuard(paused, {
    globalProgress: HANDOFF_EXIT_PROGRESS + 0.01,
    coreAligned: false,
    nowMs: now + 50,
    dtMs: 50,
    lastDownwardInputAtMs: now + 40,
    upwardScroll: false,
  });
  assert.equal(lostCore.phase, 'aligning');
  assert.equal(lostCore.dwellMs, 0);

  // Upward scroll resets timer cleanly to 0
  const reset = stepHandoffGuard(paused, {
    globalProgress: HANDOFF_EXIT_PROGRESS + 0.01,
    coreAligned: true,
    nowMs: now + 50,
    dtMs: 50,
    lastDownwardInputAtMs: 0,
    upwardScroll: true,
  });
  assert.equal(reset.dwellMs, 0);

  // Completing 2000ms transitions to arming (NOT auto-unlocked)
  state = reset;
  for (let i = 0; i < 20; i++) {
    now += 100;
    state = stepHandoffGuard(state, {
      globalProgress: HANDOFF_EXIT_PROGRESS + 0.02,
      coreAligned: true,
      nowMs: now,
      dtMs: 100,
      lastDownwardInputAtMs: now - 20,
      upwardScroll: false,
    });
  }
  assert.equal(state.phase, 'arming');
  assert.equal(state.dwellMs, HANDOFF_DWELL_MS);
  assert.equal(state.portalUnlocked, false);
});

test('evaluateArmedPortalGesture guards against inertia, launches uninterrupted on next deliberate scroll, and cancels on upward scroll', () => {
  const arming = {
    ...createInitialHandoffState(),
    phase: 'arming' as const,
    dwellMs: HANDOFF_DWELL_MS,
    lastDownwardEventMs: 1000,
  };
  const armed = onPortalArmedArrived(arming, 1650);
  assert.equal(armed.phase, 'armed');
  assert.equal(armed.portalUnlocked, false);

  // Continuous wheel inertia ticks every 100ms (no idle gap) must stay armed even past cooldown
  let cur = armed;
  for (let t = 1770; t <= 1650 + PORTAL_ARMED_COOLDOWN_MS + 100; t += 100) {
    const tickRes = evaluateArmedPortalGesture(cur, {
      direction: 'down',
      source: 'wheel',
      nowMs: t,
    });
    assert.equal(tickRes.action, 'none');
    assert.equal(tickRes.nextState.phase, 'armed');
    cur = tickRes.nextState;
  }

  // Deliberate downward scroll after idle gap launches uninterrupted Stage 4 sequence
  const launch = evaluateArmedPortalGesture(cur, {
    direction: 'down',
    source: 'wheel',
    nowMs: cur.lastDownwardEventMs + 250,
  });
  assert.equal(launch.action, 'launch-portal');
  assert.equal(launch.nextState.phase, 'launching');

  // stepHandoffGuard preserves launching uninterrupted regardless of input gaps
  const midLaunch = stepHandoffGuard(launch.nextState, {
    globalProgress: 0.78,
    coreAligned: false,
    nowMs: 3000,
    dtMs: 16,
    lastDownwardInputAtMs: 0,
    upwardScroll: false,
  });
  assert.equal(midLaunch.phase, 'launching');
  assert.equal(midLaunch.shouldClampArmedScroll, false);

  // Upward scroll while armed cancels cleanly back to Stage 3
  const canceled = evaluateArmedPortalGesture(armed, {
    direction: 'up',
    source: 'touch',
    nowMs: 2200,
  });
  assert.equal(canceled.action, 'cancel-to-stage3');
  assert.equal(canceled.nextState.phase, 'idle');
  assert.equal(canceled.nextState.dwellMs, 0);

  // Completion marks unlocked
  const unlocked = onPortalLaunchComplete();
  assert.equal(unlocked.phase, 'unlocked');
  assert.equal(unlocked.portalUnlocked, true);
});

test('stepHandoffGuard resets when leaving exit zone and unlocks immediately on explicit bypass', () => {
  const unlocked = stepHandoffGuard(createInitialHandoffState(), {
    globalProgress: 0.48,
    coreAligned: false,
    nowMs: 500,
    dtMs: 16,
    lastDownwardInputAtMs: 0,
    upwardScroll: false,
    bypassRequested: true,
  });
  assert.equal(unlocked.phase, 'unlocked');
  assert.equal(unlocked.portalUnlocked, true);

  const backInStage3 = stepHandoffGuard(unlocked, {
    globalProgress: 0.48,
    coreAligned: false,
    nowMs: 1000,
    dtMs: 16,
    lastDownwardInputAtMs: 0,
    upwardScroll: false,
  });
  assert.equal(backInStage3.phase, 'idle');
  assert.equal(backInStage3.portalUnlocked, false);
  assert.equal(backInStage3.dwellMs, 0);
});
