import { clamp01, easeInCubic, easeInOutCubic, easeOutCubic, remap } from './portalMath';

export const STAGE3_REST_PROGRESS = 0.48;

export interface BridgeState {
  globalProgress: number;
  // Stage 1: Hero 360° Pull-In (zoom & peripheral vignette toward center)
  stage1Opacity: number;
  stage1Scale: number;
  stage1BlurPx: number;
  stage1VignetteOpacity: number;
  stage1Interactive: boolean;
  stage1RenderActive: boolean;
  // Stage 2: Hyperspace Lens-Pull + Question Lock + Dome Unfold Horizon Ring
  stage2Opacity: number;
  stage2MistOpacity: number;
  stage2HorizonRingOpacity: number;
  stage2HorizonRingScale: number;
  stage2WarpSpeed: number;
  stage2WarpProgress: number;
  stage2QuestionOpacity: number;
  stage2QuestionScale: number;
  stage2QuestionVisible: boolean;
  stage2ScrollCueVisible: boolean;
  stage2ShouldStartTyping: boolean;
  stage2RenderActive: boolean;
  // Stage 3: Interactive 3D Dome Exhibition (Centered on B.A.T.S.H.I.E.L.D. Core)
  stage3Opacity: number;
  stage3Scale: number;
  stage3BlurPx: number;
  stage3Interactive: boolean;
  stage3RenderActive: boolean;
  // Stage 4 -> 5 normalized progress (0..1)
  portalProgress: number;
}

export function computeBridgeState(
  rawProgress: number,
  prefersReducedMotion = false,
  disableBlur = false
): BridgeState {
  const p = clamp01(rawProgress);
  const skipBlur = prefersReducedMotion || disableBlur;

  // 1. Hero Pull-In (Stage 1 -> Stage 2): zoom & iris vignette toward center while streaks ignite (0.04 -> 0.19)
  const t12 = remap(p, 0.04, 0.19);
  const stage1Opacity = 1 - easeInOutCubic(remap(p, 0.07, 0.19));
  const stage1Scale = prefersReducedMotion ? 1 : 1 + 0.42 * easeInCubic(t12);
  const stage1BlurPx = skipBlur ? 0 : 9 * easeInCubic(remap(p, 0.07, 0.19));
  const stage1VignetteOpacity =
    easeOutCubic(remap(p, 0.03, 0.13)) * (1 - easeInOutCubic(remap(p, 0.17, 0.24)));
  const stage1Interactive = p < 0.08;
  const stage1RenderActive = p < 0.21;

  // 2. Hyperspace Peripheral Streaks bridging Hero Pull-In -> Question Lock -> Dome Unfold (0.03 -> 0.44)
  const warpIn = easeOutCubic(remap(p, 0.03, 0.14));
  const warpOut = 1 - easeInOutCubic(remap(p, 0.34, 0.44));
  const stage2Opacity = warpIn * warpOut;

  // Deep radial-void center builds as Hero pulls in, holds crisp contrast for Question Lock, then yields to Stage 3
  const mistIn = easeInOutCubic(remap(p, 0.06, 0.18));
  const mistOut = 1 - easeInOutCubic(remap(p, 0.31, 0.43));
  const stage2MistOpacity = mistIn * mistOut * 0.94;

  // Dome Unfold Dark Horizon Ring: streaks decelerate into an unfolding horizon ring as storm sky & ground grid appear
  const ringT = remap(p, 0.31, 0.44);
  const ringIn = easeOutCubic(remap(p, 0.31, 0.365));
  const ringOut = 1 - easeInOutCubic(remap(p, 0.38, 0.44));
  const stage2HorizonRingOpacity = ringIn * ringOut;
  const stage2HorizonRingScale = prefersReducedMotion ? 1 : 0.68 + 0.56 * easeOutCubic(ringT);

  // Streak speed: accelerates 0.85 -> 2.25 through Hero Pull-In & Question Lock, then decelerates -> 0.16 into Dome Unfold
  const warpAccel = easeOutCubic(remap(p, 0.04, 0.22));
  const warpDecel = easeInOutCubic(remap(p, 0.29, 0.44));
  const stage2WarpSpeed = 0.85 + warpAccel * 1.4 - warpDecel * 2.09;
  const stage2WarpProgress = remap(p, 0.03, 0.44);

  // Question Lock: types cleanly over radial void and clears before Stage 3 Core emerges
  const qIn = easeOutCubic(remap(p, 0.13, 0.2));
  const qOut = 1 - easeInOutCubic(remap(p, 0.28, 0.345));
  const stage2QuestionOpacity = qIn * qOut;
  const stage2QuestionScale = prefersReducedMotion
    ? 1
    : 0.92 + 0.08 * qIn + 0.1 * easeInCubic(remap(p, 0.28, 0.35));
  const stage2QuestionVisible = stage2QuestionOpacity > 0.03;
  const stage2ScrollCueVisible = p >= 0.17 && p <= 0.335;
  const stage2ShouldStartTyping = p >= 0.12;
  const stage2RenderActive = p >= 0.02 && p <= 0.46;

  // 3. Dome Unfold (Stage 2 -> Stage 3): storm sky & ground grid emerge onto B.A.T.S.H.I.E.L.D. Core plateau (0.32 -> 0.44)
  const t23 = remap(p, 0.32, 0.44);
  const stage3Opacity = easeInOutCubic(t23);
  const stage3Scale = prefersReducedMotion ? 1 : 1.12 - 0.12 * easeOutCubic(t23);
  const stage3BlurPx = skipBlur ? 0 : 7 * (1 - easeOutCubic(t23));

  // Stage 4 -> 5 Portal scrub starts after Stage 3 interactive plateau (0.54 -> 1.00)
  const portalProgress = remap(p, 0.54, 1.0);
  const stage3Interactive = p >= 0.4 && portalProgress < 0.04;
  const stage3RenderActive = p >= 0.27 && portalProgress < 0.22;

  return {
    globalProgress: p,
    stage1Opacity,
    stage1Scale,
    stage1BlurPx,
    stage1VignetteOpacity,
    stage1Interactive,
    stage1RenderActive,
    stage2Opacity,
    stage2MistOpacity,
    stage2HorizonRingOpacity,
    stage2HorizonRingScale,
    stage2WarpSpeed,
    stage2WarpProgress,
    stage2QuestionOpacity,
    stage2QuestionScale,
    stage2QuestionVisible,
    stage2ScrollCueVisible,
    stage2ShouldStartTyping,
    stage2RenderActive,
    stage3Opacity,
    stage3Scale,
    stage3BlurPx,
    stage3Interactive,
    stage3RenderActive,
    portalProgress,
  };
}
