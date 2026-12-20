import { clamp01 } from './portalMath';

export const HANDOFF_EXIT_PROGRESS = 0.54;
export const HANDOFF_CLAMP_PROGRESS = 0.56;
export const HANDOFF_DWELL_MS = 2000;
export const DOWNWARD_INPUT_WINDOW_MS = 160;

// Deadzones filter micro-jitter and accidental taps while keeping real gestures responsive
export const WHEEL_DOWN_DEADZONE_PX = 6;
export const WHEEL_UP_DEADZONE_PX = 8;
export const TOUCH_DOWN_DEADZONE_PX = 5;
export const TOUCH_UP_DEADZONE_PX = 8;
export const SCROLL_DOWN_DEADZONE_PX = 2;
export const SCROLL_UP_DEADZONE_PX = 6;

// Armed Core stage (Step 1 complete): Core shield centered & glowing, zero laser/split yet
export const PORTAL_ARMED_PROGRESS = 0.65;
export const PORTAL_ARM_DURATION_MS = 650;
export const PORTAL_ARMED_COOLDOWN_MS = 450;
export const PORTAL_WHEEL_IDLE_GAP_MS = 180;
export const PORTAL_LAUNCH_DURATION_MS = 2100;

export const CORE_ALIGN_LON_DEG = 300;
export const CORE_ALIGN_LAT_DEG = 0;
export const CORE_ALIGN_FOV_DEG = 44;

export type HandoffPhase =
  | 'idle'
  | 'aligning'
  | 'dwelling'
  | 'paused'
  | 'arming'
  | 'armed'
  | 'launching'
  | 'unlocked';

export interface HandoffGuardState {
  phase: HandoffPhase;
  dwellMs: number;
  portalUnlocked: boolean;
  armedAtMs: number;
  sawInputGapSinceArmed: boolean;
  lastDownwardEventMs: number;
}

export interface HandoffGuardInput {
  globalProgress: number;
  coreAligned: boolean;
  nowMs: number;
  dtMs: number;
  lastDownwardInputAtMs: number;
  isTouchDraggingDown?: boolean;
  upwardScroll: boolean;
  bypassRequested?: boolean;
}

export interface HandoffGuardResult extends HandoffGuardState {
  stage3DriftLocked: boolean;
  shouldClampExitScroll: boolean;
  shouldClampArmedScroll: boolean;
  dwellFraction: number;
}

export type ArmedPortalAction = 'none' | 'launch-portal' | 'cancel-to-stage3';

export interface ArmedPortalGestureInput {
  direction: 'down' | 'up';
  source: 'wheel' | 'touch' | 'key';
  nowMs: number;
}

export function createInitialHandoffState(): HandoffGuardState {
  return {
    phase: 'idle',
    dwellMs: 0,
    portalUnlocked: false,
    armedAtMs: 0,
    sawInputGapSinceArmed: false,
    lastDownwardEventMs: 0,
  };
}

export function onPortalArmedArrived(
  _state: HandoffGuardState,
  nowMs: number
): HandoffGuardState {
  return {
    phase: 'armed',
    dwellMs: HANDOFF_DWELL_MS,
    portalUnlocked: false,
    armedAtMs: nowMs,
    sawInputGapSinceArmed: false,
    lastDownwardEventMs: nowMs,
  };
}

export function onPortalLaunchComplete(): HandoffGuardState {
  return {
    phase: 'unlocked',
    dwellMs: HANDOFF_DWELL_MS,
    portalUnlocked: true,
    armedAtMs: 0,
    sawInputGapSinceArmed: false,
    lastDownwardEventMs: 0,
  };
}

export function isCoreAligned(
  lonDeg: number,
  latDeg: number,
  fovDeg = CORE_ALIGN_FOV_DEG,
  tolLon = 1.5,
  tolLat = 1.5,
  tolFov = 2.0
): boolean {
  const lonMod = ((lonDeg % 360) + 360) % 360;
  let lonDiff = CORE_ALIGN_LON_DEG - lonMod;
  if (lonDiff > 180) lonDiff -= 360;
  if (lonDiff < -180) lonDiff += 360;
  return (
    Math.abs(lonDiff) <= tolLon &&
    Math.abs(latDeg - CORE_ALIGN_LAT_DEG) <= tolLat &&
    Math.abs(fovDeg - CORE_ALIGN_FOV_DEG) <= tolFov
  );
}

/**
 * Pure two-step Stage 4 trigger after the 2-second safety lock completes.
 * - While arming/armed, holds on the B.A.T.S.H.I.E.L.D. Core without auto-splitting.
 * - On the next deliberate downward gesture (with inertia cooldown + gap guard),
 *   launches the entire Stage 4 sequence uninterrupted into Stage 5.
 * - On upward scroll/swipe, cancels cleanly back to Stage 3.
 */
export function evaluateArmedPortalGesture(
  state: HandoffGuardState,
  input: ArmedPortalGestureInput
): { nextState: HandoffGuardState; action: ArmedPortalAction } {
  if (state.phase === 'arming') {
    if (input.direction === 'up') {
      return {
        nextState: createInitialHandoffState(),
        action: 'cancel-to-stage3',
      };
    }
    return {
      nextState: { ...state, lastDownwardEventMs: input.nowMs },
      action: 'none',
    };
  }

  if (state.phase !== 'armed') {
    return { nextState: state, action: 'none' };
  }

  if (input.direction === 'up') {
    return {
      nextState: createInitialHandoffState(),
      action: 'cancel-to-stage3',
    };
  }

  const msSinceArmed = input.nowMs - state.armedAtMs;
  const msSincePrevDown = input.nowMs - state.lastDownwardEventMs;
  const hadGap =
    state.sawInputGapSinceArmed ||
    input.source === 'touch' ||
    input.source === 'key' ||
    msSincePrevDown >= PORTAL_WHEEL_IDLE_GAP_MS;

  if (msSinceArmed >= PORTAL_ARMED_COOLDOWN_MS && hadGap) {
    return {
      nextState: {
        ...state,
        phase: 'launching',
        sawInputGapSinceArmed: false,
        lastDownwardEventMs: input.nowMs,
      },
      action: 'launch-portal',
    };
  }

  return {
    nextState: {
      ...state,
      sawInputGapSinceArmed: hadGap,
      lastDownwardEventMs: input.nowMs,
    },
    action: 'none',
  };
}

export function stepHandoffGuard(
  prev: HandoffGuardState,
  input: HandoffGuardInput
): HandoffGuardResult {
  if (input.bypassRequested) {
    return {
      ...onPortalLaunchComplete(),
      stage3DriftLocked: true,
      shouldClampExitScroll: false,
      shouldClampArmedScroll: false,
      dwellFraction: 1,
    };
  }

  if (prev.phase === 'launching') {
    return {
      ...prev,
      stage3DriftLocked: true,
      shouldClampExitScroll: false,
      shouldClampArmedScroll: false,
      dwellFraction: 1,
    };
  }

  if (prev.phase === 'arming' || prev.phase === 'armed') {
    if (input.globalProgress < HANDOFF_EXIT_PROGRESS - 0.015) {
      return {
        ...createInitialHandoffState(),
        stage3DriftLocked: false,
        shouldClampExitScroll: false,
        shouldClampArmedScroll: false,
        dwellFraction: 0,
      };
    }

    return {
      ...prev,
      stage3DriftLocked: true,
      shouldClampExitScroll: false,
      shouldClampArmedScroll: prev.phase === 'armed',
      dwellFraction: 1,
    };
  }

  const exitThreshold = prev.portalUnlocked
    ? HANDOFF_EXIT_PROGRESS - 0.015
    : HANDOFF_EXIT_PROGRESS;

  if (input.globalProgress < exitThreshold) {
    return {
      ...createInitialHandoffState(),
      stage3DriftLocked: false,
      shouldClampExitScroll: false,
      shouldClampArmedScroll: false,
      dwellFraction: 0,
    };
  }

  if (prev.portalUnlocked) {
    return {
      ...onPortalLaunchComplete(),
      stage3DriftLocked: true,
      shouldClampExitScroll: false,
      shouldClampArmedScroll: false,
      dwellFraction: 1,
    };
  }

  // Upward scroll/swipe immediately resets dwell timer to 0
  if (input.upwardScroll) {
    return {
      phase: input.coreAligned ? 'paused' : 'aligning',
      dwellMs: 0,
      portalUnlocked: false,
      armedAtMs: 0,
      sawInputGapSinceArmed: false,
      lastDownwardEventMs: 0,
      stage3DriftLocked: true,
      shouldClampExitScroll: true,
      shouldClampArmedScroll: false,
      dwellFraction: 0,
    };
  }

  // Wait until Stage 3 camera is locked/aligned on the Core logo spot
  if (!input.coreAligned) {
    return {
      phase: 'aligning',
      dwellMs: 0,
      portalUnlocked: false,
      armedAtMs: 0,
      sawInputGapSinceArmed: false,
      lastDownwardEventMs: 0,
      stage3DriftLocked: true,
      shouldClampExitScroll: true,
      shouldClampArmedScroll: false,
      dwellFraction: 0,
    };
  }

  const hasRecentDownwardActivity =
    input.lastDownwardInputAtMs > 0 &&
    input.nowMs - input.lastDownwardInputAtMs <= DOWNWARD_INPUT_WINDOW_MS;
  const isActivelyEngaged = hasRecentDownwardActivity || Boolean(input.isTouchDraggingDown);

  // Immediately pause as soon as active scrolling, wheeling, or touch-dragging stops
  if (!isActivelyEngaged) {
    return {
      phase: 'paused',
      dwellMs: prev.dwellMs,
      portalUnlocked: false,
      armedAtMs: 0,
      sawInputGapSinceArmed: false,
      lastDownwardEventMs: prev.lastDownwardEventMs,
      stage3DriftLocked: true,
      shouldClampExitScroll: true,
      shouldClampArmedScroll: false,
      dwellFraction: clamp01(prev.dwellMs / HANDOFF_DWELL_MS),
    };
  }

  const clampedDt = Math.max(0, Math.min(input.dtMs, 100));
  const nextDwellMs = Math.min(HANDOFF_DWELL_MS, prev.dwellMs + clampedDt);

  // Step 1 complete: transition to Armed Core stage (holds without auto-splitting)
  if (nextDwellMs >= HANDOFF_DWELL_MS) {
    return {
      phase: 'arming',
      dwellMs: HANDOFF_DWELL_MS,
      portalUnlocked: false,
      armedAtMs: 0,
      sawInputGapSinceArmed: false,
      lastDownwardEventMs: input.lastDownwardInputAtMs || input.nowMs,
      stage3DriftLocked: true,
      shouldClampExitScroll: false,
      shouldClampArmedScroll: false,
      dwellFraction: 1,
    };
  }

  return {
    phase: 'dwelling',
    dwellMs: nextDwellMs,
    portalUnlocked: false,
    armedAtMs: 0,
    sawInputGapSinceArmed: false,
    lastDownwardEventMs: input.lastDownwardInputAtMs || input.nowMs,
    stage3DriftLocked: true,
    shouldClampExitScroll: true,
    shouldClampArmedScroll: false,
    dwellFraction: clamp01(nextDwellMs / HANDOFF_DWELL_MS),
  };
}
