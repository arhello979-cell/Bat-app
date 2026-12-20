export const STAGE1_REST_PROGRESS = 0.0;
export const STAGE2_LOCK_PROGRESS = 0.24;
export const STAGE3_ENTRY_MIN_PROGRESS = 0.41;

export const STAGE2_LOCK_COOLDOWN_MS = 520;
export const STAGE2_WHEEL_IDLE_GAP_MS = 180;

// Moderate upward scroll resistance applied exclusively when returning from Stage 3 -> Stage 1
export const STAGE3_BACK_ENTRY_COOLDOWN_MS = 450;
export const STAGE3_BACK_REQUIRED_DELTA_PX = 200;
export const STAGE3_BACK_KEY_DELTA_PX = 110;
export const STAGE3_BACK_DECAY_PX_PER_SEC = 190;
export const STAGE3_BACK_PROGRESS_MAX = 0.495;
export const STAGE3_BACK_SETTLE_PROGRESS = 0.48;

export type Stage2GatePhase =
  | 'stage1'
  | 'entering-stage2'
  | 'stage2-locked'
  | 'entering-stage3'
  | 'stage3';

export interface Stage2GateState {
  phase: Stage2GatePhase;
  lockedAtMs: number;
  sawInputGapSinceLock: boolean;
  lastDownwardEventMs: number;
  stage3EnteredAtMs: number;
  stage3BackDeltaPx: number;
  stage3LastBackEventMs: number;
}

export type Stage2GateAction =
  | { type: 'none' }
  | { type: 'animate-to-stage2' }
  | { type: 'animate-to-stage3' }
  | { type: 'jump-direct-stage1' };

export function createInitialStage2GateState(): Stage2GateState {
  return {
    phase: 'stage1',
    lockedAtMs: 0,
    sawInputGapSinceLock: false,
    lastDownwardEventMs: 0,
    stage3EnteredAtMs: 0,
    stage3BackDeltaPx: 0,
    stage3LastBackEventMs: 0,
  };
}

export function onStage2LockArrived(state: Stage2GateState, nowMs: number): Stage2GateState {
  return {
    phase: 'stage2-locked',
    lockedAtMs: nowMs,
    sawInputGapSinceLock: false,
    lastDownwardEventMs: state.lastDownwardEventMs,
    stage3EnteredAtMs: 0,
    stage3BackDeltaPx: 0,
    stage3LastBackEventMs: 0,
  };
}

export function onStage3Arrived(nowMs = 0): Stage2GateState {
  return {
    phase: 'stage3',
    lockedAtMs: 0,
    sawInputGapSinceLock: false,
    lastDownwardEventMs: 0,
    stage3EnteredAtMs: nowMs,
    stage3BackDeltaPx: 0,
    stage3LastBackEventMs: 0,
  };
}

export function onDirectStage1Reset(): Stage2GateState {
  return createInitialStage2GateState();
}

/**
 * Smoothly decays accumulated Stage 3 -> Stage 1 upward scroll delta over idle time
 * so brief or accidental back-swipes settle cleanly at Stage 3.
 */
export function decayStage3BackDelta(state: Stage2GateState, nowMs: number): Stage2GateState {
  if (state.phase !== 'stage3' || state.stage3BackDeltaPx <= 0) {
    return state;
  }
  if (state.stage3LastBackEventMs <= 0) {
    return {
      ...state,
      stage3BackDeltaPx: 0,
      stage3LastBackEventMs: 0,
    };
  }
  const elapsedMs = Math.max(0, nowMs - state.stage3LastBackEventMs);
  if (elapsedMs <= 0) return state;

  const decayed = Math.max(
    0,
    state.stage3BackDeltaPx - (elapsedMs / 1000) * STAGE3_BACK_DECAY_PX_PER_SEC
  );
  if (decayed === state.stage3BackDeltaPx) return state;

  return {
    ...state,
    stage3BackDeltaPx: decayed,
    stage3LastBackEventMs: decayed > 0 ? nowMs : 0,
  };
}

export interface Stage2GestureInput {
  direction: 'down' | 'up';
  source: 'wheel' | 'touch' | 'key';
  nowMs: number;
  currentProgress: number;
  /** Magnitude of the upward scroll/swipe gesture in pixels (used only for Stage 3 -> Stage 1 resistance). */
  deltaPx?: number;
}

/**
 * Pure two-step Stage 2 safety gate and direct backward jump controller.
 * - Step 1: downward scroll from Stage 1 enters Stage 2 and locks on the Question.
 * - Step 2: a second deliberate downward gesture advances into Stage 3.
 * - Backward from Stage 2: jumps directly back to Stage 1 (Hero).
 * - Backward from Stage 3 (<= 0.495): requires higher cumulative upward scroll delta
 *   after an entry cooldown (with smooth decay on idle/downward input) before jumping
 *   directly back to Stage 1.
 */
export function evaluateStage2Gesture(
  state: Stage2GateState,
  input: Stage2GestureInput
): { nextState: Stage2GateState; action: Stage2GateAction } {
  const { direction, source, nowMs, currentProgress } = input;

  if (state.phase === 'stage1') {
    if (direction === 'down') {
      return {
        nextState: {
          phase: 'entering-stage2',
          lockedAtMs: 0,
          sawInputGapSinceLock: false,
          lastDownwardEventMs: nowMs,
          stage3EnteredAtMs: 0,
          stage3BackDeltaPx: 0,
          stage3LastBackEventMs: 0,
        },
        action: { type: 'animate-to-stage2' },
      };
    }
    return { nextState: state, action: { type: 'none' } };
  }

  if (state.phase === 'entering-stage2') {
    if (direction === 'up') {
      return {
        nextState: createInitialStage2GateState(),
        action: { type: 'jump-direct-stage1' },
      };
    }
    return {
      nextState: { ...state, lastDownwardEventMs: nowMs },
      action: { type: 'none' },
    };
  }

  if (state.phase === 'stage2-locked') {
    if (direction === 'up') {
      return {
        nextState: createInitialStage2GateState(),
        action: { type: 'jump-direct-stage1' },
      };
    }

    // Track wheel inertia gaps so one continuous trackpad flick doesn't skip the locked question
    const msSinceLock = nowMs - state.lockedAtMs;
    const msSincePrevDown = nowMs - state.lastDownwardEventMs;
    const hadGap =
      state.sawInputGapSinceLock ||
      source === 'touch' ||
      source === 'key' ||
      msSincePrevDown >= STAGE2_WHEEL_IDLE_GAP_MS;

    const canAdvance = msSinceLock >= STAGE2_LOCK_COOLDOWN_MS && hadGap;

    if (canAdvance) {
      return {
        nextState: {
          phase: 'entering-stage3',
          lockedAtMs: 0,
          sawInputGapSinceLock: false,
          lastDownwardEventMs: nowMs,
          stage3EnteredAtMs: 0,
          stage3BackDeltaPx: 0,
          stage3LastBackEventMs: 0,
        },
        action: { type: 'animate-to-stage3' },
      };
    }

    return {
      nextState: {
        ...state,
        sawInputGapSinceLock: hadGap,
        lastDownwardEventMs: nowMs,
      },
      action: { type: 'none' },
    };
  }

  if (state.phase === 'entering-stage3') {
    if (direction === 'up') {
      return {
        nextState: createInitialStage2GateState(),
        action: { type: 'jump-direct-stage1' },
      };
    }
    return { nextState: state, action: { type: 'none' } };
  }

  // Stage 3: scrolling downward immediately clears any accumulated upward back-swipe delta
  if (direction === 'down') {
    if (state.stage3BackDeltaPx > 0 || state.stage3LastBackEventMs > 0) {
      return {
        nextState: {
          ...state,
          stage3BackDeltaPx: 0,
          stage3LastBackEventMs: 0,
        },
        action: { type: 'none' },
      };
    }
    return { nextState: state, action: { type: 'none' } };
  }

  // Inside Stage 4/5 (> 0.495), upward scroll never skips Stage 3 to Stage 1
  if (currentProgress > STAGE3_BACK_PROGRESS_MAX) {
    return {
      nextState:
        state.stage3BackDeltaPx > 0
          ? { ...state, stage3BackDeltaPx: 0, stage3LastBackEventMs: 0 }
          : state,
      action: { type: 'none' },
    };
  }

  // Brief cooldown immediately after entering Stage 3 absorbs lingering bounce/back-swipes
  const insideEntryCooldown =
    state.stage3EnteredAtMs > 0 &&
    nowMs - state.stage3EnteredAtMs < STAGE3_BACK_ENTRY_COOLDOWN_MS;
  if (insideEntryCooldown) {
    return {
      nextState: {
        ...state,
        stage3BackDeltaPx: 0,
        stage3LastBackEventMs: 0,
      },
      action: { type: 'none' },
    };
  }

  const decayedState = decayStage3BackDelta(state, nowMs);
  const impulsePx =
    source === 'key'
      ? Math.max(STAGE3_BACK_KEY_DELTA_PX, Math.abs(input.deltaPx ?? 0))
      : Math.max(0, Math.abs(input.deltaPx ?? 0));
  const nextDeltaPx = decayedState.stage3BackDeltaPx + impulsePx;

  if (nextDeltaPx >= STAGE3_BACK_REQUIRED_DELTA_PX) {
    return {
      nextState: createInitialStage2GateState(),
      action: { type: 'jump-direct-stage1' },
    };
  }

  return {
    nextState: {
      ...decayedState,
      stage3BackDeltaPx: nextDeltaPx,
      stage3LastBackEventMs: nowMs,
    },
    action: { type: 'none' },
  };
}
