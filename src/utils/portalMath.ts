export type PortalPhase = 'stage3' | 'power-up' | 'split' | 'pull-through' | 'stage-ready';

export interface PortalState {
  progress: number;
  phase: PortalPhase;
  stage3CameraBlend: number;
  stage3Interactive: boolean;
  stage3HudOpacity: number;
  portalLayerOpacity: number;
  portalEngaged: boolean;
  powerLevel: number;
  laserIntensity: number;
  laserSweep: number;
  splitOffsetX: number;
  splitRotateY: number;
  portalRingOpacity: number;
  portalRingScale: number;
  tunnelOpacity: number;
  cameraZoom: number;
  shieldOpacity: number;
  introUiOpacity: number;
  stageOpacity: number;
  stageScale: number;
  isStageComplete: boolean;
}

export function clamp01(v: number): number {
  if (!Number.isFinite(v)) return 0;
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

export function remap(v: number, min: number, max: number): number {
  return max === min ? 0 : clamp01((v - min) / (max - min));
}

export function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - clamp01(t), 3);
}

export function easeInCubic(t: number): number {
  const x = clamp01(t);
  return x * x * x;
}

export function easeInOutCubic(t: number): number {
  const x = clamp01(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

export function computePortalState(rawProgress: number): PortalState {
  const p = clamp01(rawProgress);

  let phase: PortalPhase = 'stage3';
  if (p >= 0.86) phase = 'stage-ready';
  else if (p >= 0.62) phase = 'pull-through';
  else if (p >= 0.34) phase = 'split';
  else if (p >= 0.16) phase = 'power-up';

  // Stage 3 -> B.A.T.S.H.I.E.L.D. Core camera focus & seamless layer handoff (0.00 -> 0.18)
  const stage3CameraBlend = easeInOutCubic(remap(p, 0.0, 0.16));
  const stage3Interactive = p < 0.04;
  const stage3HudOpacity = 1 - easeOutCubic(remap(p, 0.02, 0.11));
  const portalLayerOpacity = easeOutCubic(remap(p, 0.06, 0.18));
  const portalEngaged = p >= 0.06;

  // Power-up & Intro UI fade (0.16 -> 0.34)
  const powerT = easeOutCubic(remap(p, 0.16, 0.34));
  const powerLevel = 0.25 + 0.75 * powerT;
  const introUiOpacity = 1 - easeOutCubic(remap(p, 0.32, 0.44));

  // Center cyan seam laser & outward horizontal/3D split (0.30 -> 0.62)
  const splitEase = easeInOutCubic(remap(p, 0.34, 0.62));
  const laserIn = easeOutCubic(remap(p, 0.30, 0.40));
  const laserOut = 1 - easeOutCubic(remap(p, 0.56, 0.70));
  const laserSweep = easeOutCubic(remap(p, 0.30, 0.38));
  const laserIntensity = laserIn * laserOut;

  const splitOffsetX = splitEase * 36;
  const splitRotateY = splitEase * 32;

  // Glowing portal rings & tunnel expansion (0.36 -> 0.90)
  const portalIn = easeOutCubic(remap(p, 0.36, 0.58));
  const portalRingOpacity = portalIn * (1 - easeInCubic(remap(p, 0.78, 0.90)));
  const portalRingScale = 0.45 + 0.55 * portalIn + easeInCubic(remap(p, 0.62, 0.88)) * 4.2;
  const tunnelOpacity =
    easeOutCubic(remap(p, 0.40, 0.62)) * (1 - easeOutCubic(remap(p, 0.82, 0.93)));

  // Camera pull-through & shield exit (0.62 -> 0.88)
  const zoomEase = easeInCubic(remap(p, 0.62, 0.88));
  const cameraZoom = 1 + 5 * zoomEase;
  const shieldOpacity = 1 - easeInOutCubic(remap(p, 0.70, 0.88));

  // Solution Pillars 3D monolith reveal (0.86 -> 1.00)
  const stageT = easeOutCubic(remap(p, 0.86, 1.0));
  const stageOpacity = stageT;
  const stageScale = 0.95 + 0.05 * stageT;

  return {
    progress: p,
    phase,
    stage3CameraBlend,
    stage3Interactive,
    stage3HudOpacity,
    portalLayerOpacity,
    portalEngaged,
    powerLevel,
    laserIntensity,
    laserSweep,
    splitOffsetX,
    splitRotateY,
    portalRingOpacity,
    portalRingScale,
    tunnelOpacity,
    cameraZoom,
    shieldOpacity,
    introUiOpacity,
    stageOpacity,
    stageScale,
    isStageComplete: p >= 0.89,
  };
}
