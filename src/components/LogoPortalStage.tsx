import { useEffect, useRef, useState } from 'react';
import { computeBridgeState, STAGE3_REST_PROGRESS } from '../utils/bridgeMath';
import {
  createInitialHandoffState,
  evaluateArmedPortalGesture,
  HANDOFF_CLAMP_PROGRESS,
  HANDOFF_DWELL_MS,
  HANDOFF_EXIT_PROGRESS,
  onPortalArmedArrived,
  onPortalLaunchComplete,
  PORTAL_ARM_DURATION_MS,
  PORTAL_ARMED_PROGRESS,
  PORTAL_LAUNCH_DURATION_MS,
  SCROLL_DOWN_DEADZONE_PX,
  SCROLL_UP_DEADZONE_PX,
  stepHandoffGuard,
  TOUCH_DOWN_DEADZONE_PX,
  TOUCH_UP_DEADZONE_PX,
  WHEEL_DOWN_DEADZONE_PX,
  WHEEL_UP_DEADZONE_PX,
  type HandoffGuardState,
  type HandoffPhase,
} from '../utils/handoffGuard';
import {
  createInitialStage2GateState,
  decayStage3BackDelta,
  evaluateStage2Gesture,
  onDirectStage1Reset,
  onStage2LockArrived,
  onStage3Arrived,
  STAGE1_REST_PROGRESS,
  STAGE2_LOCK_PROGRESS,
  STAGE3_BACK_SETTLE_PROGRESS,
  type Stage2GateState,
} from '../utils/stage2Gate';
import {
  createStage1TouchIntentState,
  evaluateStage1TouchIntent,
  isDeliberateStage1WheelDown,
  isExplicitStage1ScrollExit,
  type Stage1TouchIntentState,
} from '../utils/stage1IntentGuard';
import {
  clamp01,
  computePortalState,
  easeInOutCubic,
  type PortalPhase,
} from '../utils/portalMath';
import { HeroSection } from './HeroSection';
import { PanoramaStage } from './PanoramaStage';
import { SolutionPillarsCarousel } from './SolutionPillarsCarousel';
import { Stage2WarpTransition } from './Stage2WarpTransition';
import { useLanguage } from '../context/LanguageContext';
import { formatTemplate } from '../i18n/translations';

interface EmberParticle {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  alpha: number;
  phase: number;
}

const PARTICLE_COUNT = 28;

export interface LogoPortalStageProps {
  onHeroLoadProgress?: (fraction: number) => void;
  onHeroReady?: () => void;
}

export function LogoPortalStage({
  onHeroLoadProgress,
  onHeroReady,
}: LogoPortalStageProps = {}) {
  const { copy } = useLanguage();
  const copyRef = useRef(copy);
  copyRef.current = copy;

  const trackRef = useRef<HTMLElement | null>(null);
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const solutionStageRef = useRef<HTMLElement | null>(null);
  const dwellBarRef = useRef<HTMLDivElement | null>(null);
  const dwellTextRef = useRef<HTMLSpanElement | null>(null);
  const scrollToProgressRef = useRef<
    ((progress: number, durationMs?: number, unlockPortal?: boolean) => void) | null
  >(null);

  const stage2SpeedRef = useRef<number>(0.85);
  const stage2ProgressRef = useRef<number>(0);
  const stage3BlendRef = useRef<number>(0);
  const stage3PausedRef = useRef<boolean>(true);
  const stage3HandoffAlignRef = useRef<boolean>(false);
  const stage3CoreAlignedRef = useRef<boolean>(true);
  const stage1LayerRef = useRef<HTMLDivElement | null>(null);
  const stage1OrbitActiveRef = useRef<boolean>(false);
  const stage1LastOrbitEndMsRef = useRef<number>(0);

  const [stage1Visible, setStage1Visible] = useState(true);
  const [stage1Interactive, setStage1Interactive] = useState(true);
  const [stage1RenderActive, setStage1RenderActive] = useState(true);

  const [stage2RenderActive, setStage2RenderActive] = useState(false);
  const [stage2TypingStarted, setStage2TypingStarted] = useState(false);
  const [stage2QuestionVisible, setStage2QuestionVisible] = useState(false);
  const [stage2ScrollCueVisible, setStage2ScrollCueVisible] = useState(false);

  const [stage3Visible, setStage3Visible] = useState(false);
  const [stage3Interactive, setStage3Interactive] = useState(false);
  const [stage3RenderActive, setStage3RenderActive] = useState(false);

  const [handoffPhase, setHandoffPhase] = useState<HandoffPhase>('idle');
  const [isStageComplete, setIsStageComplete] = useState(false);
  const [portalEngaged, setPortalEngaged] = useState(false);
  const [phase, setPhase] = useState<PortalPhase>('stage3');

  useEffect(() => {
    if (!dwellTextRef.current) return;
    if (handoffPhase === 'aligning') {
      dwellTextRef.current.textContent = copy.stage4.aligning;
    } else if (handoffPhase === 'paused') {
      dwellTextRef.current.textContent = copy.stage4.paused;
    }
  }, [copy.stage4.aligning, copy.stage4.paused, handoffPhase]);

  useEffect(() => {
    const trackEl = trackRef.current;
    const viewportEl = viewportRef.current;
    const canvasEl = canvasRef.current;
    const stageEl = solutionStageRef.current;
    if (!trackEl || !viewportEl || !canvasEl || !stageEl) return;

    const ctx = canvasEl.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas');
        const gl = probe.getContext('webgl2') || probe.getContext('webgl');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    let disposed = false;
    let isInViewport = true;
    let rafId: number | null = null;
    let armingRafId: number | null = null;
    let programmaticRafId: number | null = null;
    let animScrollActive = false;

    let targetProgress = 0;
    let currentProgress = 0;
    let lastAppliedKey = '';
    let lastPhase: PortalPhase | '' = '';
    let lastStageComplete = false;
    let lastHandoffPhase: HandoffPhase = 'idle';

    let handoffState: HandoffGuardState = createInitialHandoffState();
    let stage2GateState: Stage2GateState = createInitialStage2GateState();
    let bypassRequested = false;
    let armingTransitionStarted = false;
    let lastDownwardInputAtMs = 0;
    let isTouchDraggingDown = false;
    let upwardScrollFlag = false;
    let lastTickMs = performance.now();
    let prevScrollY = window.scrollY;
    let isClampingScroll = false;
    let activeTouchY: number | null = null;
    let touchDragAnchorY: number | null = null;
    let touchTriggeredForGesture = false;
    let stage1TouchIntent: Stage1TouchIntentState | null = null;
    let stage1MouseOrbiting = false;
    let lastStage3BackDirectInputMs = 0;

    let lastStage1Visible = true;
    let lastStage1Interactive = true;
    let lastStage1RenderActive = true;

    let lastStage2RenderActive = false;
    let lastStage2TypingStarted = false;
    let lastStage2QuestionVisible = false;
    let lastStage2ScrollCueVisible = false;

    let lastStage3Visible = false;
    let lastStage3Interactive = false;
    let lastStage3RenderActive = false;
    let lastPortalEngaged = false;
    let lastEmberDraw = 0;

    let cw = 0;
    let ch = 0;
    const particles: EmberParticle[] = [];

    const getScrollProgress = () => {
      const rect = trackEl.getBoundingClientRect();
      const maxScroll = Math.max(1, trackEl.offsetHeight - window.innerHeight);
      return clamp01(-rect.top / maxScroll);
    };

    const syncStage2GateDataset = () => {
      viewportEl.dataset.stage2Gate = stage2GateState.phase;
    };

    const applyBridgeVars = (rawGlobalProgress: number, nowMs: number, dtMs: number) => {
      const guardResult = stepHandoffGuard(handoffState, {
        globalProgress: Math.max(targetProgress, rawGlobalProgress),
        coreAligned: stage3CoreAlignedRef.current,
        nowMs,
        dtMs,
        lastDownwardInputAtMs,
        isTouchDraggingDown,
        upwardScroll: upwardScrollFlag,
        bypassRequested,
      });
      handoffState = {
        phase: guardResult.phase,
        dwellMs: guardResult.dwellMs,
        portalUnlocked: guardResult.portalUnlocked,
        armedAtMs: guardResult.armedAtMs,
        sawInputGapSinceArmed: guardResult.sawInputGapSinceArmed,
        lastDownwardEventMs: guardResult.lastDownwardEventMs,
      };
      upwardScrollFlag = false;
      if (guardResult.portalUnlocked) {
        bypassRequested = false;
      }
      if (guardResult.phase === 'idle') {
        armingTransitionStarted = false;
      }

      const isAlignOrDwell =
        guardResult.phase === 'aligning' ||
        guardResult.phase === 'dwelling' ||
        guardResult.phase === 'paused';
      stage3HandoffAlignRef.current = isAlignOrDwell;

      // Once 2s safety lock finishes, smoothly glide into Armed Core screen and hold without auto-splitting
      if (guardResult.phase === 'arming' && !armingTransitionStarted) {
        armingTransitionStarted = true;
        lastDownwardInputAtMs = 0;
        isTouchDraggingDown = false;
        armingRafId = window.requestAnimationFrame(() => {
          armingRafId = null;
          if (!disposed && handoffState.phase === 'arming') {
            armPortalSequence();
          }
        });
      }

      const effectiveGlobalProgress =
        guardResult.phase === 'launching' || guardResult.portalUnlocked
          ? rawGlobalProgress
          : guardResult.phase === 'arming' || guardResult.phase === 'armed'
            ? Math.min(rawGlobalProgress, PORTAL_ARMED_PROGRESS)
            : Math.min(rawGlobalProgress, HANDOFF_EXIT_PROGRESS);

      const bridge = computeBridgeState(effectiveGlobalProgress, prefersReducedMotion, isSoftwareGl);
      const gatedPortalProgress =
        guardResult.phase === 'arming' ||
        guardResult.phase === 'armed' ||
        guardResult.phase === 'launching' ||
        guardResult.portalUnlocked
          ? bridge.portalProgress
          : 0;
      const state = computePortalState(gatedPortalProgress);
      const trackStyle = trackEl.style;

      stage2SpeedRef.current = bridge.stage2WarpSpeed;
      stage2ProgressRef.current = bridge.stage2WarpProgress;
      stage3BlendRef.current = state.stage3CameraBlend;
      stage3PausedRef.current = !bridge.stage3RenderActive;

      viewportEl.dataset.handoffState = guardResult.phase;
      viewportEl.dataset.handoffDwellMs = String(Math.round(guardResult.dwellMs));

      if (dwellBarRef.current) {
        const barRatio = guardResult.phase === 'aligning' ? 0 : guardResult.dwellFraction;
        dwellBarRef.current.style.transform = `scaleX(${barRatio.toFixed(4)})`;
      }
      if (dwellTextRef.current) {
        const s4 = copyRef.current.stage4;
        if (guardResult.phase === 'aligning') {
          dwellTextRef.current.textContent = s4.aligning;
        } else if (guardResult.phase === 'dwelling') {
          const remainingSec = Math.max(
            0.1,
            (HANDOFF_DWELL_MS - guardResult.dwellMs) / 1000
          ).toFixed(1);
          dwellTextRef.current.textContent = formatTemplate(s4.dwellingTemplate, {
            seconds: remainingSec,
          });
        } else if (guardResult.phase === 'paused') {
          dwellTextRef.current.textContent = s4.paused;
        }
      }

      if (lastHandoffPhase !== guardResult.phase) {
        lastHandoffPhase = guardResult.phase;
        setHandoffPhase(guardResult.phase);
      }

      const appliedKey = `${bridge.globalProgress.toFixed(4)}|${guardResult.phase}|${gatedPortalProgress.toFixed(4)}`;
      if (appliedKey !== lastAppliedKey) {
        lastAppliedKey = appliedKey;

        // Continuous Stage 1 -> Stage 2 -> Stage 3 Hyperspace Lens-Pull CSS custom properties
        trackStyle.setProperty('--s1-opacity', bridge.stage1Opacity.toFixed(4));
        trackStyle.setProperty('--s1-scale', bridge.stage1Scale.toFixed(4));
        trackStyle.setProperty(
          '--s1-blur',
          bridge.stage1BlurPx > 0.05 ? `blur(${bridge.stage1BlurPx.toFixed(2)}px)` : 'none'
        );
        trackStyle.setProperty('--s1-vignette-opacity', bridge.stage1VignetteOpacity.toFixed(4));

        trackStyle.setProperty('--s2-opacity', bridge.stage2Opacity.toFixed(4));
        trackStyle.setProperty('--s2-mist-opacity', bridge.stage2MistOpacity.toFixed(4));
        trackStyle.setProperty('--s2-ring-opacity', bridge.stage2HorizonRingOpacity.toFixed(4));
        trackStyle.setProperty('--s2-ring-scale', bridge.stage2HorizonRingScale.toFixed(4));
        trackStyle.setProperty('--s2-q-opacity', bridge.stage2QuestionOpacity.toFixed(4));
        trackStyle.setProperty('--s2-q-scale', bridge.stage2QuestionScale.toFixed(4));

        trackStyle.setProperty('--s3-opacity', bridge.stage3Opacity.toFixed(4));
        trackStyle.setProperty('--s3-scale', bridge.stage3Scale.toFixed(4));
        trackStyle.setProperty(
          '--s3-blur',
          bridge.stage3BlurPx > 0.05 ? `blur(${bridge.stage3BlurPx.toFixed(2)}px)` : 'none'
        );

        // Stage 4 & Stage 5 Portal CSS custom properties
        const hudOpacity = isAlignOrDwell ? 0 : state.stage3HudOpacity;
        trackStyle.setProperty('--progress', state.progress.toFixed(4));
        trackStyle.setProperty('--stage3-hud-opacity', hudOpacity.toFixed(4));
        trackStyle.setProperty('--portal-layer-opacity', state.portalLayerOpacity.toFixed(4));
        trackStyle.setProperty('--power', state.powerLevel.toFixed(4));
        trackStyle.setProperty('--laser-opacity', state.laserIntensity.toFixed(4));
        trackStyle.setProperty('--laser-sweep', state.laserSweep.toFixed(4));
        trackStyle.setProperty('--split-x', `${state.splitOffsetX.toFixed(3)}%`);
        trackStyle.setProperty('--split-rot', `${state.splitRotateY.toFixed(3)}deg`);
        trackStyle.setProperty('--portal-opacity', state.portalRingOpacity.toFixed(4));
        trackStyle.setProperty('--portal-scale', state.portalRingScale.toFixed(4));
        trackStyle.setProperty('--tunnel-opacity', state.tunnelOpacity.toFixed(4));
        trackStyle.setProperty('--camera-zoom', state.cameraZoom.toFixed(4));
        trackStyle.setProperty('--shield-opacity', state.shieldOpacity.toFixed(4));
        trackStyle.setProperty('--intro-opacity', state.introUiOpacity.toFixed(4));
        trackStyle.setProperty('--stage-opacity', state.stageOpacity.toFixed(4));
        trackStyle.setProperty('--stage-scale', state.stageScale.toFixed(4));

        viewportEl.dataset.globalProgress = rawGlobalProgress.toFixed(2);
        viewportEl.dataset.progress = state.progress.toFixed(2);

        const nextPhase = state.phase;
        if (lastPhase !== nextPhase) {
          lastPhase = nextPhase;
          viewportEl.dataset.phase = nextPhase;
          setPhase(nextPhase);
        }

        const nextStage = state.isStageComplete
          ? 'stage5'
          : state.portalEngaged
            ? 'portal'
            : bridge.stage3Opacity > 0.5
              ? 'stage3'
              : bridge.stage2Opacity > 0.35
                ? 'stage2'
                : 'stage1';
        viewportEl.dataset.stage = nextStage;

        const nextS1Vis = bridge.stage1Opacity > 0.002;
        if (lastStage1Visible !== nextS1Vis) {
          lastStage1Visible = nextS1Vis;
          setStage1Visible(nextS1Vis);
        }
        if (lastStage1Interactive !== bridge.stage1Interactive) {
          lastStage1Interactive = bridge.stage1Interactive;
          setStage1Interactive(bridge.stage1Interactive);
        }
        if (lastStage1RenderActive !== bridge.stage1RenderActive) {
          lastStage1RenderActive = bridge.stage1RenderActive;
          setStage1RenderActive(bridge.stage1RenderActive);
        }

        if (lastStage2RenderActive !== bridge.stage2RenderActive) {
          lastStage2RenderActive = bridge.stage2RenderActive;
          setStage2RenderActive(bridge.stage2RenderActive);
        }
        if (!lastStage2TypingStarted && bridge.stage2ShouldStartTyping) {
          lastStage2TypingStarted = true;
          setStage2TypingStarted(true);
        }
        if (lastStage2QuestionVisible !== bridge.stage2QuestionVisible) {
          lastStage2QuestionVisible = bridge.stage2QuestionVisible;
          setStage2QuestionVisible(bridge.stage2QuestionVisible);
        }
        if (lastStage2ScrollCueVisible !== bridge.stage2ScrollCueVisible) {
          lastStage2ScrollCueVisible = bridge.stage2ScrollCueVisible;
          setStage2ScrollCueVisible(bridge.stage2ScrollCueVisible);
        }

        const nextS3Vis = bridge.stage3Opacity > 0.002;
        if (lastStage3Visible !== nextS3Vis) {
          lastStage3Visible = nextS3Vis;
          setStage3Visible(nextS3Vis);
        }
        const nextS3Interactive = bridge.stage3Interactive && !isAlignOrDwell;
        if (lastStage3Interactive !== nextS3Interactive) {
          lastStage3Interactive = nextS3Interactive;
          setStage3Interactive(nextS3Interactive);
        }
        if (lastStage3RenderActive !== bridge.stage3RenderActive) {
          lastStage3RenderActive = bridge.stage3RenderActive;
          setStage3RenderActive(bridge.stage3RenderActive);
        }

        if (lastPortalEngaged !== state.portalEngaged) {
          lastPortalEngaged = state.portalEngaged;
          setPortalEngaged(state.portalEngaged);
        }

        if (lastStageComplete !== state.isStageComplete) {
          lastStageComplete = state.isStageComplete;
          stageEl.classList.toggle('is-active', state.isStageComplete);
          stageEl.setAttribute('aria-hidden', state.isStageComplete ? 'false' : 'true');
          setIsStageComplete(state.isStageComplete);
        }
      }

      return { state, guardResult };
    };

    const resizeCanvas = () => {
      if (disposed) return;
      const rect = viewportEl.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      cw = Math.max(1, Math.round(rect.width || window.innerWidth));
      ch = Math.max(1, Math.round(rect.height || window.innerHeight));
      canvasEl.width = Math.floor(cw * dpr);
      canvasEl.height = Math.floor(ch * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const initParticles = () => {
      particles.length = 0;
      for (let i = 0; i < PARTICLE_COUNT; i++) {
        particles.push({
          x: Math.random() * cw,
          y: Math.random() * ch,
          r: 1 + Math.random() * 2,
          vx: (Math.random() - 0.5) * 0.28,
          vy: -0.18 - Math.random() * 0.36,
          alpha: 0.28 + Math.random() * 0.52,
          phase: Math.random() * Math.PI * 2,
        });
      }
    };

    const cancelProgrammaticScroll = () => {
      animScrollActive = false;
      if (armingRafId !== null) {
        window.cancelAnimationFrame(armingRafId);
        armingRafId = null;
      }
      if (programmaticRafId !== null) {
        window.cancelAnimationFrame(programmaticRafId);
        programmaticRafId = null;
      }
    };

    const scrollToProgress = (
      progress: number,
      durationMs = 1100,
      unlockPortal = false,
      onComplete?: () => void
    ) => {
      if (disposed) return;
      cancelProgrammaticScroll();

      if (unlockPortal) {
        bypassRequested = true;
        armingTransitionStarted = false;
        handoffState = onPortalLaunchComplete();
        stage2GateState = onStage3Arrived(performance.now());
        syncStage2GateDataset();
      } else if (progress >= STAGE3_REST_PROGRESS - 0.02 && progress < HANDOFF_EXIT_PROGRESS) {
        armingTransitionStarted = false;
        handoffState = createInitialHandoffState();
        stage2GateState = onStage3Arrived(performance.now());
        syncStage2GateDataset();
      } else if (progress >= STAGE3_REST_PROGRESS - 0.02) {
        stage2GateState = onStage3Arrived(performance.now());
        syncStage2GateDataset();
      }

      const trackTopPageY = trackEl.getBoundingClientRect().top + window.scrollY;
      const maxScroll = Math.max(1, trackEl.offsetHeight - window.innerHeight);
      const clamped = clamp01(progress);
      const targetY = trackTopPageY + clamped * maxScroll;

      if (prefersReducedMotion || durationMs <= 0) {
        isClampingScroll = true;
        window.scrollTo({ top: targetY, behavior: 'instant' });
        prevScrollY = window.scrollY;
        isClampingScroll = false;
        targetProgress = clamped;
        currentProgress = clamped;
        lastTickMs = performance.now();
        applyBridgeVars(currentProgress, lastTickMs, 0);
        onComplete?.();
        return;
      }

      const startY = window.scrollY;
      const delta = targetY - startY;
      const startTime = performance.now();
      animScrollActive = true;

      const step = (now: number) => {
        programmaticRafId = null;
        if (disposed || !animScrollActive) return;
        const elapsed = now - startTime;
        const t = clamp01(elapsed / durationMs);
        const eased = easeInOutCubic(t);
        const nextY = startY + delta * eased;
        isClampingScroll = true;
        window.scrollTo({ top: nextY, behavior: 'instant' });
        prevScrollY = window.scrollY;
        isClampingScroll = false;
        targetProgress = getScrollProgress();
        startLoop();
        if (t < 1) {
          programmaticRafId = window.requestAnimationFrame(step);
        } else {
          animScrollActive = false;
          onComplete?.();
        }
      };

      programmaticRafId = window.requestAnimationFrame(step);
    };

    const armPortalSequence = () => {
      if (disposed) return;
      scrollToProgress(PORTAL_ARMED_PROGRESS, PORTAL_ARM_DURATION_MS, false, () => {
        if (disposed || handoffState.phase !== 'arming') return;
        handoffState = onPortalArmedArrived(handoffState, performance.now());
        viewportEl.dataset.handoffState = handoffState.phase;
        if (lastHandoffPhase !== handoffState.phase) {
          lastHandoffPhase = handoffState.phase;
          setHandoffPhase(handoffState.phase);
        }
        startLoop();
      });
    };

    const launchPortalSequence = () => {
      if (disposed) return;
      lastDownwardInputAtMs = 0;
      isTouchDraggingDown = false;
      upwardScrollFlag = false;
      handoffState = {
        ...handoffState,
        phase: 'launching',
        sawInputGapSinceArmed: false,
      };
      viewportEl.dataset.handoffState = 'launching';
      if (lastHandoffPhase !== 'launching') {
        lastHandoffPhase = 'launching';
        setHandoffPhase('launching');
      }
      // Single uninterrupted Stage 4 run: cyan seam laser -> Core split -> portal rings -> zoom into Stage 5
      scrollToProgress(1, PORTAL_LAUNCH_DURATION_MS, false, () => {
        if (disposed) return;
        handoffState = onPortalLaunchComplete();
        armingTransitionStarted = false;
        viewportEl.dataset.handoffState = 'unlocked';
        if (lastHandoffPhase !== 'unlocked') {
          lastHandoffPhase = 'unlocked';
          setHandoffPhase('unlocked');
        }
      });
    };

    const cancelArmedToStage3 = () => {
      if (disposed) return;
      armingTransitionStarted = false;
      lastDownwardInputAtMs = 0;
      isTouchDraggingDown = false;
      upwardScrollFlag = false;
      handoffState = createInitialHandoffState();
      scrollToProgress(STAGE3_REST_PROGRESS, 600, false);
    };

    const jumpDirectToStage1 = () => {
      cancelProgrammaticScroll();
      stage2GateState = onDirectStage1Reset();
      handoffState = createInitialHandoffState();
      bypassRequested = false;
      armingTransitionStarted = false;
      lastDownwardInputAtMs = 0;
      isTouchDraggingDown = false;
      upwardScrollFlag = false;
      lastStage3BackDirectInputMs = 0;
      syncStage2GateDataset();

      const trackTopPageY = trackEl.getBoundingClientRect().top + window.scrollY;
      isClampingScroll = true;
      window.scrollTo({ top: trackTopPageY, behavior: 'instant' });
      prevScrollY = window.scrollY;
      isClampingScroll = false;
      targetProgress = STAGE1_REST_PROGRESS;
      currentProgress = STAGE1_REST_PROGRESS;
      lastTickMs = performance.now();
      applyBridgeVars(STAGE1_REST_PROGRESS, lastTickMs, 0);
      startLoop();
    };

    const runStage2GateAction = (actionType: 'none' | 'animate-to-stage2' | 'animate-to-stage3' | 'jump-direct-stage1') => {
      syncStage2GateDataset();
      if (actionType === 'animate-to-stage2') {
        scrollToProgress(STAGE2_LOCK_PROGRESS, 920, false, () => {
          stage2GateState = onStage2LockArrived(stage2GateState, performance.now());
          syncStage2GateDataset();
        });
      } else if (actionType === 'animate-to-stage3') {
        scrollToProgress(STAGE3_REST_PROGRESS, 1020, false, () => {
          stage2GateState = onStage3Arrived(performance.now());
          syncStage2GateDataset();
        });
      } else if (actionType === 'jump-direct-stage1') {
        jumpDirectToStage1();
      }
    };

    scrollToProgressRef.current = scrollToProgress;

    const tick = (now: number) => {
      rafId = null;
      if (disposed || !isInViewport) return;

      const dtMs = Math.max(0, Math.min(now - lastTickMs, 100));
      lastTickMs = now;

      const diff = targetProgress - currentProgress;
      const isScrubbing = Math.abs(diff) >= 0.0002 && !prefersReducedMotion;
      if (!isScrubbing) {
        currentProgress = targetProgress;
      } else {
        currentProgress += diff * 0.24;
      }

      const { state, guardResult } = applyBridgeVars(currentProgress, now, dtMs);

      if (
        state.portalEngaged &&
        !state.isStageComplete &&
        (now - lastEmberDraw >= 33 || lastEmberDraw === 0)
      ) {
        const dt = lastEmberDraw === 0 ? 1 : Math.min(3, (now - lastEmberDraw) / 16.67);
        lastEmberDraw = now;
        ctx.clearRect(0, 0, cw, ch);
        const emberAlphaScale = 0.4 + state.powerLevel * 0.6;
        for (let i = 0; i < particles.length; i++) {
          const pt = particles[i];
          if (!prefersReducedMotion) {
            pt.x += (pt.vx + Math.sin(now * 0.001 + pt.phase) * 0.14) * dt;
            pt.y += pt.vy * dt;
            if (pt.y < -12) {
              pt.y = ch + 12;
              pt.x = Math.random() * cw;
            }
            if (pt.x < -12) pt.x = cw + 12;
            if (pt.x > cw + 12) pt.x = -12;
          }
          const flicker = 0.65 + 0.35 * Math.sin(now * 0.003 + pt.phase);
          const a = pt.alpha * flicker * emberAlphaScale;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, pt.r * 2.6, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(245, 166, 35, ${(a * 0.24).toFixed(3)})`;
          ctx.fill();

          ctx.beginPath();
          ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(255, 198, 96, ${a.toFixed(3)})`;
          ctx.fill();
        }
      }

      if (stage2GateState.phase === 'stage3' && stage2GateState.stage3BackDeltaPx > 0) {
        stage2GateState = decayStage3BackDelta(stage2GateState, now);
      }

      const needsEmberLoop = state.portalEngaged && !state.isStageComplete;
      const needsHandoffLoop =
        guardResult.phase === 'aligning' ||
        guardResult.phase === 'dwelling' ||
        guardResult.phase === 'arming' ||
        guardResult.phase === 'launching';
      const needsBackDecayLoop =
        stage2GateState.phase === 'stage3' && stage2GateState.stage3BackDeltaPx > 0;
      if (
        !disposed &&
        isInViewport &&
        (isScrubbing || needsEmberLoop || needsHandoffLoop || needsBackDecayLoop)
      ) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const startLoop = () => {
      if (!disposed && rafId === null && isInViewport) {
        lastTickMs = performance.now();
        lastEmberDraw = 0;
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const stopLoop = () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
    };

    const onWheel = (e: WheelEvent) => {
      const now = performance.now();
      const direction =
        e.deltaY > WHEEL_DOWN_DEADZONE_PX
          ? 'down'
          : e.deltaY < -WHEEL_UP_DEADZONE_PX
            ? 'up'
            : null;
      if (!direction) return;

      // Intent-gated Stage 1 -> Stage 2 entry: ignore OrbitControls drags, zoom gestures, horizontal pans & micro-deltas
      if (stage2GateState.phase === 'stage1' && direction === 'down') {
        if (
          !isDeliberateStage1WheelDown({
            deltaX: e.deltaX,
            deltaY: e.deltaY,
            ctrlKey: e.ctrlKey,
            metaKey: e.metaKey,
            isMouseOrbiting: stage1MouseOrbiting || (stage1OrbitActiveRef.current && !stage1TouchIntent),
            lastOrbitEndMs: stage1LastOrbitEndMsRef.current,
            nowMs: now,
          })
        ) {
          return;
        }
      }

      // Two-step Stage 2 safety gate & direct backward jump out of Stage 2/3 (higher resistance in Stage 3)
      const curP = getScrollProgress();
      if (stage2GateState.phase === 'stage3' && direction === 'up') {
        lastStage3BackDirectInputMs = now;
      }
      const { nextState, action } = evaluateStage2Gesture(stage2GateState, {
        direction,
        source: 'wheel',
        nowMs: now,
        currentProgress: curP,
        deltaPx: Math.abs(e.deltaY),
      });
      stage2GateState = nextState;
      if (action.type !== 'none') {
        runStage2GateAction(action.type);
        return;
      }
      if (stage2GateState.phase !== 'stage3') {
        syncStage2GateDataset();
        return;
      }

      // Uninterrupted Stage 4 launch: ignore mid-sequence wheel so animation flows straight into Stage 5
      if (handoffState.phase === 'launching') {
        return;
      }

      // Step 1 -> Step 2 Armed Core portal gate
      if (handoffState.phase === 'arming' || handoffState.phase === 'armed') {
        const armedEval = evaluateArmedPortalGesture(handoffState, {
          direction,
          source: 'wheel',
          nowMs: now,
        });
        handoffState = armedEval.nextState;
        if (armedEval.action === 'launch-portal') {
          launchPortalSequence();
        } else if (armedEval.action === 'cancel-to-stage3') {
          cancelArmedToStage3();
        }
        return;
      }

      cancelProgrammaticScroll();
      if (direction === 'down') {
        lastDownwardInputAtMs = now;
        upwardScrollFlag = false;
        startLoop();
      } else {
        lastDownwardInputAtMs = 0;
        isTouchDraggingDown = false;
        upwardScrollFlag = true;
        startLoop();
      }
    };

    const onStage1PointerDown = (e: PointerEvent) => {
      if (stage2GateState.phase !== 'stage1' || e.pointerType === 'touch') return;
      stage1MouseOrbiting = true;
    };

    const onStage1PointerUpOrCancel = () => {
      if (stage1MouseOrbiting) {
        stage1MouseOrbiting = false;
        stage1LastOrbitEndMsRef.current = performance.now();
      }
    };

    const onTouchStart = (e: TouchEvent) => {
      const touch = e.touches[0];
      const startY = touch?.clientY ?? null;
      const startX = touch?.clientX ?? null;
      activeTouchY = startY;
      touchDragAnchorY = startY;
      touchTriggeredForGesture = false;
      isTouchDraggingDown = false;
      stage1TouchIntent =
        startX !== null && startY !== null ? createStage1TouchIntentState(startX, startY) : null;
    };

    const onTouchMove = (e: TouchEvent) => {
      if (activeTouchY === null || touchDragAnchorY === null || e.touches.length === 0) return;
      const touch = e.touches[0];
      const curX = touch.clientX;
      const curY = touch.clientY;
      const stepDy = curY - activeTouchY;
      const deltaFromAnchor = curY - touchDragAnchorY;
      const now = performance.now();

      // Stage 1: ignore horizontal/diagonal 3D orbit drags and micro-movements; require vertical dominance
      if (stage2GateState.phase === 'stage1') {
        if (!stage1TouchIntent) return;
        const intent = evaluateStage1TouchIntent(stage1TouchIntent, curX, curY);
        stage1TouchIntent = intent.nextState;
        if (intent.nextState.lockedToOrbit) {
          stage1LastOrbitEndMsRef.current = now;
          return;
        }
        if (intent.triggerStage2 && !touchTriggeredForGesture) {
          activeTouchY = curY;
          const { nextState, action } = evaluateStage2Gesture(stage2GateState, {
            direction: 'down',
            source: 'touch',
            nowMs: now,
            currentProgress: getScrollProgress(),
          });
          stage2GateState = nextState;
          if (action.type !== 'none') {
            touchTriggeredForGesture = true;
            runStage2GateAction(action.type);
          } else {
            syncStage2GateDataset();
          }
        }
        return;
      }

      // Stage 2 retains its existing two-step swipe behavior untouched
      if (stage2GateState.phase !== 'stage3') {
        if (stepDy < -1.5) {
          activeTouchY = curY;
          if (!touchTriggeredForGesture) {
            const { nextState, action } = evaluateStage2Gesture(stage2GateState, {
              direction: 'down',
              source: 'touch',
              nowMs: now,
              currentProgress: getScrollProgress(),
            });
            stage2GateState = nextState;
            if (action.type !== 'none') {
              touchTriggeredForGesture = true;
              runStage2GateAction(action.type);
            } else {
              syncStage2GateDataset();
            }
          }
        } else if (stepDy > 3) {
          activeTouchY = curY;
          if (!touchTriggeredForGesture) {
            const { nextState, action } = evaluateStage2Gesture(stage2GateState, {
              direction: 'up',
              source: 'touch',
              nowMs: now,
              currentProgress: getScrollProgress(),
            });
            stage2GateState = nextState;
            if (action.type !== 'none') {
              touchTriggeredForGesture = true;
              runStage2GateAction(action.type);
            }
          }
        }
        return;
      }

      // Uninterrupted Stage 4 launch: never stall mid-animation on touch jitter
      if (handoffState.phase === 'launching') {
        activeTouchY = curY;
        return;
      }

      // Genuine downward swipe past deadzone (filters micro-jitter / accidental taps)
      if (deltaFromAnchor <= -TOUCH_DOWN_DEADZONE_PX) {
        touchDragAnchorY = curY;
        activeTouchY = curY;

        if (handoffState.phase === 'arming' || handoffState.phase === 'armed') {
          if (!touchTriggeredForGesture) {
            const armedEval = evaluateArmedPortalGesture(handoffState, {
              direction: 'down',
              source: 'touch',
              nowMs: now,
            });
            handoffState = armedEval.nextState;
            if (armedEval.action === 'launch-portal') {
              touchTriggeredForGesture = true;
              launchPortalSequence();
            }
          }
          return;
        }

        cancelProgrammaticScroll();
        stage2GateState = evaluateStage2Gesture(stage2GateState, {
          direction: 'down',
          source: 'touch',
          nowMs: now,
          currentProgress: getScrollProgress(),
        }).nextState;
        isTouchDraggingDown = false;
        lastDownwardInputAtMs = now;
        upwardScrollFlag = false;
        startLoop();
        return;
      }

      // Ongoing active downward drag keeps the lock fed only while finger keeps moving down
      if (stepDy <= -1.5 && lastDownwardInputAtMs > 0 && handoffState.phase !== 'armed' && handoffState.phase !== 'arming') {
        activeTouchY = curY;
        touchDragAnchorY = curY;
        lastDownwardInputAtMs = now;
        upwardScrollFlag = false;
        startLoop();
        return;
      }

      // Genuine upward swipe cancels/resets cleanly (Stage 3 -> Stage 1 accumulates resistance across drag)
      if (deltaFromAnchor >= TOUCH_UP_DEADZONE_PX) {
        const upwardDragPx = Math.abs(deltaFromAnchor);
        touchDragAnchorY = curY;
        activeTouchY = curY;
        isTouchDraggingDown = false;

        if (!touchTriggeredForGesture && (handoffState.phase === 'arming' || handoffState.phase === 'armed')) {
          const armedEval = evaluateArmedPortalGesture(handoffState, {
            direction: 'up',
            source: 'touch',
            nowMs: now,
          });
          handoffState = armedEval.nextState;
          if (armedEval.action === 'cancel-to-stage3') {
            touchTriggeredForGesture = true;
            cancelArmedToStage3();
            return;
          }
        }

        if (!touchTriggeredForGesture) {
          lastStage3BackDirectInputMs = now;
          const { nextState, action } = evaluateStage2Gesture(stage2GateState, {
            direction: 'up',
            source: 'touch',
            nowMs: now,
            currentProgress: getScrollProgress(),
            deltaPx: upwardDragPx,
          });
          stage2GateState = nextState;
          if (action.type !== 'none') {
            touchTriggeredForGesture = true;
            runStage2GateAction(action.type);
            return;
          }
        }

        cancelProgrammaticScroll();
        lastDownwardInputAtMs = 0;
        upwardScrollFlag = true;
        startLoop();
      }
    };

    const onTouchEndOrCancel = () => {
      if (stage1TouchIntent?.lockedToOrbit) {
        stage1LastOrbitEndMsRef.current = performance.now();
      }
      activeTouchY = null;
      touchDragAnchorY = null;
      touchTriggeredForGesture = false;
      isTouchDraggingDown = false;
      stage1TouchIntent = null;
      lastDownwardInputAtMs = 0;
      startLoop();
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }
      const isDownKey =
        e.key === 'ArrowDown' || e.key === 'PageDown' || (e.key === ' ' && !e.shiftKey);
      const isUpKey =
        e.key === 'ArrowUp' || e.key === 'PageUp' || (e.key === ' ' && e.shiftKey);
      if (!isDownKey && !isUpKey) return;

      const direction = isDownKey ? 'down' : 'up';
      const now = performance.now();
      if (stage2GateState.phase === 'stage3' && direction === 'up') {
        lastStage3BackDirectInputMs = now;
      }
      const { nextState, action } = evaluateStage2Gesture(stage2GateState, {
        direction,
        source: 'key',
        nowMs: now,
        currentProgress: getScrollProgress(),
      });
      stage2GateState = nextState;
      if (action.type !== 'none') {
        runStage2GateAction(action.type);
        return;
      }
      if (stage2GateState.phase !== 'stage3') {
        syncStage2GateDataset();
        return;
      }

      if (handoffState.phase === 'launching') {
        return;
      }

      if (handoffState.phase === 'arming' || handoffState.phase === 'armed') {
        const armedEval = evaluateArmedPortalGesture(handoffState, {
          direction,
          source: 'key',
          nowMs: now,
        });
        handoffState = armedEval.nextState;
        if (armedEval.action === 'launch-portal') {
          launchPortalSequence();
        } else if (armedEval.action === 'cancel-to-stage3') {
          cancelArmedToStage3();
        }
        return;
      }

      if (isDownKey) {
        lastDownwardInputAtMs = now;
        upwardScrollFlag = false;
        startLoop();
      } else {
        lastDownwardInputAtMs = 0;
        isTouchDraggingDown = false;
        upwardScrollFlag = true;
        startLoop();
      }
    };

    const onScroll = () => {
      if (disposed || isClampingScroll) return;

      const curY = window.scrollY;
      const scrollUpDeltaPx = Math.max(0, prevScrollY - curY);
      const movedDown = curY > prevScrollY + SCROLL_DOWN_DEADZONE_PX;
      const movedUp = curY < prevScrollY - SCROLL_UP_DEADZONE_PX;
      prevScrollY = curY;

      let rawP = getScrollProgress();

      // Programmatic animations own targetProgress smoothly
      if (animScrollActive) {
        targetProgress = rawP;
        startLoop();
        return;
      }

      // If user dragged scrollbar directly into Stage 3+ (e.g. jump or deep link), mark Stage 3 active
      if (stage2GateState.phase !== 'stage3' && rawP >= STAGE3_REST_PROGRESS - 0.02) {
        stage2GateState = onStage3Arrived(performance.now());
        syncStage2GateDataset();
      } else if (stage2GateState.phase === 'stage2-locked') {
        if (movedUp && rawP < STAGE2_LOCK_PROGRESS - 0.02) {
          jumpDirectToStage1();
          return;
        }
        // Keep scrollbar pinned calmly at the locked Stage 2 Question while awaiting Step 2
        if (Math.abs(rawP - STAGE2_LOCK_PROGRESS) > 0.015) {
          const trackTopPageY = trackEl.getBoundingClientRect().top + window.scrollY;
          const maxScroll = Math.max(1, trackEl.offsetHeight - window.innerHeight);
          const lockY = Math.round(trackTopPageY + STAGE2_LOCK_PROGRESS * maxScroll);
          isClampingScroll = true;
          window.scrollTo({ top: lockY, behavior: 'instant' });
          prevScrollY = lockY;
          isClampingScroll = false;
          rawP = STAGE2_LOCK_PROGRESS;
        }
      } else if (stage2GateState.phase === 'stage3' && movedUp && rawP < 0.43) {
        // Apply the same upward resistance for scrollbar drags; settle cleanly at Stage 3 until threshold is met
        const now = performance.now();
        if (now - lastStage3BackDirectInputMs > 180) {
          const { nextState, action } = evaluateStage2Gesture(stage2GateState, {
            direction: 'up',
            source: 'wheel',
            nowMs: now,
            currentProgress: rawP,
            deltaPx: scrollUpDeltaPx,
          });
          stage2GateState = nextState;
          if (action.type === 'jump-direct-stage1') {
            jumpDirectToStage1();
            return;
          }
        }
        const trackTopPageY = trackEl.getBoundingClientRect().top + window.scrollY;
        const maxScroll = Math.max(1, trackEl.offsetHeight - window.innerHeight);
        const settleY = Math.round(trackTopPageY + STAGE3_BACK_SETTLE_PROGRESS * maxScroll);
        isClampingScroll = true;
        window.scrollTo({ top: settleY, behavior: 'instant' });
        prevScrollY = settleY;
        isClampingScroll = false;
        rawP = STAGE3_BACK_SETTLE_PROGRESS;
      } else if (stage2GateState.phase === 'stage1' && rawP > 0.004 && rawP < 0.2) {
        const now = performance.now();
        if (
          isExplicitStage1ScrollExit({
            movedDown,
            rawProgress: rawP,
            isMouseOrbiting: stage1MouseOrbiting || (stage1OrbitActiveRef.current && !stage1TouchIntent),
            isTouchLockedToOrbit: Boolean(stage1TouchIntent?.lockedToOrbit),
            lastOrbitEndMs: stage1LastOrbitEndMsRef.current,
            nowMs: now,
          })
        ) {
          stage2GateState = {
            phase: 'entering-stage2',
            lockedAtMs: 0,
            sawInputGapSinceLock: false,
            lastDownwardEventMs: now,
            stage3EnteredAtMs: 0,
            stage3BackDeltaPx: 0,
            stage3LastBackEventMs: 0,
          };
          runStage2GateAction('animate-to-stage2');
          return;
        }
        // Absorb minor bounce or orbit-induced drift back at Stage 1 cleanly
        const trackTopPageY = trackEl.getBoundingClientRect().top + window.scrollY;
        isClampingScroll = true;
        window.scrollTo({ top: trackTopPageY, behavior: 'instant' });
        prevScrollY = trackTopPageY;
        isClampingScroll = false;
        rawP = STAGE1_REST_PROGRESS;
      }

      if (stage2GateState.phase === 'stage3') {
        if (handoffState.phase === 'armed') {
          if (movedUp && rawP < PORTAL_ARMED_PROGRESS - 0.015) {
            cancelArmedToStage3();
            return;
          }
          // Pin scrollbar calmly at Armed Core until the next deliberate downward gesture
          if (Math.abs(rawP - PORTAL_ARMED_PROGRESS) > 0.008) {
            const trackTopPageY = trackEl.getBoundingClientRect().top + window.scrollY;
            const maxScroll = Math.max(1, trackEl.offsetHeight - window.innerHeight);
            const armedY = Math.round(trackTopPageY + PORTAL_ARMED_PROGRESS * maxScroll);
            isClampingScroll = true;
            window.scrollTo({ top: armedY, behavior: 'instant' });
            prevScrollY = armedY;
            isClampingScroll = false;
            rawP = PORTAL_ARMED_PROGRESS;
          }
        } else if (handoffState.phase !== 'launching' && handoffState.phase !== 'arming') {
          if (movedDown) {
            lastDownwardInputAtMs = performance.now();
            upwardScrollFlag = false;
          } else if (movedUp) {
            lastDownwardInputAtMs = 0;
            isTouchDraggingDown = false;
            upwardScrollFlag = true;
          }
        }
      }

      if (
        !handoffState.portalUnlocked &&
        handoffState.phase !== 'arming' &&
        handoffState.phase !== 'armed' &&
        handoffState.phase !== 'launching' &&
        !bypassRequested &&
        rawP > HANDOFF_CLAMP_PROGRESS
      ) {
        const trackTopPageY = trackEl.getBoundingClientRect().top + window.scrollY;
        const maxScroll = Math.max(1, trackEl.offsetHeight - window.innerHeight);
        const clampY = Math.round(trackTopPageY + HANDOFF_CLAMP_PROGRESS * maxScroll);
        isClampingScroll = true;
        window.scrollTo({ top: clampY, behavior: 'instant' });
        prevScrollY = clampY;
        isClampingScroll = false;
        rawP = HANDOFF_CLAMP_PROGRESS;
      }

      targetProgress = rawP;
      const rect = trackEl.getBoundingClientRect();
      if (rect.bottom > -250 && rect.top < window.innerHeight + 250) {
        isInViewport = true;
        startLoop();
      }
    };

    resizeCanvas();
    initParticles();
    targetProgress = getScrollProgress();
    currentProgress = targetProgress;
    if (targetProgress >= STAGE3_REST_PROGRESS - 0.02) {
      stage2GateState = onStage3Arrived(performance.now());
    }
    syncStage2GateDataset();
    applyBridgeVars(currentProgress, performance.now(), 0);

    const initialRect = trackEl.getBoundingClientRect();
    isInViewport = initialRect.bottom > -250 && initialRect.top < window.innerHeight + 250;

    const visObserver =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            (entries) => {
              const nowInView = entries[0]?.isIntersecting ?? true;
              if (nowInView && !isInViewport && !disposed) {
                isInViewport = true;
                targetProgress = getScrollProgress();
                startLoop();
              } else if (!nowInView && isInViewport) {
                isInViewport = false;
                stopLoop();
              }
            },
            { rootMargin: '250px' }
          )
        : null;
    visObserver?.observe(trackEl);

    const resizeObserver =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resizeCanvas) : null;
    resizeObserver?.observe(viewportEl);

    const stage1LayerEl = stage1LayerRef.current;
    stage1LayerEl?.addEventListener('pointerdown', onStage1PointerDown, { passive: true });
    window.addEventListener('pointerup', onStage1PointerUpOrCancel, { passive: true });
    window.addEventListener('pointercancel', onStage1PointerUpOrCancel, { passive: true });
    window.addEventListener('wheel', onWheel, { passive: true });
    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: true });
    window.addEventListener('touchend', onTouchEndOrCancel, { passive: true });
    window.addEventListener('touchcancel', onTouchEndOrCancel, { passive: true });
    window.addEventListener('keydown', onKeyDown, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', resizeCanvas, { passive: true });

    if (isInViewport) {
      startLoop();
    }

    if (new URLSearchParams(window.location.search).get('autostart') === '1') {
      window.requestAnimationFrame(() => {
        scrollToProgress(1, 0, true);
      });
    }

    return () => {
      disposed = true;
      stopLoop();
      cancelProgrammaticScroll();
      visObserver?.disconnect();
      resizeObserver?.disconnect();
      stage1LayerEl?.removeEventListener('pointerdown', onStage1PointerDown);
      window.removeEventListener('pointerup', onStage1PointerUpOrCancel);
      window.removeEventListener('pointercancel', onStage1PointerUpOrCancel);
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', onTouchEndOrCancel);
      window.removeEventListener('touchcancel', onTouchEndOrCancel);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', resizeCanvas);
      scrollToProgressRef.current = null;
      stage2GateState = createInitialStage2GateState();
      stage1TouchIntent = null;
      stage1MouseOrbiting = false;
      stage1OrbitActiveRef.current = false;
      stage1LastOrbitEndMsRef.current = 0;
      lastStage3BackDirectInputMs = 0;
    };
  }, []);

  const handleTogglePortal = () => {
    if (isStageComplete) {
      scrollToProgressRef.current?.(STAGE3_REST_PROGRESS, 1400, false);
    } else {
      scrollToProgressRef.current?.(1, 1400, true);
    }
  };

  const handleEnterPortalFromStage3 = () => {
    scrollToProgressRef.current?.(1, PORTAL_LAUNCH_DURATION_MS, true);
  };

  const handoffLocked =
    handoffPhase === 'aligning' || handoffPhase === 'dwelling' || handoffPhase === 'paused';
  const showArmedScrollCue = handoffPhase === 'armed';
  const hideStage4DefaultPrompt = handoffPhase === 'arming' || handoffPhase === 'armed';
  const showCornerToggle = portalEngaged || isStageComplete;

  return (
    <section
      ref={trackRef}
      className="scroll-track"
      id="scroll-track"
      aria-label={copy.stage4.sectionAria}
    >
      <div
        ref={viewportRef}
        className="portal-viewport"
        id="portal-viewport"
        aria-label={copy.stage4.viewportAria}
        data-stage="stage1"
        data-phase={phase}
        data-progress="0.00"
        data-global-progress="0.00"
        data-handoff-state={handoffPhase}
        data-handoff-dwell-ms="0"
        data-stage2-gate="stage1"
      >
        {/* Stage 1: Hero 360° Backdrop (Zooms & irises toward center directly into Stage 2 warp streaks) */}
        <div
          ref={stage1LayerRef}
          className={`bridge-stage1-layer${!stage1Visible ? ' is-hidden' : ''}`}
          aria-hidden={!stage1Interactive}
        >
          <HeroSection
            embedded
            renderActive={stage1RenderActive}
            interactive={stage1Interactive}
            onLoadProgress={onHeroLoadProgress}
            onReady={onHeroReady}
            onOrbitChange={(isOrbiting) => {
              if (!isOrbiting && stage1OrbitActiveRef.current) {
                stage1LastOrbitEndMsRef.current = performance.now();
              }
              stage1OrbitActiveRef.current = isOrbiting;
            }}
          />
          <div className="bridge-hero-vignette" aria-hidden="true" />
        </div>

        {/* Stage 3: Interactive 3D Exhibition centered on B.A.T.S.H.I.E.L.D. Core */}
        <div
          className={`stage3-base-layer${!stage3Visible ? ' is-hidden' : ''}`}
          aria-hidden={!stage3Interactive}
        >
          <PanoramaStage
            embedded
            portalBlendRef={stage3BlendRef}
            portalPausedRef={stage3PausedRef}
            handoffAlignActiveRef={stage3HandoffAlignRef}
            coreAlignedRef={stage3CoreAlignedRef}
            handoffLocked={handoffLocked}
            portalInteractive={stage3Interactive}
            portalRenderActive={stage3RenderActive}
            onEnterPortal={handleEnterPortalFromStage3}
          />
        </div>

        {/* Stage 2: Continuous Warp Tunnel + Typewriter Question Bridging Stage 1 -> Stage 3 */}
        <div
          className={`bridge-stage2-layer${!stage2RenderActive ? ' is-hidden' : ''}`}
          aria-hidden={!stage2QuestionVisible}
        >
          <Stage2WarpTransition
            embedded
            renderActive={stage2RenderActive}
            warpSpeedRef={stage2SpeedRef}
            warpProgressRef={stage2ProgressRef}
            shouldStartTyping={stage2TypingStarted}
            questionVisible={stage2QuestionVisible}
            scrollCueVisible={stage2ScrollCueVisible}
          />
        </div>

        {/* Subtle Non-Intrusive Stage 3 -> Stage 4 Alignment & 3-Second Dwell Cue */}
        <div
          aria-live="polite"
          className={`pointer-events-none absolute inset-x-0 bottom-[max(18px,env(safe-area-inset-bottom))] z-30 flex justify-center px-4 transition-opacity duration-200 ${
            handoffLocked ? 'opacity-100' : 'opacity-0'
          }`}
        >
          <div className="w-[min(320px,calc(100vw-2rem))] rounded-xl bg-[#04070e]/88 backdrop-blur-md border border-[#C89E4C]/40 px-4 py-2.5 shadow-xl">
            <div className="flex items-center justify-center gap-2 text-xs font-medium text-[#F5DFA0] font-mono-tabular">
              <span
                className={`inline-block w-2 h-2 rounded-full ${
                  handoffPhase === 'dwelling'
                    ? 'bg-[#22f3ff] animate-pulse'
                    : handoffPhase === 'aligning'
                      ? 'bg-[#F5DFA0] animate-pulse'
                      : 'bg-amber-400/70'
                }`}
                aria-hidden="true"
              />
              <span ref={dwellTextRef}>{copy.stage4.aligning}</span>
            </div>
            <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-slate-800/90">
              <div
                ref={dwellBarRef}
                className="h-full w-full origin-left bg-gradient-to-r from-[#C89E4C] via-[#F5DFA0] to-[#22f3ff] transition-transform duration-75"
                style={{ transform: 'scaleX(0)' }}
              />
            </div>
          </div>
        </div>

        {/* Corner Replay / Skip Pill (Reveals once Stage 4 portal engages or Solution Stage completes) */}
        <button
          type="button"
          className={`corner-control${showCornerToggle ? ' is-visible' : ''}`}
          id="portal-toggle-btn"
          onClick={handleTogglePortal}
          aria-hidden={!showCornerToggle}
          tabIndex={showCornerToggle ? 0 : -1}
          aria-label={
            isStageComplete ? copy.stage4.replayPortalAria : copy.stage4.skipToStageAria
          }
        >
          <svg
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            aria-hidden="true"
          >
            <path d="M3.5 3.5L9.5 8L3.5 12.5V3.5Z" />
            <path d="M12.5 3.5V12.5" strokeLinecap="round" />
          </svg>
          <span id="portal-toggle-label">
            {isStageComplete ? copy.stage4.replayPortal : copy.stage4.skipToStage}
          </span>
        </button>

        {/* Stage 4: Unified Portal Split Layer driven continuously from Stage 3 B.A.T.S.H.I.E.L.D. Core */}
        <div
          className={`portal-layer${!portalEngaged ? ' is-hidden' : ''}`}
          aria-hidden={!portalEngaged}
        >
          <div className="atmosphere-clouds" aria-hidden="true" />
          <div className="horizon-glow" aria-hidden="true" />
          <canvas ref={canvasRef} id="ember-canvas" aria-hidden="true" />

          <svg
            className="energy-streams"
            viewBox="0 0 1440 900"
            preserveAspectRatio="xMidYMid slice"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="portalAmberArcLeft" x1="0%" y1="68%" x2="100%" y2="52%">
                <stop offset="0%" stopColor="#ffbe55" stopOpacity="0.1" />
                <stop offset="45%" stopColor="#ffbe55" stopOpacity="0.88" />
                <stop offset="85%" stopColor="#ffe7ad" stopOpacity="0.95" />
                <stop offset="100%" stopColor="#f5a623" stopOpacity="0" />
              </linearGradient>
              <linearGradient id="portalAmberArcRight" x1="100%" y1="70%" x2="0%" y2="52%">
                <stop offset="0%" stopColor="#ffbe55" stopOpacity="0.1" />
                <stop offset="45%" stopColor="#ffbe55" stopOpacity="0.88" />
                <stop offset="85%" stopColor="#ffe7ad" stopOpacity="0.95" />
                <stop offset="100%" stopColor="#f5a623" stopOpacity="0" />
              </linearGradient>
              <filter id="portalAmberGlow" x="-15%" y="-25%" width="130%" height="150%">
                <feGaussianBlur stdDeviation="6" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            <g filter="url(#portalAmberGlow)">
              <path
                d="M -40 658 C 160 662, 315 636, 430 578 C 510 538, 560 502, 628 492"
                fill="none"
                stroke="url(#portalAmberArcLeft)"
                strokeWidth="14"
                strokeLinecap="round"
                opacity="0.34"
              />
              <path
                d="M -30 654 C 170 668, 320 626, 432 574 C 512 536, 562 504, 628 494"
                fill="none"
                stroke="url(#portalAmberArcLeft)"
                strokeWidth="4"
                strokeLinecap="round"
                opacity="0.68"
              />
              <path
                className="energy-arc-flow"
                d="M -30 650 C 175 675, 315 620, 428 572 C 508 538, 560 508, 626 496"
                fill="none"
                stroke="url(#portalAmberArcLeft)"
                strokeWidth="3.2"
                strokeLinecap="round"
              />
              <path
                className="energy-arc-flow--reverse"
                d="M -20 668 C 185 648, 325 648, 438 592 C 512 554, 564 516, 628 502"
                fill="none"
                stroke="url(#portalAmberArcLeft)"
                strokeWidth="2.2"
                strokeLinecap="round"
                opacity="0.88"
              />
            </g>

            <g filter="url(#portalAmberGlow)">
              <path
                d="M 1480 676 C 1270 672, 1120 644, 1005 582 C 925 540, 875 504, 812 492"
                fill="none"
                stroke="url(#portalAmberArcRight)"
                strokeWidth="14"
                strokeLinecap="round"
                opacity="0.34"
              />
              <path
                d="M 1470 672 C 1265 680, 1118 634, 1006 578 C 926 538, 876 504, 812 494"
                fill="none"
                stroke="url(#portalAmberArcRight)"
                strokeWidth="4"
                strokeLinecap="round"
                opacity="0.68"
              />
              <path
                className="energy-arc-flow"
                d="M 1470 670 C 1265 692, 1120 635, 1008 576 C 928 538, 878 508, 814 496"
                fill="none"
                stroke="url(#portalAmberArcRight)"
                strokeWidth="3.2"
                strokeLinecap="round"
              />
              <path
                className="energy-arc-flow--reverse"
                d="M 1460 688 C 1250 660, 1110 658, 1000 596 C 926 554, 876 516, 812 502"
                fill="none"
                stroke="url(#portalAmberArcRight)"
                strokeWidth="2.2"
                strokeLinecap="round"
                opacity="0.88"
              />
            </g>
          </svg>

          <div className="portal-tunnel-layer" aria-hidden="true">
            <div className="portal-core-glow" />
            <div className="portal-rings">
              <div className="portal-ring" />
              <div className="portal-ring portal-ring--gold" />
              <div className="portal-ring portal-ring--inner" />
              <div className="portal-ring portal-ring--deep" />
              <div className="portal-ring portal-ring--core" />
            </div>
          </div>

          <div className="shield-stage">
            <div className="core-badge">{copy.stage4.coreBadge}</div>

            <div className="shield-camera" data-testid="shield-assembly">
              <div className="shield-core-aura" aria-hidden="true" />
              <div className="center-laser" aria-hidden="true" />

              <div className="shield-split-group">
                <div className="shield-door shield-door--left">
                  <img
                    src="/shield-logo.png"
                    alt={copy.stage4.shieldLeftAlt}
                    className="shield-img shield-img--left"
                    referrerPolicy="no-referrer"
                    draggable={false}
                  />
                </div>
                <div className="shield-door shield-door--right">
                  <img
                    src="/shield-logo.png"
                    alt={copy.stage4.shieldRightAlt}
                    className="shield-img shield-img--right"
                    referrerPolicy="no-referrer"
                    draggable={false}
                  />
                </div>
              </div>
            </div>

            <div
              className={`scroll-prompt${hideStage4DefaultPrompt ? ' invisible' : ''}`}
              aria-hidden="true"
            >
              <span>{copy.stage4.scrollToEnter}</span>
              <span className="scroll-prompt-arrow">↓</span>
            </div>
          </div>

          {/* Step 1 Armed Core Prompt — styled identically to Stage 2 bottom cue */}
          <div
            id="portalArmedCue"
            data-testid="portal-armed-cue"
            aria-hidden={!showArmedScrollCue}
            className={`pointer-events-none absolute left-1/2 bottom-[max(20px,env(safe-area-inset-bottom))] md:bottom-[clamp(22px,4.2vh,42px)] z-20 whitespace-nowrap font-['Plus_Jakarta_Sans','Noto_Sans_Bengali','Noto_Sans_Devanagari',system-ui,sans-serif] text-[clamp(0.75rem,0.95vw,0.875rem)] font-normal tracking-[0.06em] text-[rgba(214,241,255,0.72)] [text-shadow:0_0_12px_rgba(34,243,255,0.36),0_1px_10px_rgba(4,7,14,0.95)] transition-[opacity,transform] duration-[520ms] ease-[cubic-bezier(0.16,1,0.3,1)] ${
              showArmedScrollCue
                ? 'opacity-100 -translate-x-1/2 translate-y-0'
                : 'opacity-0 -translate-x-1/2 translate-y-[6px]'
            }`}
          >
            {copy.stage4.armedCue}
          </div>
        </div>

        {/* Stage 5: Next Screen Reveal (Interactive 3D Monolith Pillars Carousel) */}
        <section
          ref={solutionStageRef}
          className={`solution-stage${isStageComplete ? ' is-active' : ''}`}
          id="solution-stage"
          aria-label={copy.stage4.solutionStageAria}
          aria-hidden={!isStageComplete}
        >
          <div className="w-full h-full">
            <SolutionPillarsCarousel isActive={isStageComplete} />
          </div>
        </section>
      </div>
    </section>
  );
}

