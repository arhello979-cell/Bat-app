export interface PanoramaLayoutMetrics {
  width: number;
  height: number;
  tileW: number;
  tileH: number;
  bandY: number;
  overlap: number;
  panelW: number;
  topFeather: number;
  sceneTopFeather: number;
  bottomFeather: number;
  sceneW: number;
  sceneH: number;
  sceneY: number;
  sceneSideFade: number;
}

export function getInitialFov(width: number, height: number): number {
  return width / Math.max(1, height) < 1 ? 74 : 64;
}

export function isSoftwareRendererString(gpuRenderer: string): boolean {
  return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpuRenderer);
}

export function clampAlphaFadeFraction(
  fadePx: number,
  dimensionPx: number,
  maxFraction = 0.25,
): number {
  if (dimensionPx <= 0 || fadePx <= 0) return 0;
  return Math.min(maxFraction, fadePx / dimensionPx);
}

export function computePanoramaLayoutMetrics(maxTexSize: number): PanoramaLayoutMetrics {
  const width = maxTexSize >= 4096 ? 4096 : 2048;
  const height = width / 2;
  const tileW = width / 4; // 90deg per quadrant
  const tileH = Math.round(tileW * (9 / 16));
  const bandY = Math.round(height * 0.48 - tileH * 0.48);
  const overlap = Math.round(tileW * 0.16);
  const panelW = tileW + overlap * 2;
  const topFeather = Math.round(tileH * 0.14);
  const sceneTopFeather = Math.round(tileH * 0.08);
  const bottomFeather = Math.round(tileH * 0.03);

  const sceneW = Math.round(tileW * 0.94);
  const sceneH = Math.round(sceneW * (9 / 16));
  const sceneY = bandY - Math.round((sceneH - tileH) / 2);
  const sceneSideFade = Math.round(sceneW * 0.11);

  return {
    width,
    height,
    tileW,
    tileH,
    bandY,
    overlap,
    panelW,
    topFeather,
    sceneTopFeather,
    bottomFeather,
    sceneW,
    sceneH,
    sceneY,
    sceneSideFade,
  };
}
