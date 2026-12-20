import * as THREE from 'three';

export interface ProceduralTextures {
  floorColorMap: THREE.CanvasTexture;
  floorBumpMap: THREE.CanvasTexture;
  brushedMetalRoughness: THREE.CanvasTexture;
  contactShadowMap: THREE.CanvasTexture;
  pcbMap: THREE.CanvasTexture;
  telemetryCanvas: HTMLCanvasElement;
  telemetryTexture: THREE.CanvasTexture;
  dispose: () => void;
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTextures {
  // 1. Workshop concrete floor albedo + subtle calibration grid
  const floorCanvas = document.createElement('canvas');
  floorCanvas.width = 512;
  floorCanvas.height = 512;
  const fCtx = floorCanvas.getContext('2d')!;
  fCtx.fillStyle = '#151B26';
  fCtx.fillRect(0, 0, 512, 512);

  // Subtle concrete speckle
  for (let i = 0; i < 3200; i += 1) {
    const x = (i * 73) % 512;
    const y = (i * 137) % 512;
    const shade = 22 + (i % 14);
    fCtx.fillStyle = `rgb(${shade}, ${shade + 5}, ${shade + 12})`;
    fCtx.fillRect(x, y, 2, 2);
  }

  // Hairline engineering grid
  fCtx.strokeStyle = 'rgba(148, 163, 184, 0.10)';
  fCtx.lineWidth = 1;
  for (let p = 0; p <= 512; p += 64) {
    fCtx.beginPath();
    fCtx.moveTo(p, 0);
    fCtx.lineTo(p, 512);
    fCtx.stroke();
    fCtx.beginPath();
    fCtx.moveTo(0, p);
    fCtx.lineTo(512, p);
    fCtx.stroke();
  }

  const floorColorMap = new THREE.CanvasTexture(floorCanvas);
  floorColorMap.colorSpace = THREE.SRGBColorSpace;
  floorColorMap.wrapS = THREE.RepeatWrapping;
  floorColorMap.wrapT = THREE.RepeatWrapping;
  floorColorMap.repeat.set(8, 8);
  floorColorMap.anisotropy = maxAnisotropy;

  // 2. Floor bump map (linear space)
  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = 256;
  bumpCanvas.height = 256;
  const bCtx = bumpCanvas.getContext('2d')!;
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1800; i += 1) {
    const x = (i * 53) % 256;
    const y = (i * 97) % 256;
    const v = 108 + (i % 40);
    bCtx.fillStyle = `rgb(${v},${v},${v})`;
    bCtx.fillRect(x, y, 2, 2);
  }
  const floorBumpMap = new THREE.CanvasTexture(bumpCanvas);
  floorBumpMap.wrapS = THREE.RepeatWrapping;
  floorBumpMap.wrapT = THREE.RepeatWrapping;
  floorBumpMap.repeat.set(8, 8);

  // 3. Brushed metal roughness map
  const metalCanvas = document.createElement('canvas');
  metalCanvas.width = 256;
  metalCanvas.height = 256;
  const mCtx = metalCanvas.getContext('2d')!;
  mCtx.fillStyle = '#555555';
  mCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 2) {
    const v = 70 + ((y * 17) % 36);
    mCtx.fillStyle = `rgb(${v},${v},${v})`;
    mCtx.fillRect(0, y, 256, 1);
  }
  const brushedMetalRoughness = new THREE.CanvasTexture(metalCanvas);
  brushedMetalRoughness.wrapS = THREE.RepeatWrapping;
  brushedMetalRoughness.wrapT = THREE.RepeatWrapping;

  // 4. Radial contact shadow disc
  const shadowCanvas = document.createElement('canvas');
  shadowCanvas.width = 128;
  shadowCanvas.height = 128;
  const sCtx = shadowCanvas.getContext('2d')!;
  const grad = sCtx.createRadialGradient(64, 64, 6, 64, 64, 62);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.72)');
  grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.34)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0.0)');
  sCtx.fillStyle = grad;
  sCtx.fillRect(0, 0, 128, 128);
  const contactShadowMap = new THREE.CanvasTexture(shadowCanvas);

  // 5. PCB silkscreen & copper trace texture
  const pcbCanvas = document.createElement('canvas');
  pcbCanvas.width = 512;
  pcbCanvas.height = 512;
  const pCtx = pcbCanvas.getContext('2d')!;
  pCtx.fillStyle = '#0B3B2E';
  pCtx.fillRect(0, 0, 512, 512);
  pCtx.strokeStyle = '#1E7A5F';
  pCtx.lineWidth = 4;
  for (let k = 48; k < 464; k += 48) {
    pCtx.beginPath();
    pCtx.moveTo(40, k);
    pCtx.lineTo(200, k);
    pCtx.lineTo(240, k + 18);
    pCtx.lineTo(470, k + 18);
    pCtx.stroke();
  }
  pCtx.strokeStyle = '#D4AF37';
  pCtx.lineWidth = 3;
  pCtx.strokeRect(18, 18, 476, 476);
  pCtx.fillStyle = '#E2E8F0';
  pCtx.font = 'bold 20px monospace';
  pCtx.fillText('B.A.T.S.H.I.E.L.D. CORE', 36, 56);
  pCtx.font = '14px monospace';
  pCtx.fillStyle = '#94A3B8';
  pCtx.fillText('MULTI-SIGNAL SENSE + 60C FAIL-SAFE', 36, 82);
  const pcbMap = new THREE.CanvasTexture(pcbCanvas);
  pcbMap.colorSpace = THREE.SRGBColorSpace;
  pcbMap.anisotropy = maxAnisotropy;

  // 6. Dynamic Desktop Telemetry Monitor Texture
  const telemetryCanvas = document.createElement('canvas');
  telemetryCanvas.width = 512;
  telemetryCanvas.height = 320;
  const telemetryTexture = new THREE.CanvasTexture(telemetryCanvas);
  telemetryTexture.colorSpace = THREE.SRGBColorSpace;
  telemetryTexture.anisotropy = maxAnisotropy;

  return {
    floorColorMap,
    floorBumpMap,
    brushedMetalRoughness,
    contactShadowMap,
    pcbMap,
    telemetryCanvas,
    telemetryTexture,
    dispose: () => {
      floorColorMap.dispose();
      floorBumpMap.dispose();
      brushedMetalRoughness.dispose();
      contactShadowMap.dispose();
      pcbMap.dispose();
      telemetryTexture.dispose();
    },
  };
}

export function drawTelemetryScreen(
  canvas: HTMLCanvasElement,
  texture: THREE.CanvasTexture,
  data: {
    batteryTempC: number;
    chargeCurrentA: number;
    relayClosed: boolean;
    bimetallicClosed: boolean;
    statusLabel: string;
    safetyTier: string;
  },
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.fillStyle = '#070B12';
  ctx.fillRect(0, 0, 512, 320);

  // Header strip
  const isAlert = data.safetyTier === 'ACTIVE_CUTOFF' || data.safetyTier === 'THERMAL_FAILSAFE';
  const accent = isAlert ? '#EF4444' : data.safetyTier === 'EARLY_WARNING' ? '#F59E0B' : '#10B981';

  ctx.fillStyle = '#0F172A';
  ctx.fillRect(16, 16, 480, 48);
  ctx.fillStyle = accent;
  ctx.fillRect(16, 16, 8, 48);

  ctx.fillStyle = '#F8FAFC';
  ctx.font = 'bold 20px monospace';
  ctx.fillText('DESKTOP TELEMETRY VIEW', 36, 46);

  // Status banner
  ctx.fillStyle = '#111827';
  ctx.fillRect(16, 80, 480, 54);
  ctx.fillStyle = accent;
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText(data.statusLabel.toUpperCase(), 32, 114);

  // Metrics grid
  ctx.fillStyle = '#94A3B8';
  ctx.font = '14px monospace';
  ctx.fillText('CELL TEMP', 24, 168);
  ctx.fillText('CHARGE FLOW', 190, 168);
  ctx.fillText('60C BI-METAL', 360, 168);

  ctx.fillStyle = data.batteryTempC >= 60 ? '#FCA5A5' : '#F8FAFC';
  ctx.font = 'bold 28px monospace';
  ctx.fillText(`${data.batteryTempC.toFixed(1)} C`, 24, 204);

  ctx.fillStyle = data.chargeCurrentA > 0 ? '#38BDF8' : '#94A3B8';
  ctx.fillText(`${data.chargeCurrentA.toFixed(1)} A`, 190, 204);

  ctx.fillStyle = data.bimetallicClosed ? '#34D399' : '#F87171';
  ctx.fillText(data.bimetallicClosed ? 'CLOSED' : 'TRIPPED', 360, 204);

  // Footer privacy notice
  ctx.fillStyle = '#1E293B';
  ctx.fillRect(16, 244, 480, 56);
  ctx.fillStyle = '#CBD5E1';
  ctx.font = '15px monospace';
  ctx.fillText(
    `RELAY: ${data.relayClosed ? 'ENGAGED' : 'CUTOFF'}  |  THRESHOLDS: PRIVATE`,
    32,
    278,
  );

  texture.needsUpdate = true;
}
