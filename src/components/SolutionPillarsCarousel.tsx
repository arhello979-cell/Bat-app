import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { SOLUTION_PILLARS, type SolutionPillar } from '../data/solutionPillars';
import { useLanguage } from '../context/LanguageContext';
import {
  formatTemplate,
  getCategoryLabel,
  getPillarCopy,
  type SupportedLang,
  type TranslationBundle,
} from '../i18n/translations';

export interface SolutionPillarsCarouselProps {
  isActive?: boolean;
}

const STARFIELD_POINTS = [
  { x: 6, y: 12, r: 1.2, o: 0.45 },
  { x: 14, y: 26, r: 1, o: 0.35 },
  { x: 22, y: 9, r: 1.5, o: 0.6 },
  { x: 31, y: 19, r: 1, o: 0.4 },
  { x: 42, y: 11, r: 1.3, o: 0.5 },
  { x: 53, y: 17, r: 1, o: 0.3 },
  { x: 64, y: 8, r: 1.6, o: 0.55 },
  { x: 75, y: 22, r: 1.1, o: 0.42 },
  { x: 84, y: 12, r: 1.4, o: 0.52 },
  { x: 93, y: 27, r: 1, o: 0.38 },
  { x: 11, y: 44, r: 1.2, o: 0.32 },
  { x: 27, y: 38, r: 1, o: 0.28 },
  { x: 72, y: 41, r: 1.1, o: 0.34 },
  { x: 89, y: 46, r: 1.3, o: 0.38 },
];

export const SolutionPillarsCarousel: React.FC<SolutionPillarsCarouselProps> = ({
  isActive = true,
}) => {
  const { lang, copy } = useLanguage();
  const [activeIndex, setActiveIndex] = useState(0);
  const [dragOffsetPx, setDragOffsetPx] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [viewportWidth, setViewportWidth] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth : 1280
  );
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const wheelLockUntilRef = useRef<number>(0);

  const dragStateRef = useRef<{
    active: boolean;
    pointerId: number | null;
    startX: number;
    startY: number;
    startTime: number;
    lockedDirection: 'horizontal' | 'vertical' | null;
  }>({
    active: false,
    pointerId: null,
    startX: 0,
    startY: 0,
    startTime: 0,
    lockedDirection: null,
  });

  const total = SOLUTION_PILLARS.length;
  const activePillar = SOLUTION_PILLARS[activeIndex];
  const activePillarCopy = getPillarCopy(lang, activePillar.id);
  const activeCategoryLabel = getCategoryLabel(lang, activePillar.category);
  const isMobile = viewportWidth < 768;

  useEffect(() => {
    const onResize = () => setViewportWidth(window.innerWidth);
    window.addEventListener('resize', onResize, { passive: true });

    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    setPrefersReducedMotion(mediaQuery.matches);
    const onMotionChange = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches);
    mediaQuery.addEventListener('change', onMotionChange);

    return () => {
      window.removeEventListener('resize', onResize);
      mediaQuery.removeEventListener('change', onMotionChange);
    };
  }, []);

  const goToIndex = useCallback(
    (next: number) => {
      const clamped = Math.max(0, Math.min(total - 1, next));
      setActiveIndex(clamped);
    },
    [total]
  );

  const goPrev = useCallback(() => {
    goToIndex(activeIndex - 1);
  }, [activeIndex, goToIndex]);

  const goNext = useCallback(() => {
    goToIndex(activeIndex + 1);
  }, [activeIndex, goToIndex]);

  useEffect(() => {
    if (!isActive) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }

      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goPrev();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        goNext();
      } else if (e.key === 'Home') {
        e.preventDefault();
        goToIndex(0);
      } else if (e.key === 'End') {
        e.preventDefault();
        goToIndex(total - 1);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isActive, goPrev, goNext, goToIndex, total]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isActive) return;
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    if ((e.target as HTMLElement).closest('button, a')) return;

    dragStateRef.current = {
      active: true,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      startTime: performance.now(),
      lockedDirection: null,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    if (!drag.active || drag.pointerId !== e.pointerId) return;

    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;

    if (!drag.lockedDirection) {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
      if (Math.abs(dy) > Math.abs(dx) * 1.15) {
        drag.lockedDirection = 'vertical';
        drag.active = false;
        setIsDragging(false);
        setDragOffsetPx(0);
        return;
      }
      drag.lockedDirection = 'horizontal';
      setIsDragging(true);
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Ignore if pointer capture is unsupported
      }
    }

    if (drag.lockedDirection === 'horizontal') {
      const atStartEdge = activeIndex === 0 && dx > 0;
      const atEndEdge = activeIndex === total - 1 && dx < 0;
      const dampedDx = atStartEdge || atEndEdge ? dx * 0.32 : dx;
      setDragOffsetPx(dampedDx);
    }
  };

  const finishPointerDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    if (!drag.active || drag.pointerId !== e.pointerId) return;

    const dx = e.clientX - drag.startX;
    const dt = Math.max(16, performance.now() - drag.startTime);
    const velocity = Math.abs(dx) / dt;

    if (drag.lockedDirection === 'horizontal') {
      const swipeThreshold = isMobile ? 42 : 58;
      if (dx < -swipeThreshold || (dx < -18 && velocity > 0.35)) {
        goNext();
      } else if (dx > swipeThreshold || (dx > 18 && velocity > 0.35)) {
        goPrev();
      }
    }

    drag.active = false;
    drag.pointerId = null;
    drag.lockedDirection = null;
    setIsDragging(false);
    setDragOffsetPx(0);

    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore release errors
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (!isActive) return;
    const now = performance.now();
    if (now < wheelLockUntilRef.current) return;

    const absX = Math.abs(e.deltaX);
    const absY = Math.abs(e.deltaY);

    if (absX > absY && absX > 22) {
      wheelLockUntilRef.current = now + 380;
      if (e.deltaX > 0) goNext();
      else goPrev();
      return;
    }

    const scrollableBody = (e.target as HTMLElement).closest('.pillar-scroll-body');
    if (scrollableBody) {
      const hasVerticalOverflow = scrollableBody.scrollHeight > scrollableBody.clientHeight + 2;
      if (hasVerticalOverflow) {
        const atBottom =
          scrollableBody.scrollTop + scrollableBody.clientHeight >=
          scrollableBody.scrollHeight - 2;
        if (!atBottom && e.deltaY > 0) return;
        if (scrollableBody.scrollTop > 2 && e.deltaY < 0) return;
      }
    }

    const maxScroll = Math.max(
      0,
      document.documentElement.scrollHeight - window.innerHeight
    );
    const atPageBottom = window.scrollY >= maxScroll - 3;

    if (atPageBottom && e.deltaY > 28 && activeIndex < total - 1) {
      wheelLockUntilRef.current = now + 420;
      goNext();
    }
  };

  const dragRatio = useMemo(() => {
    const basis = isMobile ? 280 : 420;
    return Math.max(-0.95, Math.min(0.95, dragOffsetPx / basis));
  }, [dragOffsetPx, isMobile]);

  const computePillarStyle = (index: number): React.CSSProperties => {
    const rawOffset = index - activeIndex + dragRatio;
    const absOffset = Math.abs(rawOffset);

    if (absOffset > 2.65) {
      return {
        opacity: 0,
        pointerEvents: 'none',
        visibility: 'hidden',
        transform: `translate3d(${rawOffset > 0 ? 120 : -120}%, 0, -450px) scale(0.6)`,
      };
    }

    if (prefersReducedMotion) {
      const opacity = absOffset < 0.5 ? 1 : absOffset < 1.5 ? 0.38 : 0;
      const translateX = rawOffset * (isMobile ? 92 : 76);
      return {
        transform: `translate3d(${translateX}%, 0, 0) scale(${absOffset < 0.5 ? 1 : 0.88})`,
        opacity,
        zIndex: Math.round(30 - absOffset * 10),
        pointerEvents: !isActive || absOffset > 1.5 ? 'none' : 'auto',
      };
    }

    const spreadFactor = isMobile ? 84 : 74;
    const translateX = rawOffset * spreadFactor;
    const translateZ = -Math.pow(absOffset, 1.08) * (isMobile ? 165 : 215);
    const rotateY = Math.max(-44, Math.min(44, -rawOffset * (isMobile ? 24 : 26)));
    const scale = Math.max(0.68, 1 - absOffset * 0.13);
    const opacity = Math.max(0, 1 - absOffset * (isMobile ? 0.56 : 0.42));

    return {
      transform: `translate3d(${translateX}%, 0, ${translateZ.toFixed(1)}px) rotateY(${rotateY.toFixed(2)}deg) scale(${scale.toFixed(3)})`,
      opacity: Number(opacity.toFixed(3)),
      zIndex: Math.round(30 - absOffset * 10),
      pointerEvents: !isActive || absOffset > 1.65 ? 'none' : 'auto',
    };
  };

  return (
    <div
      ref={stageRef}
      onWheel={handleWheel}
      data-testid="solution-pillars-carousel"
      data-active-pillar={activePillar.id}
      className={`relative w-full h-full flex flex-col justify-between overflow-hidden select-none font-sans-body ${
        isActive ? 'pointer-events-auto' : 'pointer-events-none'
      }`}
      style={{
        background:
          'radial-gradient(ellipse 85% 65% at 50% 35%, rgba(14, 29, 52, 0.72) 0%, rgba(7, 11, 20, 0.94) 55%, #04070e 100%)',
        paddingTop: 'max(14px, env(safe-area-inset-top))',
        paddingBottom: 'max(14px, env(safe-area-inset-bottom))',
        paddingLeft: 'max(12px, env(safe-area-inset-left))',
        paddingRight: 'max(12px, env(safe-area-inset-right))',
      }}
    >
      {/* Atmospheric Starfield, Cyan/Gold Horizon Mist & Misty 3D Floor */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        <svg
          className="absolute inset-x-0 top-0 w-full h-[58%] opacity-75"
          viewBox="0 0 100 60"
          preserveAspectRatio="none"
        >
          {STARFIELD_POINTS.map((pt, idx) => (
            <circle
              key={idx}
              cx={pt.x}
              cy={pt.y}
              r={pt.r * 0.14}
              fill={idx % 3 === 0 ? '#E5C16C' : '#9BF7FF'}
              opacity={pt.o}
            />
          ))}
        </svg>

        <div
          className="absolute left-1/2 top-[46%] -translate-x-1/2 -translate-y-1/2 w-[min(92vw,860px)] h-[min(58vh,460px)] rounded-full"
          style={{
            background:
              'radial-gradient(ellipse at center, rgba(34, 243, 255, 0.12) 0%, rgba(200, 158, 76, 0.08) 42%, transparent 72%)',
          }}
        />

        <div
          className="absolute inset-x-0 bottom-0 h-[34vh]"
          style={{
            background:
              'linear-gradient(180deg, transparent 0%, rgba(7, 11, 20, 0.72) 45%, #04060b 100%)',
          }}
        />
        <div
          className="absolute -left-[20%] -right-[20%] -bottom-[10%] h-[42vh]"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(200, 158, 76, 0.09) 1px, transparent 1px), linear-gradient(to bottom, rgba(34, 243, 255, 0.08) 1px, transparent 1px)',
            backgroundSize: '58px 58px',
            transform: 'perspective(680px) rotateX(70deg)',
            transformOrigin: 'bottom center',
            maskImage:
              'linear-gradient(180deg, transparent 0%, rgba(0,0,0,0.65) 55%, #000 100%)',
            WebkitMaskImage:
              'linear-gradient(180deg, transparent 0%, rgba(0,0,0,0.65) 55%, #000 100%)',
          }}
        />
        <div
          className="absolute left-1/2 bottom-[13vh] -translate-x-1/2 w-[min(78vw,540px)] h-12 rounded-full"
          style={{
            background:
              'radial-gradient(ellipse at center, rgba(34, 243, 255, 0.24) 0%, rgba(229, 193, 108, 0.14) 48%, transparent 75%)',
          }}
        />
      </div>

      {/* Compact Top Architectural Header */}
      <header className="relative z-20 mx-auto w-full max-w-2xl px-3 sm:px-6 pt-12 sm:pt-2 flex flex-col items-center text-center">
        <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5 text-[11px] sm:text-xs font-medium tracking-[0.14em] uppercase text-[#E5C16C]">
          <span>{copy.stage5.architectureLabel}</span>
          <span aria-hidden="true" className="text-[#22f3ff]/60">
            ·
          </span>
          <span className="text-[#94A3B8] tracking-[0.1em]">
            {activePillar.category === 'CREDITS'
              ? copy.stage5.part3
              : activePillar.id <= 4
                ? copy.stage5.part1
                : copy.stage5.part2}
          </span>
        </div>

        <h1
          className="font-display mt-1 text-xl sm:text-2xl md:text-[1.85rem] font-bold tracking-tight text-balance"
          style={{
            background: 'linear-gradient(180deg, #FFFFFF 20%, #E5C16C 95%)',
            WebkitBackgroundClip: 'text',
            backgroundClip: 'text',
            color: 'transparent',
          }}
        >
          {copy.stage5.title}
        </h1>
      </header>

      {/* Main 3D Perspective Carousel Track */}
      <div
        className="relative z-20 flex-1 w-full flex items-center justify-center my-1 sm:my-2"
        style={{ touchAction: 'pan-y' }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishPointerDrag}
        onPointerCancel={finishPointerDrag}
        role="region"
        aria-roledescription="carousel"
        aria-label={copy.stage5.carouselAria}
      >
        <button
          type="button"
          onClick={goPrev}
          disabled={activeIndex === 0}
          aria-label={copy.stage5.prevPillarAria}
          className="hidden md:flex absolute left-4 lg:left-8 z-40 w-11 h-11 items-center justify-center rounded-full border border-[#C89E4C]/45 bg-[#070b14]/85 text-[#E5C16C] backdrop-blur-md transition-all duration-150 hover:border-[#22f3ff] hover:text-white hover:shadow-[0_0_20px_rgba(34,243,255,0.28)] active:scale-95 disabled:opacity-30 disabled:pointer-events-none focus-visible:outline-2 focus-visible:outline-[#22f3ff] focus-visible:outline-offset-2 cursor-pointer"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>

        <div
          className="relative w-full h-full flex items-center justify-center"
          style={{
            perspective: '1400px',
            perspectiveOrigin: '50% 48%',
          }}
        >
          <div
            className="relative flex items-center justify-center w-[88vw] max-w-[390px] sm:max-w-[460px] md:w-[54vw] md:max-w-[600px] h-[clamp(320px,54dvh,455px)]"
            style={{ transformStyle: 'preserve-3d' }}
          >
            {SOLUTION_PILLARS.map((pillar, index) => {
              const isCenter = index === activeIndex;
              const style = computePillarStyle(index);

              return (
                <MonolithPillarCard
                  key={pillar.id}
                  pillar={pillar}
                  lang={lang}
                  copy={copy}
                  isCenter={isCenter}
                  isDragging={isDragging}
                  style={style}
                  onSelect={() => {
                    if (!isCenter) goToIndex(index);
                  }}
                />
              );
            })}
          </div>
        </div>

        <button
          type="button"
          onClick={goNext}
          disabled={activeIndex === total - 1}
          aria-label={copy.stage5.nextPillarAria}
          className="hidden md:flex absolute right-4 lg:right-8 z-40 w-11 h-11 items-center justify-center rounded-full border border-[#C89E4C]/45 bg-[#070b14]/85 text-[#E5C16C] backdrop-blur-md transition-all duration-150 hover:border-[#22f3ff] hover:text-white hover:shadow-[0_0_20px_rgba(34,243,255,0.28)] active:scale-95 disabled:opacity-30 disabled:pointer-events-none focus-visible:outline-2 focus-visible:outline-[#22f3ff] focus-visible:outline-offset-2 cursor-pointer"
        >
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>

      {/* Anchored Bottom Expanded Headline + Dot Indicator Bar */}
      <footer className="relative z-30 mx-auto w-full max-w-2xl px-2 sm:px-4 flex flex-col items-center gap-2.5 sm:gap-3">
        <div className="w-full flex items-center justify-between gap-2 rounded-xl border border-[#C89E4C]/30 bg-[#070b14]/80 px-3 sm:px-4 py-2 backdrop-blur-md shadow-[0_10px_28px_rgba(0,0,0,0.55)]">
          <button
            type="button"
            onClick={goPrev}
            disabled={activeIndex === 0}
            aria-label={copy.stage5.prevPillarAria}
            className="md:hidden flex shrink-0 w-10 h-10 items-center justify-center rounded-lg border border-[#C89E4C]/35 bg-[#0c1424]/80 text-[#E5C16C] active:scale-95 disabled:opacity-30 disabled:pointer-events-none focus-visible:outline-2 focus-visible:outline-[#22f3ff]"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <div className="min-w-0 flex-1 text-center px-1">
            <div className="flex items-center justify-center gap-2 text-[11px] font-medium text-[#E5C16C]">
              <span className="font-mono tabular-nums text-[#22f3ff]">
                {activePillar.cardNumber}
              </span>
              <span aria-hidden="true" className="text-white/25">
                /
              </span>
              <span className="truncate text-[#CBD5E1]">{activeCategoryLabel}</span>
            </div>
            <p className="font-display truncate text-xs sm:text-sm font-semibold text-white mt-0.5 leading-snug">
              {activePillarCopy.heading}
            </p>
          </div>

          <button
            type="button"
            onClick={goNext}
            disabled={activeIndex === total - 1}
            aria-label={copy.stage5.nextPillarAria}
            className="md:hidden flex shrink-0 w-10 h-10 items-center justify-center rounded-lg border border-[#C89E4C]/35 bg-[#0c1424]/80 text-[#E5C16C] active:scale-95 disabled:opacity-30 disabled:pointer-events-none focus-visible:outline-2 focus-visible:outline-[#22f3ff]"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        <nav
          aria-label={copy.stage5.pillarNavAria}
          className="inline-flex items-center justify-center gap-1.5 sm:gap-2 rounded-full border border-[#C89E4C]/28 bg-[#070b14]/85 px-3 py-1.5 backdrop-blur-md"
        >
          {SOLUTION_PILLARS.map((pillar, index) => {
            const selected = index === activeIndex;
            const isPartTwo = pillar.id >= 5 && pillar.id <= 9;
            const isCredits = pillar.category === 'CREDITS';
            const pillarHeading = getPillarCopy(lang, pillar.id).heading;
            return (
              <button
                key={pillar.id}
                type="button"
                onClick={() => goToIndex(index)}
                aria-label={formatTemplate(copy.stage5.goToPillarTemplate, {
                  id: pillar.id,
                  heading: pillarHeading,
                })}
                aria-current={selected ? 'step' : undefined}
                className="group relative flex items-center justify-center min-w-[22px] min-h-[28px] sm:min-w-[24px] cursor-pointer focus-visible:outline-2 focus-visible:outline-[#22f3ff] focus-visible:outline-offset-2 rounded-full"
              >
                <span
                  className={`block h-2 rounded-full transition-all duration-200 ${
                    selected
                      ? 'w-7 sm:w-8 bg-gradient-to-r from-[#22f3ff] to-[#E5C16C] shadow-[0_0_12px_rgba(34,243,255,0.65)]'
                      : isCredits
                        ? 'w-2 bg-white/55 group-hover:bg-[#E5C16C]'
                        : isPartTwo
                          ? 'w-2 bg-[#C89E4C]/45 group-hover:bg-[#E5C16C]/85'
                          : 'w-2 bg-[#22f3ff]/35 group-hover:bg-[#22f3ff]/80'
                  }`}
                />
              </button>
            );
          })}
        </nav>

        <p className="hidden sm:block text-[11px] tracking-wide text-[#94A3B8]/80 text-center">
          {formatTemplate(copy.stage5.footerHintTemplate, { total })}
        </p>
      </footer>
    </div>
  );
};

interface MonolithPillarCardProps {
  pillar: SolutionPillar;
  lang: SupportedLang;
  copy: TranslationBundle;
  isCenter: boolean;
  isDragging: boolean;
  style: React.CSSProperties;
  onSelect: () => void;
}

const MonolithPillarCard: React.FC<MonolithPillarCardProps> = ({
  pillar,
  lang,
  copy,
  isCenter,
  isDragging,
  style,
  onSelect,
}) => {
  const isAdvantages = pillar.category === 'KEY ADVANTAGES';
  const isCredits = pillar.category === 'CREDITS';
  const pillarCopy = getPillarCopy(lang, pillar.id);
  const categoryLabel = getCategoryLabel(lang, pillar.category);

  return (
    <article
      onClick={!isCenter ? onSelect : undefined}
      aria-hidden={!isCenter}
      style={{
        ...style,
        willChange: 'transform, opacity',
        transition: isDragging
          ? 'none'
          : 'transform 520ms cubic-bezier(0.22, 1, 0.36, 1), opacity 400ms ease',
      }}
      className={`monolith-transition absolute inset-0 flex flex-col rounded-[18px] ${
        isCenter ? 'cursor-grab active:cursor-grabbing' : 'cursor-pointer'
      }`}
    >
      <div
        className="relative flex flex-col w-full h-full rounded-[18px] overflow-hidden"
        style={{
          background:
            'linear-gradient(168deg, rgba(16, 22, 35, 0.96) 0%, rgba(8, 11, 18, 0.98) 54%, rgba(11, 10, 14, 0.99) 100%)',
          border: isCenter
            ? '1px solid rgba(229, 193, 108, 0.72)'
            : '1px solid rgba(200, 158, 76, 0.34)',
          boxShadow: isCenter
            ? '0 28px 65px rgba(0, 0, 0, 0.85), 0 0 38px rgba(34, 243, 255, 0.22), inset 0 1px 0 rgba(229, 193, 108, 0.32)'
            : '0 20px 44px rgba(0, 0, 0, 0.72), inset 0 1px 0 rgba(200, 158, 76, 0.14)',
        }}
      >
        <div
          className="h-[3px] w-full shrink-0"
          style={{
            background: isCenter
              ? 'linear-gradient(90deg, rgba(200,158,76,0.15) 0%, #E5C16C 30%, #22f3ff 50%, #E5C16C 70%, rgba(200,158,76,0.15) 100%)'
              : 'linear-gradient(90deg, transparent 0%, rgba(200,158,76,0.5) 50%, transparent 100%)',
          }}
          aria-hidden="true"
        />

        <div
          className="pointer-events-none absolute inset-y-3 left-0 w-[3px]"
          style={{
            background:
              'linear-gradient(180deg, rgba(229,193,108,0.45) 0%, rgba(34,243,255,0.28) 50%, rgba(200,158,76,0.35) 100%)',
            opacity: isCenter ? 0.75 : 0.35,
          }}
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute inset-y-3 right-0 w-[3px]"
          style={{
            background:
              'linear-gradient(180deg, rgba(229,193,108,0.45) 0%, rgba(34,243,255,0.28) 50%, rgba(200,158,76,0.35) 100%)',
            opacity: isCenter ? 0.75 : 0.35,
          }}
          aria-hidden="true"
        />

        <svg
          className="pointer-events-none absolute inset-0 w-full h-full"
          viewBox="0 0 400 320"
          preserveAspectRatio="none"
          aria-hidden="true"
          style={{ opacity: isCenter ? 0.88 : 0.25 }}
        >
          <path
            d="M 10 40 L 10 14 L 18 7 L 62 7"
            fill="none"
            stroke="#22f3ff"
            strokeWidth="1.2"
          />
          <circle cx="62" cy="7" r="1.8" fill="#22f3ff" />
          <path
            d="M 390 40 L 390 14 L 382 7 L 338 7"
            fill="none"
            stroke="#C89E4C"
            strokeWidth="1.2"
          />
          <circle cx="338" cy="7" r="1.8" fill="#E5C16C" />
          <path
            d="M 10 280 L 10 306 L 18 313 L 72 313"
            fill="none"
            stroke="#C89E4C"
            strokeWidth="1.2"
          />
          <circle cx="72" cy="313" r="1.8" fill="#E5C16C" />
          <path
            d="M 390 280 L 390 306 L 382 313 L 328 313"
            fill="none"
            stroke="#22f3ff"
            strokeWidth="1.2"
          />
          <circle cx="328" cy="313" r="1.8" fill="#22f3ff" />
        </svg>

        <div className="relative z-10 flex flex-col h-full px-5 pt-5 pb-6 sm:px-7 sm:py-6">
          <div className="flex items-center justify-between gap-3 mb-2.5 sm:mb-3 shrink-0">
            <span
              className={`inline-flex items-center px-2.5 py-1 rounded-md text-[10px] sm:text-[11px] font-semibold tracking-[0.12em] uppercase border ${
                isCredits
                  ? 'border-[#22f3ff]/60 bg-[#0d2238]/75 text-[#E5C16C]'
                  : isAdvantages
                    ? 'border-[#E5C16C]/55 bg-[#C89E4C]/12 text-[#F5DFA0]'
                    : 'border-[#22f3ff]/45 bg-[#22f3ff]/10 text-[#8CF7FF]'
              }`}
            >
              {categoryLabel}
            </span>

            <span className="font-mono tabular-nums text-xs sm:text-[13px] font-semibold tracking-wider text-[#E5C16C]">
              {pillar.cardNumber}
            </span>
          </div>

          <h2 className="font-display text-[1.15rem] sm:text-[1.35rem] md:text-[1.48rem] font-bold leading-snug tracking-tight text-white text-balance mb-2.5 sm:mb-3 shrink-0">
            {pillarCopy.heading}
          </h2>

          <div
            className="h-px w-full mb-3 sm:mb-3.5 shrink-0"
            style={{
              background:
                'linear-gradient(90deg, rgba(34,243,255,0.45) 0%, rgba(229,193,108,0.45) 55%, transparent 100%)',
            }}
            aria-hidden="true"
          />

          <div
            className={`pillar-scroll-body flex-1 min-h-0 pr-1.5 ${
              isCenter ? 'overflow-y-auto overscroll-contain' : 'overflow-hidden'
            }`}
            style={{ touchAction: isCenter ? 'pan-y' : 'none' }}
          >
            <p className="text-[14px] sm:text-[15px] md:text-[15.5px] leading-[1.68] text-[#E4E4E7] tracking-[0.008em]">
              {pillarCopy.body}
            </p>

            {pillarCopy.creditsMeta && (
              <dl className="mt-4 pt-3.5 border-t border-[#C89E4C]/25 space-y-2 text-[13px] sm:text-[14px]">
                <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-0.5">
                  <dt className="text-[11px] uppercase tracking-[0.12em] text-[#22f3ff]/90 font-semibold">
                    {copy.stage5.creatorsLabel}
                  </dt>
                  <dd className="font-display font-semibold text-[#F5DFA0]">
                    {pillarCopy.creditsMeta.creators}
                  </dd>
                </div>
                <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-0.5">
                  <dt className="text-[11px] uppercase tracking-[0.12em] text-[#94A3B8] font-medium">
                    {copy.stage5.projectLabel}
                  </dt>
                  <dd className="font-medium text-white">
                    {pillarCopy.creditsMeta.project}
                  </dd>
                </div>
                <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-0.5">
                  <dt className="text-[11px] uppercase tracking-[0.12em] text-[#94A3B8] font-medium">
                    {copy.stage5.showcaseLabel}
                  </dt>
                  <dd className="text-[#CBD5E1]">
                    {pillarCopy.creditsMeta.event}
                  </dd>
                </div>
              </dl>
            )}
          </div>
        </div>

        <div
          className="h-[3px] w-full shrink-0"
          style={{
            background: isCenter
              ? 'linear-gradient(90deg, rgba(200,158,76,0.2) 0%, #C89E4C 45%, #22f3ff 75%, rgba(200,158,76,0.2) 100%)'
              : 'linear-gradient(90deg, transparent 0%, rgba(200,158,76,0.35) 50%, transparent 100%)',
          }}
          aria-hidden="true"
        />
      </div>
    </article>
  );
};

export default SolutionPillarsCarousel;
