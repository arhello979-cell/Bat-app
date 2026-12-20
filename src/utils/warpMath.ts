export interface StreakColorSpec {
  r: number;
  g: number;
  b: number;
  weight: number;
}

export const WARP_STREAK_PALETTE: readonly StreakColorSpec[] = [
  { r: 34, g: 243, b: 255, weight: 0.42 }, // #22f3ff glowing cyan
  { r: 14, g: 165, b: 164, weight: 0.28 }, // #0ea5a4 electric teal
  { r: 125, g: 211, b: 252, weight: 0.2 }, // #7dd3fc ice blue
  { r: 56, g: 189, b: 248, weight: 0.1 }, // #38bdf8 deep sky cyan
] as const;

export function clampWarp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function smoothstepWarp(edge0: number, edge1: number, x: number): number {
  const t = clampWarp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

export function computeWarpSpeed(progress: number): number {
  const p = clampWarp(progress, 0, 1);
  const baseCruise = 0.88;
  const accelRamp = smoothstepWarp(0.0, 0.35, p);
  const settleCruise = smoothstepWarp(0.45, 0.9, p);
  return baseCruise + accelRamp * 1.12 - settleCruise * 0.45;
}

export function computeTrackScrollProgress(
  trackTop: number,
  trackHeight: number,
  viewportHeight: number,
): number {
  const scrollable = Math.max(1, trackHeight - viewportHeight);
  return clampWarp(-trackTop / scrollable, 0, 1);
}

export function pickStreakColorIndex(roll: number): number {
  let acc = 0;
  for (let i = 0; i < WARP_STREAK_PALETTE.length; i += 1) {
    acc += WARP_STREAK_PALETTE[i].weight;
    if (roll <= acc) return i;
  }
  return 0;
}
