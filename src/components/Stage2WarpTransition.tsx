import { useEffect, useRef, useState, type MutableRefObject } from 'react';
import {
  WARP_STREAK_PALETTE,
  clampWarp,
  computeTrackScrollProgress,
  computeWarpSpeed,
  pickStreakColorIndex,
} from '../utils/warpMath';
import { useLanguage } from '../context/LanguageContext';

export interface Stage2WarpTransitionProps {
  embedded?: boolean;
  renderActive?: boolean;
  warpSpeedRef?: MutableRefObject<number>;
  warpProgressRef?: MutableRefObject<number>;
  shouldStartTyping?: boolean;
  questionVisible?: boolean;
  scrollCueVisible?: boolean;
}

const CHAR_INTERVAL_MS = 38;
const ENTRANCE_DELAY_MS = 320;
const STAR_COUNT = 420;
const MAX_Z = 1.0;
const MIN_Z = 0.014;

interface WarpStar {
  x: number;
  y: number;
  z: number;
  speedBias: number;
  lengthBias: number;
  colorIdx: number;
  isHero: boolean;
}

interface StreakBatch {
  color: string;
  glow: string | null;
  width: number;
  segs: number[];
}

type TypingStatus = 'idle' | 'typing' | 'done';

function resetStar(star: WarpStar, randomDepth: boolean): void {
  const angle = Math.random() * Math.PI * 2;
  const radius = 0.145 + Math.pow(Math.random(), 0.72) * 1.85;
  star.x = Math.cos(angle) * radius;
  star.y = Math.sin(angle) * radius;
  star.z = randomDepth
    ? MIN_Z + Math.random() * (MAX_Z - MIN_Z)
    : MAX_Z - Math.random() * 0.08;
  star.speedBias = 0.78 + Math.random() * 0.68;
  star.lengthBias = 0.85 + Math.random() * 0.75;
  star.colorIdx = pickStreakColorIndex(Math.random());
  star.isHero = Math.random() < 0.14;
}

export function Stage2WarpTransition({
  embedded = false,
  renderActive = true,
  warpSpeedRef,
  warpProgressRef,
  shouldStartTyping = false,
  questionVisible: externalQuestionVisible,
  scrollCueVisible: externalScrollCueVisible,
}: Stage2WarpTransitionProps = {}) {
  const { copy } = useLanguage();
  const trackRef = useRef<HTMLElement | null>(null);
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [typedText, setTypedText] = useState('');
  const [questionVisible, setQuestionVisible] = useState(false);
  const [scrollCueVisible, setScrollCueVisible] = useState(false);
  const [typingStatus, setTypingStatus] = useState<TypingStatus>('idle');

  const questionRef = useRef<string>(copy.stage2.question);
  const renderActiveRef = useRef<boolean>(renderActive);
  const externalSpeedRef = useRef<MutableRefObject<number> | undefined>(warpSpeedRef);
  const externalProgressRef = useRef<MutableRefObject<number> | undefined>(warpProgressRef);
  const startTypingRef = useRef<(() => void) | null>(null);
  const startLoopRef = useRef<(() => void) | null>(null);
  const stopLoopRef = useRef<(() => void) | null>(null);

  questionRef.current = copy.stage2.question;
  renderActiveRef.current = renderActive;
  externalSpeedRef.current = warpSpeedRef;
  externalProgressRef.current = warpProgressRef;

  // Update displayed question immediately when user switches language after typing completed
  useEffect(() => {
    if (typingStatus === 'done') {
      setTypedText(copy.stage2.question);
    } else if (typingStatus === 'typing') {
      setTypedText((prev) => copy.stage2.question.slice(0, Math.min(prev.length, copy.stage2.question.length)));
    }
  }, [copy.stage2.question, typingStatus]);

  useEffect(() => {
    if (renderActive) {
      startLoopRef.current?.();
    } else {
      stopLoopRef.current?.();
    }
  }, [renderActive]);

  useEffect(() => {
    if (embedded && shouldStartTyping) {
      startTypingRef.current?.();
    }
  }, [embedded, shouldStartTyping]);

  useEffect(() => {
    const trackEl = trackRef.current;
    const viewportEl = viewportRef.current;
    const canvasEl = canvasRef.current;
    if (!viewportEl || !canvasEl || (!embedded && !trackEl)) return;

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

    let width = 0;
    let height = 0;
    let cx = 0;
    let cy = 0;
    let focalLength = 520;
    let dpr = 1;

    let disposed = false;
    let rafId: number | null = null;
    let timeoutId: number | null = null;
    let isInView = embedded ? renderActiveRef.current : false;
    let lastTime = 0;
    let scrollProgress = 0;
    let lastScrollY = window.scrollY;
    let scrollVelocity = 0;

    let hasTriggered = false;
    let charIndex = 0;
    let entranceTimerId: number | null = null;
    let typeTimerId: number | null = null;

    // Pre-allocated batch buckets for zero-GC additive hyperspace rendering
    const batches: StreakBatch[][] = WARP_STREAK_PALETTE.map((col) => [
      {
        color: `rgba(${col.r},${col.g},${col.b},0.34)`,
        glow: null,
        width: 0.9,
        segs: [],
      },
      {
        color: `rgba(${col.r},${col.g},${col.b},0.78)`,
        glow: `rgba(${col.r},${col.g},${col.b},0.24)`,
        width: 1.85,
        segs: [],
      },
      {
        color: `rgba(${col.r},${col.g},${col.b},0.98)`,
        glow: `rgba(${col.r},${col.g},${col.b},0.38)`,
        width: 3.2,
        segs: [],
      },
    ]);
    const whiteCoreSegs: number[] = [];
    const heroBeamSegs: number[] = [];
    const heroHeads: number[] = [];

    const stars: WarpStar[] = Array.from({ length: STAR_COUNT }, () => {
      const s: WarpStar = {
        x: 0,
        y: 0,
        z: 1,
        speedBias: 1,
        lengthBias: 1,
        colorIdx: 0,
        isHero: false,
      };
      resetStar(s, true);
      return s;
    });

    const handleResize = () => {
      if (disposed) return;
      const rect = viewportEl.getBoundingClientRect();
      width = Math.max(1, Math.round(rect.width || window.innerWidth));
      height = Math.max(1, Math.round(rect.height || window.innerHeight));
      dpr = Math.min(window.devicePixelRatio || 1, 1.75);

      canvasEl.width = Math.round(width * dpr);
      canvasEl.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      cx = width * 0.5;
      cy = height * 0.5;
      focalLength = Math.max(width, height) * 0.45;
    };

    const clearTimers = () => {
      if (entranceTimerId !== null) {
        window.clearTimeout(entranceTimerId);
        entranceTimerId = null;
      }
      if (typeTimerId !== null) {
        window.clearTimeout(typeTimerId);
        typeTimerId = null;
      }
    };

    const finishTypewriter = () => {
      if (disposed) return;
      clearTimers();
      const activeQ = questionRef.current;
      charIndex = activeQ.length;
      setTypedText(activeQ);
      setQuestionVisible(true);
      setScrollCueVisible(true);
      setTypingStatus('done');
    };

    const stepTypewriter = () => {
      typeTimerId = null;
      if (disposed || !hasTriggered) return;
      const activeQ = questionRef.current;
      charIndex += 1;
      setTypedText(activeQ.slice(0, charIndex));

      if (charIndex >= activeQ.length) {
        finishTypewriter();
        return;
      }

      const lastChar = activeQ.charAt(charIndex - 1);
      const delay = lastChar === ' ' ? CHAR_INTERVAL_MS * 1.12 : CHAR_INTERVAL_MS;
      typeTimerId = window.setTimeout(stepTypewriter, delay);
    };

    const startTypewriter = () => {
      if (disposed || hasTriggered) return;
      hasTriggered = true;
      clearTimers();
      setQuestionVisible(true);
      setTypingStatus('typing');

      if (prefersReducedMotion) {
        finishTypewriter();
        return;
      }

      charIndex = 0;
      setTypedText('');
      typeTimerId = window.setTimeout(stepTypewriter, 90);
    };

    startTypingRef.current = startTypewriter;

    const scheduleEntranceTypewriter = () => {
      if (disposed || hasTriggered || entranceTimerId !== null) return;
      entranceTimerId = window.setTimeout(() => {
        entranceTimerId = null;
        if (!disposed && isInView) {
          startTypewriter();
        }
      }, ENTRANCE_DELAY_MS);
    };

    const syncScrollState = () => {
      if (disposed) return;
      const nowY = window.scrollY;
      const deltaY = Math.abs(nowY - lastScrollY);
      lastScrollY = nowY;

      if (deltaY > 0) {
        scrollVelocity = Math.min(2.4, scrollVelocity + deltaY * 0.009);
      }

      if (embedded) {
        const extProgress = externalProgressRef.current?.current ?? 0;
        scrollProgress = clampWarp(extProgress, 0, 1);
        viewportEl.setAttribute('data-progress', String(Math.round(scrollProgress * 100)));
        return;
      }

      if (!trackEl) return;
      const rect = trackEl.getBoundingClientRect();
      scrollProgress = computeTrackScrollProgress(rect.top, trackEl.offsetHeight, window.innerHeight);
      viewportEl.setAttribute('data-progress', String(Math.round(scrollProgress * 100)));

      if (scrollProgress >= 0.12 && !hasTriggered) {
        startTypewriter();
      }
    };

    const strokeSegments = (segs: number[]) => {
      if (segs.length === 0) return;
      ctx.beginPath();
      for (let i = 0; i < segs.length; i += 4) {
        ctx.moveTo(segs[i], segs[i + 1]);
        ctx.lineTo(segs[i + 2], segs[i + 3]);
      }
      ctx.stroke();
    };

    const drawFrame = (now: number) => {
      rafId = null;
      const shouldDraw = embedded ? renderActiveRef.current : isInView;
      if (disposed || !shouldDraw) {
        lastTime = 0;
        return;
      }

      const dt = lastTime ? Math.min(0.05, (now - lastTime) / 1000) : 0.0167;
      lastTime = now;

      scrollVelocity *= Math.pow(0.05, dt);
      if (scrollVelocity < 0.002) scrollVelocity = 0;

      const baseSpeed = embedded
        ? (externalSpeedRef.current?.current ?? 0.85)
        : computeWarpSpeed(scrollProgress);
      const effectiveSpeed = prefersReducedMotion ? 0.08 : baseSpeed + scrollVelocity * 0.65;
      const streakStretch = 0.08 + effectiveSpeed * 0.105;

      for (let c = 0; c < batches.length; c += 1) {
        batches[c][0].segs.length = 0;
        batches[c][1].segs.length = 0;
        batches[c][2].segs.length = 0;
      }
      whiteCoreSegs.length = 0;
      heroBeamSegs.length = 0;
      heroHeads.length = 0;

      const margin = 220;
      for (let i = 0; i < STAR_COUNT; i += 1) {
        const star = stars[i];
        star.z -= effectiveSpeed * star.speedBias * dt * 0.56;

        if (star.z <= MIN_Z) {
          resetStar(star, false);
          continue;
        }

        const headX = cx + (star.x / star.z) * focalLength;
        const headY = cy + (star.y / star.z) * focalLength;

        const tailZ = Math.min(MAX_Z, star.z + streakStretch * star.speedBias * star.lengthBias);
        const tailX = cx + (star.x / tailZ) * focalLength;
        const tailY = cy + (star.y / tailZ) * focalLength;

        if (
          tailX < -margin ||
          tailX > width + margin ||
          tailY < -margin ||
          tailY > height + margin
        ) {
          resetStar(star, false);
          continue;
        }

        const depthRatio = clampWarp(1 - star.z / MAX_Z, 0, 1);
        const tier = depthRatio < 0.34 ? 0 : depthRatio < 0.68 ? 1 : 2;
        batches[star.colorIdx][tier].segs.push(tailX, tailY, headX, headY);

        if (tier === 2) {
          const coreTailZ = Math.min(MAX_Z, star.z + streakStretch * 0.54 * star.speedBias);
          const coreTailX = cx + (star.x / coreTailZ) * focalLength;
          const coreTailY = cy + (star.y / coreTailZ) * focalLength;
          whiteCoreSegs.push(coreTailX, coreTailY, headX, headY);

          if (star.isHero) {
            heroBeamSegs.push(tailX, tailY, headX, headY);
            heroHeads.push(headX, headY, 3.5 + depthRatio * 6.5);
          }
        }
      }

      ctx.globalCompositeOperation = 'source-over';
      if (embedded) {
        // Transparent canvas lets Stage 1 dissolve into warp streaks and streaks dissolve directly into Stage 3
        ctx.clearRect(0, 0, width, height);
      } else {
        ctx.fillStyle = '#04070e';
        ctx.fillRect(0, 0, width, height);
      }

      ctx.globalCompositeOperation = 'lighter';
      ctx.lineCap = 'round';

      if (heroBeamSegs.length > 0) {
        ctx.strokeStyle = 'rgba(34, 243, 255, 0.16)';
        ctx.lineWidth = 10;
        strokeSegments(heroBeamSegs);
      }

      for (let c = 0; c < batches.length; c += 1) {
        for (let t = 0; t < 3; t += 1) {
          const bucket = batches[c][t];
          if (bucket.segs.length === 0) continue;

          if (bucket.glow) {
            ctx.strokeStyle = bucket.glow;
            ctx.lineWidth = bucket.width * 2.25;
            strokeSegments(bucket.segs);
          }

          ctx.strokeStyle = bucket.color;
          ctx.lineWidth = bucket.width;
          strokeSegments(bucket.segs);
        }
      }

      if (whiteCoreSegs.length > 0) {
        ctx.strokeStyle = 'rgba(235, 253, 255, 0.92)';
        ctx.lineWidth = 1.25;
        strokeSegments(whiteCoreSegs);
      }

      if (heroHeads.length > 0) {
        ctx.fillStyle = 'rgba(125, 249, 255, 0.32)';
        ctx.beginPath();
        for (let i = 0; i < heroHeads.length; i += 3) {
          const hx = heroHeads[i];
          const hy = heroHeads[i + 1];
          const hr = heroHeads[i + 2];
          ctx.moveTo(hx + hr, hy);
          ctx.arc(hx, hy, hr, 0, Math.PI * 2);
        }
        ctx.fill();

        ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
        ctx.beginPath();
        for (let i = 0; i < heroHeads.length; i += 3) {
          const hx = heroHeads[i];
          const hy = heroHeads[i + 1];
          const hr = heroHeads[i + 2] * 0.34;
          ctx.moveTo(hx + hr, hy);
          ctx.arc(hx, hy, hr, 0, Math.PI * 2);
        }
        ctx.fill();
      }

      ctx.globalCompositeOperation = 'source-over';
      if (!disposed && (embedded ? renderActiveRef.current : isInView)) {
        if (isSoftwareGl) {
          timeoutId = window.setTimeout(() => {
            timeoutId = null;
            if (!disposed && (embedded ? renderActiveRef.current : isInView)) {
              rafId = window.requestAnimationFrame(drawFrame);
            }
          }, 55);
        } else {
          rafId = window.requestAnimationFrame(drawFrame);
        }
      }
    };

    const startLoop = () => {
      const allowed = embedded ? renderActiveRef.current : isInView;
      if (!disposed && rafId === null && timeoutId === null && allowed) {
        lastTime = 0;
        rafId = window.requestAnimationFrame(drawFrame);
      }
    };

    const stopLoop = () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
      if (timeoutId !== null) {
        window.clearTimeout(timeoutId);
        timeoutId = null;
      }
    };

    startLoopRef.current = startLoop;
    stopLoopRef.current = stopLoop;

    handleResize();

    let observer: IntersectionObserver | null = null;
    if (!embedded && trackEl) {
      const initialRect = trackEl.getBoundingClientRect();
      isInView = initialRect.bottom > 0 && initialRect.top < window.innerHeight * 0.9;

      observer =
        typeof IntersectionObserver !== 'undefined'
          ? new IntersectionObserver(
              (entries) => {
                const entry = entries[0];
                isInView = Boolean(entry && entry.isIntersecting);
                if (isInView) {
                  syncScrollState();
                  startLoop();
                  scheduleEntranceTypewriter();
                } else {
                  stopLoop();
                }
              },
              { threshold: 0.1 }
            )
          : null;
      observer?.observe(trackEl);
    }

    const resizeObserver =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(handleResize) : null;
    resizeObserver?.observe(viewportEl);

    syncScrollState();
    if (embedded ? renderActiveRef.current : isInView) {
      startLoop();
      if (!embedded) scheduleEntranceTypewriter();
    }

    window.addEventListener('scroll', syncScrollState, { passive: true });
    window.addEventListener('resize', handleResize, { passive: true });
    window.addEventListener('orientationchange', handleResize, { passive: true });

    return () => {
      disposed = true;
      startTypingRef.current = null;
      startLoopRef.current = null;
      stopLoopRef.current = null;
      stopLoop();
      clearTimers();
      observer?.disconnect();
      resizeObserver?.disconnect();
      window.removeEventListener('scroll', syncScrollState);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('orientationchange', handleResize);
    };
  }, [embedded]);

  const effectiveQuestionVisible =
    externalQuestionVisible !== undefined ? externalQuestionVisible : questionVisible;
  const effectiveScrollCueVisible =
    externalScrollCueVisible !== undefined ? externalScrollCueVisible : scrollCueVisible;

  const viewportContent = (
    <div
      ref={viewportRef}
      id="stage2WarpViewport"
      data-progress="0"
      data-typing={typingStatus}
      data-testid="stage2-warp-viewport"
      className={`${
        embedded ? 'relative w-full h-full pointer-events-none' : 'sticky top-0 w-full h-[100dvh] bg-[#04070e]'
      } overflow-hidden isolate select-none touch-pan-y`}
    >
      {/* Obsidian Depth Mist Layer driven by bridge progress so Stage 1 & Stage 3 cross-fade smoothly */}
      <div
        aria-hidden="true"
        style={
          embedded
            ? { opacity: 'var(--s2-mist-opacity, 0)' }
            : { opacity: 1 }
        }
        className="pointer-events-none absolute inset-0 z-[0] bg-[radial-gradient(circle_at_50%_50%,#04070e_0%,rgba(4,7,14,0.92)_42%,rgba(4,7,14,0.78)_100%)] will-change-[opacity]"
      />

      {/* Luminous Hyperspace Streaks (alpha-blended in embedded mode over Stage 1 / Stage 3) */}
      <canvas
        ref={canvasRef}
        id="stage2WarpCanvas"
        aria-hidden="true"
        data-testid="stage2-warp-canvas"
        style={{
          opacity: embedded ? 'var(--s2-opacity, 0)' : 'var(--warp-fade, 1)',
          transform: embedded ? undefined : 'scale(var(--warp-scale, 1))',
        }}
        className="pointer-events-none absolute inset-0 z-[1] block w-full h-full will-change-[transform,opacity]"
      />

      {/* Deep Radial-Void Center so Question Lock maintains high contrast while peripheral streaks race past */}
      <div
        aria-hidden="true"
        style={
          embedded
            ? { opacity: 'var(--s2-mist-opacity, 0)' }
            : undefined
        }
        className="pointer-events-none absolute inset-0 z-[2] bg-[radial-gradient(circle_at_50%_50%,rgba(4,7,14,0.96)_0%,rgba(4,7,14,0.86)_16%,rgba(4,7,14,0.34)_34%,rgba(4,7,14,0)_66%,rgba(4,7,14,0.62)_100%)] will-change-[opacity]"
      />

      {/* Dome Unfold: streaks decelerate into an expanding dark horizon ring opening directly onto Stage 3 */}
      {embedded && (
        <div
          aria-hidden="true"
          data-testid="stage2-horizon-ring"
          style={{
            opacity: 'var(--s2-ring-opacity, 0)',
            transform: 'scale(var(--s2-ring-scale, 0.68)) translateZ(0)',
          }}
          className="pointer-events-none absolute inset-0 z-[2] flex items-center justify-center will-change-[transform,opacity]"
        >
          <div
            className="w-[min(118vw,1380px)] aspect-square rounded-full"
            style={{
              background:
                'radial-gradient(circle at 50% 50%, rgba(4,7,14,0) 42%, rgba(4,7,14,0.9) 56%, rgba(14,165,164,0.16) 63%, rgba(34,243,255,0.22) 66%, rgba(4,7,14,0.94) 73%, rgba(4,7,14,0) 86%)',
            }}
          />
        </div>
      )}

      {/* Centered Typewriter Question */}
      <div className="pointer-events-none absolute inset-0 z-[3] grid place-items-center p-[clamp(20px,5vw,56px)]">
        <div
          id="warpQuestionWrap"
          aria-hidden={!effectiveQuestionVisible}
          data-testid="warp-question-wrap"
          style={
            embedded
              ? {
                  opacity: 'var(--s2-q-opacity, 0)',
                  transform: 'scale(var(--s2-q-scale, 0.92))',
                }
              : undefined
          }
          className={`w-full max-w-[90vw] md:max-w-[min(88vw,900px)] text-center will-change-[transform,opacity] ${
            embedded
              ? ''
              : `transition-[opacity,transform] duration-[560ms] ease-[cubic-bezier(0.16,1,0.3,1)] ${
                  effectiveQuestionVisible ? 'opacity-100 scale-100' : 'opacity-0 scale-[0.92]'
                }`
          }`}
        >
          <h2
            aria-live="polite"
            className="mx-auto max-w-[18ch] md:max-w-[24ch] font-['Outfit','Noto_Sans_Bengali','Noto_Sans_Devanagari',system-ui,sans-serif] text-[clamp(1.5rem,4vw,3.25rem)] font-semibold leading-[1.32] tracking-[-0.01em] text-white [text-shadow:0_0_20px_rgba(34,243,255,0.62),0_2px_28px_rgba(4,7,14,0.95)] [text-wrap:balance]"
          >
            <span id="warpQuestionText">{typedText}</span>
            <span
              id="warpCursor"
              aria-hidden="true"
              className="stage2-warp-cursor ml-[3px] inline-block font-medium text-[#22f3ff] [text-shadow:0_0_12px_#22f3ff,0_0_24px_rgba(34,243,255,0.78)]"
            >
              |
            </span>
          </h2>
        </div>
      </div>

      {/* Scroll Down Prompt */}
      <div
        id="warpScrollCue"
        aria-hidden={!effectiveScrollCueVisible}
        data-testid="warp-scroll-cue"
        className={`pointer-events-none absolute left-1/2 bottom-[max(20px,env(safe-area-inset-bottom))] md:bottom-[clamp(22px,4.2vh,42px)] z-[4] whitespace-nowrap font-['Plus_Jakarta_Sans','Noto_Sans_Bengali','Noto_Sans_Devanagari',system-ui,sans-serif] text-[clamp(0.75rem,0.95vw,0.875rem)] font-normal tracking-[0.06em] text-[rgba(214,241,255,0.72)] [text-shadow:0_0_12px_rgba(34,243,255,0.36),0_1px_10px_rgba(4,7,14,0.95)] transition-[opacity,transform] duration-[520ms] ease-[cubic-bezier(0.16,1,0.3,1)] ${
          effectiveScrollCueVisible
            ? 'opacity-100 -translate-x-1/2 translate-y-0'
            : 'opacity-0 -translate-x-1/2 translate-y-[6px]'
        }`}
      >
        {copy.stage2.scrollCue}
      </div>
    </div>
  );

  if (embedded) {
    return viewportContent;
  }

  return (
    <section
      ref={trackRef}
      id="stage2WarpTrack"
      aria-label={copy.stage2.ariaLabel}
      className="relative w-full h-[220vh] bg-[#04070e]"
    >
      {viewportContent}
    </section>
  );
}
