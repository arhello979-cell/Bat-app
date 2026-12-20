export const STAGE1_WHEEL_DEADZONE_PX = 24;
export const STAGE1_TOUCH_SWIPE_MIN_DY_PX = 44;
export const STAGE1_TOUCH_ORBIT_LOCK_DX_PX = 10;
export const STAGE1_VERTICAL_DOMINANCE_RATIO = 1.4;
export const STAGE1_ORBIT_COOLDOWN_MS = 220;
export const STAGE1_SCROLL_EXIT_MIN_PROGRESS = 0.06;

export interface Stage1WheelIntentInput {
  deltaX: number;
  deltaY: number;
  ctrlKey?: boolean;
  metaKey?: boolean;
  isMouseOrbiting: boolean;
  lastOrbitEndMs: number;
  nowMs: number;
}

/**
 * Confirms deliberate downward wheel/trackpad intent inside Stage 1.
 * Rejects zoom gestures (ctrl/meta + wheel), active mouse OrbitControls drags,
 * post-orbit camera inertia cooldown, horizontal trackpad pans, and micro-deltas.
 */
export function isDeliberateStage1WheelDown(input: Stage1WheelIntentInput): boolean {
  if (input.ctrlKey || input.metaKey) return false;
  if (input.isMouseOrbiting) return false;
  if (input.lastOrbitEndMs > 0 && input.nowMs - input.lastOrbitEndMs < STAGE1_ORBIT_COOLDOWN_MS) {
    return false;
  }
  if (input.deltaY <= STAGE1_WHEEL_DEADZONE_PX) return false;
  const absX = Math.abs(input.deltaX);
  const absY = Math.abs(input.deltaY);
  return absY > absX * STAGE1_VERTICAL_DOMINANCE_RATIO;
}

export interface Stage1TouchIntentState {
  startX: number;
  startY: number;
  lockedToOrbit: boolean;
}

export interface Stage1TouchIntentResult {
  nextState: Stage1TouchIntentState;
  triggerStage2: boolean;
}

export function createStage1TouchIntentState(
  startX: number,
  startY: number
): Stage1TouchIntentState {
  return {
    startX,
    startY,
    lockedToOrbit: false,
  };
}

/**
 * Evaluates whether a touch move inside Stage 1 represents a deliberate
 * downward page swipe (finger moving up) or a 3D look/orbit drag.
 * Once a touch gesture shows horizontal/diagonal orbit movement, it locks to
 * orbit for the rest of the gesture so curving upward never falsely opens Stage 2.
 */
export function evaluateStage1TouchIntent(
  state: Stage1TouchIntentState,
  curX: number,
  curY: number
): Stage1TouchIntentResult {
  if (state.lockedToOrbit) {
    return { nextState: state, triggerStage2: false };
  }

  const totalDx = curX - state.startX;
  const totalDy = curY - state.startY;
  const absX = Math.abs(totalDx);
  const absY = Math.abs(totalDy);

  // Horizontal or diagonal drag locks this entire touch gesture to Stage 1 3D orbiting
  if (absX >= STAGE1_TOUCH_ORBIT_LOCK_DX_PX && absY <= absX * STAGE1_VERTICAL_DOMINANCE_RATIO) {
    return {
      nextState: { ...state, lockedToOrbit: true },
      triggerStage2: false,
    };
  }

  // Confirmed downward scroll intent: finger swiped up past threshold with strong vertical dominance
  if (
    totalDy <= -STAGE1_TOUCH_SWIPE_MIN_DY_PX &&
    absY > absX * STAGE1_VERTICAL_DOMINANCE_RATIO
  ) {
    return {
      nextState: state,
      triggerStage2: true,
    };
  }

  return { nextState: state, triggerStage2: false };
}

export interface Stage1ScrollBoundaryInput {
  movedDown: boolean;
  rawProgress: number;
  isMouseOrbiting: boolean;
  isTouchLockedToOrbit: boolean;
  lastOrbitEndMs: number;
  nowMs: number;
}

/**
 * Allows explicit scroll-boundary exit past Stage 1 (e.g. scrollbar drag)
 * while ignoring small bounce offsets or inertia during/after 3D orbiting.
 */
export function isExplicitStage1ScrollExit(input: Stage1ScrollBoundaryInput): boolean {
  if (!input.movedDown) return false;
  if (input.isMouseOrbiting || input.isTouchLockedToOrbit) return false;
  if (input.lastOrbitEndMs > 0 && input.nowMs - input.lastOrbitEndMs < STAGE1_ORBIT_COOLDOWN_MS) {
    return false;
  }
  return input.rawProgress >= STAGE1_SCROLL_EXIT_MIN_PROGRESS && input.rawProgress < 0.2;
}
