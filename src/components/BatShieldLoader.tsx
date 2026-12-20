import { useEffect, useState } from 'react';
import { useLanguage } from '../context/LanguageContext';

export interface BatShieldLoaderProps {
  ready: boolean;
  progress: number;
}

const TOTAL_SEGMENTS = 12;
const RADIUS = 88;
const CENTER = 110;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
const GAP_DEG = 7;
const SEGMENT_DEG = 360 / TOTAL_SEGMENTS - GAP_DEG;
const SEGMENT_ARC = (SEGMENT_DEG / 360) * CIRCUMFERENCE;
const STEP_ARC = (360 / TOTAL_SEGMENTS / 360) * CIRCUMFERENCE;

export function BatShieldLoader({ ready, progress }: BatShieldLoaderProps) {
  const { copy } = useLanguage();
  const [exiting, setExiting] = useState(false);
  const [mounted, setMounted] = useState(true);
  const [pulseStep, setPulseStep] = useState(0);

  // Subtle ambient arc advance so progress always feels alive indirectly even during slow decode
  useEffect(() => {
    if (ready) return;
    const prefersReducedMotion =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    const intervalId = window.setInterval(() => {
      setPulseStep((prev) => (prev + 1) % TOTAL_SEGMENTS);
    }, 240);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [ready]);

  useEffect(() => {
    if (!ready) {
      setExiting(false);
      setMounted(true);
      return;
    }

    setExiting(true);
    const fadeTimerId = window.setTimeout(() => {
      setMounted(false);
    }, 620);

    return () => {
      window.clearTimeout(fadeTimerId);
    };
  }, [ready]);

  if (!mounted) return null;

  // Indirectly map Stage 1 asset readiness (0..1) into lit arc segments without raw numbers
  const clamped = Math.max(0, Math.min(1, progress));
  const filledCount = ready ? TOTAL_SEGMENTS : Math.max(1, Math.round(clamped * TOTAL_SEGMENTS));

  return (
    <div
      id="batshield-loader"
      data-testid="batshield-loader"
      data-loader-state={exiting ? 'ready' : 'loading'}
      role="status"
      aria-live="polite"
      aria-label={copy.loaderAria}
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#04070e] select-none transition-opacity duration-[580ms] ease-[cubic-bezier(0.16,1,0.3,1)] ${
        exiting ? 'opacity-0 pointer-events-none' : 'opacity-100 pointer-events-auto'
      }`}
    >
      {/* Subtle radial atmosphere matching the Stages 1-5 obsidian, brushed-gold, and cyan palette */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_46%,rgba(34,243,255,0.08)_0%,rgba(200,158,76,0.05)_28%,rgba(4,7,14,0)_62%)]"
      />

      {/* Techkriti-inspired rotating geometric emblem/reticle and segmented arc ring */}
      <div className="relative w-[220px] h-[220px] sm:w-[244px] sm:h-[244px] flex items-center justify-center">
        {/* Outer rotating precision crosshair reticle */}
        <svg
          viewBox="0 0 220 220"
          aria-hidden="true"
          className="absolute inset-0 w-full h-full loader-reticle-spin"
        >
          <circle
            cx={CENTER}
            cy={CENTER}
            r="102"
            fill="none"
            stroke="rgba(200,158,76,0.2)"
            strokeWidth="1"
            strokeDasharray="6 10"
          />
          {[0, 90, 180, 270].map((deg) => (
            <line
              key={deg}
              x1={CENTER}
              y1="2"
              x2={CENTER}
              y2="13"
              stroke="rgba(34,243,255,0.75)"
              strokeWidth="1.6"
              strokeLinecap="round"
              transform={`rotate(${deg} ${CENTER} ${CENTER})`}
            />
          ))}
        </svg>

        {/* Segmented arc ring that subtly fills as Stage 1 textures finish decoding */}
        <svg
          viewBox="0 0 220 220"
          aria-hidden="true"
          className="absolute inset-0 w-full h-full -rotate-90"
        >
          {Array.from({ length: TOTAL_SEGMENTS }).map((_, i) => {
            const isFilled = i < filledCount;
            const isLeadingPulse = !ready && i === pulseStep;
            const dashOffset = -i * STEP_ARC;
            const strokeColor = isFilled
              ? i % 2 === 0
                ? '#22f3ff'
                : '#E5C16C'
              : isLeadingPulse
                ? 'rgba(34,243,255,0.42)'
                : 'rgba(148,163,184,0.16)';

            return (
              <circle
                key={i}
                cx={CENTER}
                cy={CENTER}
                r={RADIUS}
                fill="none"
                stroke={strokeColor}
                strokeWidth={isFilled ? '3.4' : '2.2'}
                strokeLinecap="round"
                strokeDasharray={`${SEGMENT_ARC.toFixed(2)} ${(CIRCUMFERENCE - SEGMENT_ARC).toFixed(2)}`}
                strokeDashoffset={dashOffset.toFixed(2)}
                className="transition-[stroke,stroke-width] duration-300 ease-out"
              />
            );
          })}
        </svg>

        {/* Counter-rotating hexagonal geometric inner frame */}
        <svg
          viewBox="0 0 220 220"
          aria-hidden="true"
          className="absolute inset-0 w-full h-full loader-reticle-spin-reverse"
        >
          <polygon
            points="110,48 164,79 164,141 110,172 56,141 56,79"
            fill="none"
            stroke="rgba(229,193,108,0.42)"
            strokeWidth="1.2"
          />
          <polygon
            points="110,60 153,85 153,135 110,160 67,135 67,85"
            fill="none"
            stroke="rgba(34,243,255,0.28)"
            strokeWidth="1"
            strokeDasharray="10 6"
          />
        </svg>

        {/* Central static geometric shield emblem */}
        <svg
          viewBox="0 0 64 72"
          aria-hidden="true"
          className="relative w-12 h-14 drop-shadow-[0_0_16px_rgba(34,243,255,0.35)]"
        >
          <defs>
            <linearGradient id="loaderGoldStroke" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#F5DFA0" />
              <stop offset="55%" stopColor="#C89E4C" />
              <stop offset="100%" stopColor="#22f3ff" />
            </linearGradient>
          </defs>
          <path
            d="M32 4 L56 14 V34 C56 50 45 61 32 68 C19 61 8 50 8 34 V14 Z"
            fill="rgba(7,12,24,0.92)"
            stroke="url(#loaderGoldStroke)"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path
            d="M32 16 L44 22 V35 C44 44 39 51 32 56 C25 51 20 44 20 35 V22 Z"
            fill="none"
            stroke="rgba(34,243,255,0.55)"
            strokeWidth="1.3"
          />
          <line
            x1="32"
            y1="10"
            x2="32"
            y2="62"
            stroke="rgba(34,243,255,0.72)"
            strokeWidth="1.2"
          />
        </svg>
      </div>

      {/* Brand Wordmark Only — No percentage counters or stopwatch text */}
      <div className="mt-7 flex flex-col items-center">
        <span
          className="font-display text-lg sm:text-xl font-bold tracking-[0.22em]"
          style={{
            background: 'linear-gradient(180deg, #FFFFFF 12%, #E5C16C 68%, #C89E4C 100%)',
            WebkitBackgroundClip: 'text',
            backgroundClip: 'text',
            color: 'transparent',
          }}
        >
          BatShield
        </span>
        <div
          aria-hidden="true"
          className="mt-2 h-[2px] w-12 rounded-full bg-gradient-to-r from-[#C89E4C] via-[#22f3ff] to-[#C89E4C] opacity-80"
        />
      </div>
    </div>
  );
}
