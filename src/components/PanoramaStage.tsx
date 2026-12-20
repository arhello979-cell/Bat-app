import { useEffect, useRef, useState, type MutableRefObject } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  RotateCcw,
  ChevronDown,
  ChevronUp,
  SlidersHorizontal,
  Sparkles,
  ExternalLink,
  X,
} from 'lucide-react';
import {
  CORE_ALIGN_FOV_DEG,
  CORE_ALIGN_LAT_DEG,
  CORE_ALIGN_LON_DEG,
  isCoreAligned,
} from '../utils/handoffGuard';
import { useLanguage } from '../context/LanguageContext';
import { getHotspotCopy, getPresetLabel } from '../i18n/translations';

export interface PanoramaStageProps {
  embedded?: boolean;
  portalBlendRef?: MutableRefObject<number>;
  portalPausedRef?: MutableRefObject<boolean>;
  handoffAlignActiveRef?: MutableRefObject<boolean>;
  coreAlignedRef?: MutableRefObject<boolean>;
  handoffLocked?: boolean;
  portalInteractive?: boolean;
  portalRenderActive?: boolean;
  onEnterPortal?: () => void;
}

interface ViewPreset {
  id: string;
  label: string;
  lon: number;
  lat: number;
  fov: number;
}

interface Hotspot3D {
  id: string;
  title: string;
  subtitle: string;
  detail: string;
  problemSummary?: string;
  incidentSummary?: string;
  decisions?: string[];
  sourceUrl?: string;
  sourceLabel?: string;
  lon: number;
  lat: number;
  fov: number;
  tone: 'amber' | 'rose' | 'cyan';
}

const SCENE_TECHFEST_COMBINED = '/src/assets/images/batshield_techfest_banner_updated_1797402606216.jpg';
const SCENE_TOTO_BLAST = '/assets/aistudio/Delhi_battey_blast__ToTo__9c68eb51.webp';
const SCENE_TOTO_RAGHUBIR = '/assets/aistudio/image_95cb6294.png';
const SCENE_TOTO_RUNNING = '/src/assets/images/toto_running_blast_3d_1797404573741.jpg';
const SCENE_INVERTER_BLAST = '/assets/aistudio/Gemini_generated_inverter_battery_blast_image_887b497e.png';
const SCENE_SHIELD_WIDE = '/assets/aistudio/Screenshot_2026-12-17_115013_3426d038.png';

const CORE_DEFAULT_VIEW: ViewPreset = {
  id: 'shield',
  label: '6. B.A.T.S.H.I.E.L.D.',
  lon: 300,
  lat: 0,
  fov: 50,
};
const CORE_DWELL_MS = 2200;
const AUTO_ROTATE_DEG_PER_SEC = 6.6;

const VIEW_PRESETS: ViewPreset[] = [
  { id: 'techfest', label: '1. Techfest Hall', lon: 0, lat: 0, fov: 50 },
  { id: 'toto', label: '2. Toto Hazard', lon: 60, lat: 0, fov: 50 },
  { id: 'toto-raghubir', label: '3. ToTo Battery Blast', lon: 120, lat: 0, fov: 50 },
  { id: 'toto-running', label: '4. ToTo Battery Blast While Running', lon: 180, lat: 0, fov: 50 },
  { id: 'inverter', label: '5. Inverter Blast', lon: 240, lat: 2, fov: 52 },
  CORE_DEFAULT_VIEW,
  { id: 'sky', label: '7. Techfest Sky', lon: 330, lat: 25, fov: 82 },
];

const HOTSPOTS_3D: Hotspot3D[] = [
  {
    id: 'hs-techfest-hall',
    title: 'Science & Techfest 2026–27',
    subtitle: 'Combined Exhibition Showcase',
    detail:
      'Unified Techfest pavilion bringing together real-world Toto & Inverter battery hazards alongside the non-invasive B.A.T.S.H.I.E.L.D. protective dome.',
    lon: 0,
    lat: 12,
    fov: 50,
    tone: 'cyan',
  },
  {
    id: 'hs-toto-risk',
    title: 'Toto Battery Blast',
    subtitle: 'E-Rickshaw Charging Fire Risk',
    detail:
      'Unregulated e-rickshaw charging setups often rely on cheap lead-acid batteries, poor-tolerance chargers, and loose wiring without internal protection.',
    problemSummary:
      'Unregulated e-rickshaw charging setups often rely on cheap lead-acid batteries, poor-tolerance chargers, and loose wiring without internal protection, creating severe overnight overheating, gas buildup, and short-circuit fire hazards. B.A.T.S.H.I.E.L.D. solves this with an external, non-invasive multi-sensor layer that detects early thermal, gas, and electrical anomalies, triggers immediate warnings, and automatically cuts off charging power before catastrophic fires erupt.',
    incidentSummary:
      'A 4 am short-circuit fire at an illegal, unventilated Vishwas Nagar e-rickshaw charging unit in East Delhi killed four sleeping drivers and injured two, fueled by wet lead-acid batteries and dangling wires.',
    decisions: [
      'Separate sleeping quarters from battery charging bays and enforce cross-ventilation.',
      'Eliminate dangling wires and substandard chargers; use properly rated breakers and insulated terminals.',
      'Deploy B.A.T.S.H.I.E.L.D. external thermal, gas, and electrical anomaly monitoring with automatic overnight cutoff.',
    ],
    sourceUrl:
      'https://indianexpress.com/article/cities/delhi/4-e-rickshaw-drivers-die-fire-charging-unit-vishwas-nagar-area-of-east-delhis-shahdara-10984178/',
    sourceLabel: 'The Indian Express Report',
    lon: 60,
    lat: 12,
    fov: 50,
    tone: 'rose',
  },
  {
    id: 'hs-toto-raghubir',
    title: 'ToTo Battery Blast',
    subtitle: 'Raghubir Nagar Residential Fire Risk',
    detail:
      'Charging e-rickshaw batteries inside residential or storage spaces in crowded neighborhoods creates severe fire and blast hazards when thermal buildup or electrical faults go unmonitored.',
    problemSummary:
      'Charging e-rickshaw batteries inside residential or storage spaces in crowded neighborhoods creates severe fire and blast hazards when thermal buildup or electrical faults go unmonitored. B.A.T.S.H.I.E.L.D. addresses this with a non-invasive external safety layer that detects early warning signs, triggers alerts, and cuts charging power before a battery explodes.',
    incidentSummary:
      "An early-morning e-rickshaw battery explosion in West Delhi's Raghubir Nagar sparked a building fire that killed a 17-year-old and a 38-year-old man, highlighting unsafe residential charging risks.",
    decisions: [
      'Prohibit overnight e-rickshaw battery charging inside enclosed residential hallways, stairwells, or ground-floor living rooms.',
      'Use dedicated outdoor or fire-isolated ventilated charging zones equipped with MCB/RCCB surge protection.',
      'Install B.A.T.S.H.I.E.L.D. non-invasive thermal, gas, and electrical cutoff monitoring to halt charging before blast escalation.',
    ],
    sourceUrl:
      'https://www.newindianexpress.com/cities/delhi/2026/Aug/18/e-rickshaw-battery-blast-kills-two-in-west-delhi-raises-safety-concerns',
    sourceLabel: 'The New Indian Express Report',
    lon: 120,
    lat: 12,
    fov: 50,
    tone: 'rose',
  },
  {
    id: 'hs-toto-running',
    title: 'ToTo Battery Blast While Running',
    subtitle: 'In-Motion Multi-Battery Fault Risk',
    detail:
      'Unmonitored multi-battery packs in e-rickshaws can suffer sudden internal faults, thermal buildup, or gas accumulation during operation without prior warning to the driver.',
    problemSummary:
      'Unmonitored multi-battery packs in e-rickshaws can suffer sudden internal faults, thermal buildup, or gas accumulation during operation without prior warning to the driver. B.A.T.S.H.I.E.L.D. provides non-invasive external observation, early danger alerts, and automatic protection to detect abnormal battery behavior before a catastrophic blast occurs.',
    incidentSummary:
      'A moving e-rickshaw exploded in English Bazar, Malda, killing its 26-year-old driver, with preliminary findings pointing to two of its four batteries exploding.',
    decisions: [
      'Continuously monitor all four battery modules during live driving for sudden thermal spikes, swelling pressure, or hydrogen gas venting.',
      'Never mix old, damaged, or mismatched batteries in a series bank, and check under-seat vents for trapped gas.',
      'Equip the e-rickshaw with B.A.T.S.H.I.E.L.D. real-time driver alerts and an automatic high-current disconnect to stop power flow before an explosion.',
    ],
    sourceUrl:
      'https://timesofindia.indiatimes.com/city/kolkata/explosion-in-e-rickshaw-kills-driver-in-west-bengals-malda/articleshow/76748853.cms',
    sourceLabel: 'The Times of India Report',
    lon: 180,
    lat: 12,
    fov: 50,
    tone: 'rose',
  },
  {
    id: 'hs-inverter-risk',
    title: 'Inverter Battery Blast',
    subtitle: 'Indoor Fire & Explosion Risk',
    detail:
      'Home inverters and batteries face deadly fire and explosion risks from poor maintenance, overloading, low water levels, faulty wiring, and poor ventilation.',
    problemSummary:
      'Home inverters and batteries face deadly fire and explosion risks from poor maintenance, overloading, low water levels, faulty wiring, and poor ventilation. Because household batteries often lack continuous external safety oversight, overheating and gas buildup can escalate unnoticed. B.A.T.S.H.I.E.L.D. addresses this gap with non-invasive multi-parameter monitoring, early warnings, automatic cutoff protection, and a companion health dashboard.',
    incidentSummary:
      'An early-morning inverter and battery explosion in Delhi sparked a house fire—linked to poor maintenance, overloading, and wiring/ventilation lapses—trapping a family of four in heavy smoke with fatal results.',
    decisions: [
      'Install inverter and battery units in well-ventilated spaces away from bedrooms and exits.',
      'Maintain distilled water levels, inspect wiring joints, and avoid circuit overloading.',
      'Add continuous external thermal, hydrogen gas, and automatic cutoff protection.',
    ],
    sourceUrl:
      'https://www.indiatvnews.com/technology/news/4-people-died-in-delhi-due-to-an-inverter-explosion-are-you-also-making-these-mistakes-2024-06-26-938941',
    sourceLabel: 'India TV News Report (June 26, 2024)',
    lon: 240,
    lat: 15,
    fov: 52,
    tone: 'rose',
  },
  {
    id: 'hs-shield-core',
    title: 'B.A.T.S.H.I.E.L.D. Core',
    subtitle: 'RoT dT/dt · MQ-8 · FSR · ESP32 · 60°C Cutoff',
    detail:
      'Non-invasive external protection bridging e-rickshaws and home inverter packs with multi-sensor observation and an independent 60°C mechanical fail-safe cutoff.',
    lon: 300,
    lat: 11,
    fov: 50,
    tone: 'amber',
  },
];

function createEmberTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, 'rgba(255, 246, 210, 1)');
    grad.addColorStop(0.28, 'rgba(245, 178, 52, 0.92)');
    grad.addColorStop(0.65, 'rgba(217, 119, 6, 0.35)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Generates an expansive nocturnal stormy sky dome texture with Techfest cyan/amber
 * architectural ceiling glow so the 360° environment feels vast and cohesive.
 */
function createStormSkyTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const bg = ctx.createLinearGradient(0, 0, 0, 1024);
    bg.addColorStop(0, '#04070e');
    bg.addColorStop(0.3, '#091220');
    bg.addColorStop(0.48, '#121d30');
    bg.addColorStop(0.55, '#14171f');
    bg.addColorStop(0.7, '#080b12');
    bg.addColorStop(1, '#040508');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 2048, 1024);

    // Soft volumetric storm clouds + subtle cyan/gold Techfest dome reflections
    for (let i = 0; i < 120; i++) {
      const cx = Math.random() * 2048;
      const cy = 90 + Math.random() * 380;
      const r = 80 + Math.random() * 190;
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
      const shade = 14 + Math.floor(Math.random() * 20);
      g.addColorStop(0, `rgba(${shade}, ${shade + 9}, ${shade + 22}, 0.28)`);
      g.addColorStop(1, 'rgba(7, 9, 14, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
    }

    // Techfest cyan & amber architectural ceiling light ribs
    ctx.strokeStyle = 'rgba(34, 211, 238, 0.14)';
    ctx.lineWidth = 2;
    for (let x = 0; x <= 2048; x += 256) {
      ctx.beginPath();
      ctx.moveTo(x, 40);
      ctx.lineTo(x + 128, 430);
      ctx.stroke();
    }

    const glow = ctx.createRadialGradient(1024, 535, 20, 1024, 535, 680);
    glow.addColorStop(0, 'rgba(245, 158, 11, 0.14)');
    glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 250, 2048, 600);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates a dark reflective Techfest stage floor with subtle cyan/amber PCB circuit grid traces.
 */
function createGroundTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#070a11';
    ctx.fillRect(0, 0, 1024, 1024);

    // Architectural floor grid
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.10)';
    ctx.lineWidth = 1;
    const step = 64;
    for (let i = 0; i <= 1024; i += step) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 1024);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(1024, i);
      ctx.stroke();
    }

    // Subtle amber/cyan PCB trace accents
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.14)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(128, 128);
    ctx.lineTo(384, 128);
    ctx.lineTo(448, 192);
    ctx.lineTo(768, 192);
    ctx.moveTo(256, 768);
    ctx.lineTo(512, 768);
    ctx.lineTo(576, 704);
    ctx.lineTo(896, 704);
    ctx.stroke();

    const rad = ctx.createRadialGradient(512, 512, 30, 512, 512, 500);
    rad.addColorStop(0, 'rgba(34, 211, 238, 0.06)');
    rad.addColorStop(0.55, 'rgba(245, 158, 11, 0.04)');
    rad.addColorStop(1, 'rgba(7, 9, 14, 0.92)');
    ctx.fillStyle = rad;
    ctx.fillRect(0, 0, 1024, 1024);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(12, 12);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Builds a feathered high-clarity CanvasTexture for curved 3D vista arcs so the edges
 * dissolve smoothly into the surrounding 3D nocturnal atmosphere with zero hard seams.
 */
function buildFeatheredVistaTexture(
  img: HTMLImageElement,
  maxAniso: number,
  cropTopFrac = 0,
  cropBottomFrac = 1
): { tex: THREE.CanvasTexture; aspect: number } {
  const natW = img.naturalWidth || 1408;
  const natH = img.naturalHeight || 792;
  const sy = Math.max(0, Math.round(natH * cropTopFrac));
  const ey = Math.min(natH, Math.round(natH * cropBottomFrac));
  const srcH = Math.max(2, ey - sy);
  const maxDim = 2048;
  const scale = Math.min(1, maxDim / Math.max(natW, srcH));
  const w = Math.max(2, Math.round(natW * scale));
  const h = Math.max(2, Math.round(srcH * scale));
  const aspect = natW / srcH;

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.drawImage(img, 0, sy, natW, srcH, 0, 0, w, h);

    // Apply soft alpha feather mask along left/right and top/bottom edges
    ctx.globalCompositeOperation = 'destination-in';

    // Horizontal feather
    const hMask = ctx.createLinearGradient(0, 0, w, 0);
    hMask.addColorStop(0, 'rgba(0,0,0,0)');
    hMask.addColorStop(0.08, 'rgba(0,0,0,1)');
    hMask.addColorStop(0.92, 'rgba(0,0,0,1)');
    hMask.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = hMask;
    ctx.fillRect(0, 0, w, h);

    // Vertical feather
    const vMask = ctx.createLinearGradient(0, 0, 0, h);
    vMask.addColorStop(0, 'rgba(0,0,0,0)');
    vMask.addColorStop(0.08, 'rgba(0,0,0,1)');
    vMask.addColorStop(0.92, 'rgba(0,0,0,1)');
    vMask.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = vMask;
    ctx.fillRect(0, 0, w, h);

    ctx.globalCompositeOperation = 'source-over';
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = maxAniso;
  tex.needsUpdate = true;
  return { tex, aspect };
}

function sphericalToCartesian(lonDeg: number, latDeg: number, radius: number, out: THREE.Vector3) {
  const phi = THREE.MathUtils.degToRad(90 - latDeg);
  const theta = THREE.MathUtils.degToRad(lonDeg);
  out.set(
    radius * Math.sin(phi) * Math.cos(theta),
    radius * Math.cos(phi),
    radius * Math.sin(phi) * Math.sin(theta)
  );
  return out;
}

export function PanoramaStage({
  embedded = false,
  portalBlendRef,
  portalPausedRef,
  handoffAlignActiveRef,
  coreAlignedRef,
  handoffLocked = false,
  portalInteractive = true,
  portalRenderActive = true,
  onEnterPortal,
}: PanoramaStageProps = {}) {
  const { lang, copy } = useLanguage();
  const sectionRef = useRef<HTMLElement | null>(null);
  const mountRef = useRef<HTMLDivElement | null>(null);
  const hotspotElsRef = useRef<Record<string, HTMLButtonElement | null>>({});

  const [activePreset, setActivePreset] = useState<string>(CORE_DEFAULT_VIEW.id);
  const [selectedHotspot, setSelectedHotspot] = useState<Hotspot3D | null>(null);
  const [autoDrift, setAutoDrift] = useState<boolean>(true);
  const [controlsOpen, setControlsOpen] = useState<boolean>(true);
  const [webglFallback, setWebglFallback] = useState<boolean>(false);
  const [loadedVistas, setLoadedVistas] = useState<number>(0);

  const autoDriftRef = useRef<boolean>(true);
  const controlsOpenRef = useRef<boolean>(true);
  const targetRef = useRef({
    lon: CORE_DEFAULT_VIEW.lon,
    lat: CORE_DEFAULT_VIEW.lat,
    fov: CORE_DEFAULT_VIEW.fov,
  });
  const currentRef = useRef({
    lon: CORE_DEFAULT_VIEW.lon,
    lat: CORE_DEFAULT_VIEW.lat,
    fov: CORE_DEFAULT_VIEW.fov,
  });
  const restingAnglesRef = useRef<{ lon: number; lat: number; fov: number } | null>(null);
  const coreDwellUntilRef = useRef<number>(0);
  const hasInitialDwellTriggeredRef = useRef<boolean>(false);
  const prevHandoffOrPortalRef = useRef<boolean>(false);
  const externalBlendRef = useRef<MutableRefObject<number> | undefined>(portalBlendRef);
  const externalPausedRef = useRef<MutableRefObject<boolean> | undefined>(portalPausedRef);
  const externalHandoffAlignRef = useRef<MutableRefObject<boolean> | undefined>(handoffAlignActiveRef);
  const externalCoreAlignedRef = useRef<MutableRefObject<boolean> | undefined>(coreAlignedRef);
  const handoffLockedRef = useRef<boolean>(handoffLocked);
  const portalInteractiveRef = useRef<boolean>(portalInteractive);
  const resumeFromPortalRef = useRef<(() => void) | null>(null);

  externalBlendRef.current = portalBlendRef;
  externalPausedRef.current = portalPausedRef;
  externalHandoffAlignRef.current = handoffAlignActiveRef;
  externalCoreAlignedRef.current = coreAlignedRef;
  handoffLockedRef.current = handoffLocked;
  portalInteractiveRef.current = portalInteractive;

  useEffect(() => {
    controlsOpenRef.current = controlsOpen;
  }, [controlsOpen]);

  useEffect(() => {
    autoDriftRef.current = autoDrift;
  }, [autoDrift]);

  useEffect(() => {
    if (handoffLocked) {
      setSelectedHotspot(null);
    }
  }, [handoffLocked]);

  useEffect(() => {
    if (portalInteractive && !hasInitialDwellTriggeredRef.current) {
      hasInitialDwellTriggeredRef.current = true;
      coreDwellUntilRef.current = performance.now() + CORE_DWELL_MS;
    }
    if (portalInteractive || portalRenderActive) {
      resumeFromPortalRef.current?.();
    }
  }, [portalInteractive, portalRenderActive]);

  useEffect(() => {
    const container = mountRef.current;
    const sectionEl = sectionRef.current;
    if (!container || !sectionEl) return;

    const prefersReducedMotion =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let isSoftwareGl = false;
    try {
      const probeCanvas = document.createElement('canvas');
      const gl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
      if (!gl) {
        setWebglFallback(true);
        return;
      }
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    } catch {
      setWebglFallback(true);
      return;
    }

    const width = container.clientWidth || window.innerWidth;
    const height = Math.max(1, container.clientHeight || window.innerHeight);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x04070e);
    scene.fog = new THREE.FogExp2(0x04070e, 0.0028);

    const camera = new THREE.PerspectiveCamera(CORE_DEFAULT_VIEW.fov, width / height, 0.1, 1400);
    camera.position.set(0, 0, 0.01);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglFallback(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.touchAction = 'pan-y';
    container.appendChild(renderer.domElement);

    const maxAniso = Math.min(4, renderer.capabilities.getMaxAnisotropy());

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmremGenerator.dispose();

    const hemiLight = new THREE.HemisphereLight(0x93c5fd, 0x1e1b18, 0.85);
    scene.add(hemiLight);
    const keyLight = new THREE.DirectionalLight(0xfbbf24, 1.8);
    keyLight.position.set(40, 60, 25);
    scene.add(keyLight);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setWebglFallback(true);
    };
    const handleContextRestored = () => {
      setWebglFallback(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

    // 1. Vast Outer Storm Sky Sphere (R = 560)
    const skyGeo = new THREE.SphereGeometry(560, 64, 48);
    skyGeo.scale(-1, 1, 1);
    const stormSkyTex = createStormSkyTexture();
    const skyMat = new THREE.MeshBasicMaterial({ map: stormSkyTex, fog: false });
    const skyMesh = new THREE.Mesh(skyGeo, skyMat);
    scene.add(skyMesh);

    // 2. Expansive Cobblestone & Horizon Ground Plane (R = 420 at y = -36)
    const groundGeo = new THREE.CircleGeometry(420, 64);
    groundGeo.rotateX(-Math.PI / 2);
    const groundTex = createGroundTexture();
    groundTex.anisotropy = maxAniso;
    const groundMat = new THREE.MeshStandardMaterial({
      map: groundTex,
      roughness: 0.88,
      metalness: 0.12,
    });
    const groundMesh = new THREE.Mesh(groundGeo, groundMat);
    groundMesh.position.y = -36;
    scene.add(groundMesh);

    // 3. Expansive 3D Vista Ring: Six High-Clarity Curved Panoramic Arcs at R = 215
    const VISTA_RADIUS = 215;
    const ARC_SPAN_DEG = 56;
    const vistaGroup = new THREE.Group();
    scene.add(vistaGroup);

    const vistaSpecs: {
      id: string;
      url: string;
      centerLon: number;
      height: number;
      cropTopFrac?: number;
      cropBottomFrac?: number;
    }[] = [
      { id: 'techfest', url: SCENE_TECHFEST_COMBINED, centerLon: 0, height: 104 },
      { id: 'toto', url: SCENE_TOTO_BLAST, centerLon: 60, height: 112 },
      { id: 'toto-raghubir', url: SCENE_TOTO_RAGHUBIR, centerLon: 120, height: 112 },
      { id: 'toto-running', url: SCENE_TOTO_RUNNING, centerLon: 180, height: 112 },
      { id: 'inverter', url: SCENE_INVERTER_BLAST, centerLon: 240, height: 116 },
      {
        id: 'shield',
        url: SCENE_SHIELD_WIDE,
        centerLon: 300,
        height: 96,
        cropTopFrac: 0.175,
        cropBottomFrac: 0.94,
      },
    ];

    const vistaGeos: THREE.CylinderGeometry[] = [];
    const vistaMats: THREE.MeshBasicMaterial[] = [];
    const vistaTextures: THREE.Texture[] = [];
    const vistaImages: HTMLImageElement[] = [];

    let disposed = false;

    vistaSpecs.forEach((spec) => {
      const mat = new THREE.MeshBasicMaterial({
        transparent: true,
        opacity: 1,
        side: THREE.DoubleSide,
        depthWrite: false,
        fog: false,
      });
      vistaMats.push(mat);

      const img = new Image();
      img.referrerPolicy = 'no-referrer';
      try {
        const resolvedUrl = new URL(spec.url, window.location.href);
        if (resolvedUrl.origin !== window.location.origin) {
          img.crossOrigin = 'anonymous';
        }
      } catch {
        img.crossOrigin = 'anonymous';
      }
      vistaImages.push(img);

      img.onload = () => {
        if (disposed) return;
        const { tex, aspect } = buildFeatheredVistaTexture(
          img,
          maxAniso,
          spec.cropTopFrac ?? 0,
          spec.cropBottomFrac ?? 1
        );
        const arcLength = spec.height * aspect;
        const spanRad = Math.min(
          THREE.MathUtils.degToRad(ARC_SPAN_DEG),
          arcLength / VISTA_RADIUS
        );
        const centerTheta = THREE.MathUtils.degToRad(spec.centerLon - 90);
        const thetaStart = centerTheta - spanRad / 2;

        const geo = new THREE.CylinderGeometry(
          VISTA_RADIUS,
          VISTA_RADIUS,
          spec.height,
          48,
          1,
          true,
          thetaStart,
          spanRad
        );
        geo.scale(-1, 1, 1);

        const mesh = new THREE.Mesh(geo, mat);
        mesh.position.y = 4;
        vistaGroup.add(mesh);

        vistaGeos.push(geo);
        vistaTextures.push(tex);
        mat.map = tex;
        mat.needsUpdate = true;
        setLoadedVistas((prev) => prev + 1);
        if (frameId === null && timeoutId === null) {
          const phi = THREE.MathUtils.degToRad(90 - currentRef.current.lat);
          const theta = THREE.MathUtils.degToRad(currentRef.current.lon);
          camera.lookAt(
            Math.sin(phi) * Math.cos(theta),
            Math.cos(phi),
            Math.sin(phi) * Math.sin(theta)
          );
          camera.updateMatrixWorld();
          renderer.render(scene, camera);
        }
      };
      img.src = spec.url;
    });

    // 4. Spatial 3D Telemetry Beacons & Architectural Orbit Ring
    const hotspotGroup = new THREE.Group();
    scene.add(hotspotGroup);

    const beaconGeo = new THREE.OctahedronGeometry(1.5, 0);
    const ringGeo = new THREE.TorusGeometry(2.6, 0.09, 12, 36);
    const beaconMaterials: THREE.MeshStandardMaterial[] = [];
    const ringMaterials: THREE.MeshStandardMaterial[] = [];
    const hotspotAnchors: {
      data: Hotspot3D;
      worldPos: THREE.Vector3;
      beacon: THREE.Group;
    }[] = [];

    HOTSPOTS_3D.forEach((hs) => {
      const colorHex =
        hs.tone === 'rose' ? 0xf43f5e : hs.tone === 'cyan' ? 0x22d3ee : 0xf59e0b;
      const bMat = new THREE.MeshStandardMaterial({
        color: colorHex,
        emissive: colorHex,
        emissiveIntensity: 0.75,
        metalness: 0.85,
        roughness: 0.2,
      });
      const rMat = new THREE.MeshStandardMaterial({
        color: 0xfef3c7,
        emissive: colorHex,
        emissiveIntensity: 0.45,
        metalness: 0.9,
        roughness: 0.15,
        transparent: true,
        opacity: 0.85,
      });
      beaconMaterials.push(bMat);
      ringMaterials.push(rMat);

      const group = new THREE.Group();
      const beaconMesh = new THREE.Mesh(beaconGeo, bMat);
      const ringMesh = new THREE.Mesh(ringGeo, rMat);
      group.add(beaconMesh);
      group.add(ringMesh);

      const worldPos = sphericalToCartesian(hs.lon, hs.lat, 168, new THREE.Vector3());
      group.position.copy(worldPos);
      group.lookAt(0, 0, 0);
      hotspotGroup.add(group);
      hotspotAnchors.push({ data: hs, worldPos, beacon: group });
    });

    // Large architectural perimeter telemetry ring in the expansive courtyard
    const orbitArcGeo = new THREE.TorusGeometry(180, 0.12, 8, 128);
    const orbitArcMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xd97706,
      emissiveIntensity: 0.35,
      metalness: 0.9,
      roughness: 0.2,
      transparent: true,
      opacity: 0.28,
    });
    const orbitArcMesh = new THREE.Mesh(orbitArcGeo, orbitArcMat);
    orbitArcMesh.rotation.x = Math.PI / 2;
    orbitArcMesh.position.y = -32;
    scene.add(orbitArcMesh);

    // 5. Spacious Floating Golden Ember Particles spanning R = 35..170
    const EMBER_COUNT = 220;
    const emberPositions = new Float32Array(EMBER_COUNT * 3);
    const emberMeta = new Float32Array(EMBER_COUNT * 4);
    for (let i = 0; i < EMBER_COUNT; i++) {
      const r = 35 + Math.random() * 135;
      const angle = Math.random() * Math.PI * 2;
      const y = -32 + Math.random() * 95;
      emberPositions[i * 3] = Math.cos(angle) * r;
      emberPositions[i * 3 + 1] = y;
      emberPositions[i * 3 + 2] = Math.sin(angle) * r;
      emberMeta[i * 4] = r;
      emberMeta[i * 4 + 1] = angle;
      emberMeta[i * 4 + 2] = 2.2 + Math.random() * 4.5;
      emberMeta[i * 4 + 3] = Math.random() * Math.PI * 2;
    }

    const emberGeo = new THREE.BufferGeometry();
    emberGeo.setAttribute('position', new THREE.BufferAttribute(emberPositions, 3));
    const emberTex = createEmberTexture();
    const emberMat = new THREE.PointsMaterial({
      size: 2.1,
      map: emberTex,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      color: 0xffcc66,
    });
    const emberPoints = new THREE.Points(emberGeo, emberMat);
    emberPoints.frustumCulled = false;
    scene.add(emberPoints);

    // Pointer drag (horizontal touch-safe orbit) & optional Ctrl+Wheel FOV zoom
    let isDragging = false;
    let gestureAxis: 'pending' | 'horizontal' | 'vertical' = 'pending';
    let pointerDownX = 0;
    let pointerDownY = 0;
    let downLon = targetRef.current.lon;
    let downLat = targetRef.current.lat;

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      if (
        (externalBlendRef.current?.current ?? 0) > 0.04 ||
        (externalHandoffAlignRef.current?.current ?? false) ||
        handoffLockedRef.current
      ) {
        return;
      }
      isDragging = true;
      pointerDownX = e.clientX;
      pointerDownY = e.clientY;
      downLon = targetRef.current.lon;
      downLat = targetRef.current.lat;

      if (e.pointerType === 'mouse') {
        gestureAxis = 'horizontal';
        autoDriftRef.current = false;
        setAutoDrift(false);
        setActivePreset('');
        try {
          renderer.domElement.setPointerCapture(e.pointerId);
        } catch {
          // Ignore
        }
      } else {
        gestureAxis = 'pending';
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!isDragging) return;
      const dx = e.clientX - pointerDownX;
      const dy = e.clientY - pointerDownY;

      if (gestureAxis === 'pending') {
        if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
        if (Math.abs(dy) > Math.abs(dx)) {
          // Vertical touch swipe: let browser scroll down into portal or up back out
          gestureAxis = 'vertical';
          isDragging = false;
          return;
        }
        gestureAxis = 'horizontal';
        pointerDownX = e.clientX;
        pointerDownY = e.clientY;
        downLon = targetRef.current.lon;
        downLat = targetRef.current.lat;
        autoDriftRef.current = false;
        setAutoDrift(false);
        setActivePreset('');
        try {
          renderer.domElement.setPointerCapture(e.pointerId);
        } catch {
          // Ignore
        }
        return;
      }

      if (gestureAxis !== 'horizontal') return;
      const sensitivity = currentRef.current.fov * 0.0024;
      targetRef.current.lon = downLon - dx * sensitivity;
      targetRef.current.lat = THREE.MathUtils.clamp(downLat + dy * sensitivity, -60, 60);
    };

    const onPointerUp = (e: PointerEvent) => {
      isDragging = false;
      gestureAxis = 'pending';
      try {
        if (renderer.domElement.hasPointerCapture?.(e.pointerId)) {
          renderer.domElement.releasePointerCapture(e.pointerId);
        }
      } catch {
        // Ignore
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('pointercancel', onPointerUp);

    const onResize = () => {
      if (!container || disposed) return;
      const w = container.clientWidth || window.innerWidth;
      const h = Math.max(1, container.clientHeight || window.innerHeight);
      if (w === 0) return;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);
    const resizeObserver =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(onResize) : null;
    resizeObserver?.observe(container);

    const lookTarget = new THREE.Vector3();
    const camDir = new THREE.Vector3();
    const projVec = new THREE.Vector3();
    const toBeacon = new THREE.Vector3();

    const startTime = performance.now();
    let lastTickTime = startTime;
    let frameId: number | null = null;
    let timeoutId: number | null = null;
    let activeSync: WebGLSync | null = null;

    const initialRect = sectionEl.getBoundingClientRect();
    let isInViewport = initialRect.bottom > -250 && initialRect.top < window.innerHeight + 250;

    const cancelScheduledFrame = () => {
      if (frameId !== null) {
        window.cancelAnimationFrame(frameId);
        frameId = null;
      }
      if (timeoutId !== null) {
        window.clearTimeout(timeoutId);
        timeoutId = null;
      }
    };

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl && typeof gl.fenceSync === 'function'
        ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)
        : null;
      if (!sync) {
        timeoutId = window.setTimeout(() => {
          timeoutId = null;
          cb();
        }, 80);
        return;
      }
      activeSync = sync;
      gl.flush();
      const poll = () => {
        timeoutId = null;
        if (disposed) {
          if (activeSync) {
            gl.deleteSync(activeSync);
            activeSync = null;
          }
          return;
        }
        const state = gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          timeoutId = window.setTimeout(poll, 5);
        } else {
          gl.deleteSync(sync);
          activeSync = null;
          timeoutId = window.setTimeout(() => {
            timeoutId = null;
            cb();
          }, 80);
        }
      };
      timeoutId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      frameId = null;
      const isPortalPaused = externalPausedRef.current?.current ?? false;
      if (disposed || !isInViewport || isPortalPaused) return;

      const now = performance.now();
      const delta = Math.min((now - lastTickTime) / 1000, 0.1);
      lastTickTime = now;
      const elapsed = (now - startTime) / 1000;

      const blend = externalBlendRef.current?.current ?? 0;
      const handoffAlignActive = externalHandoffAlignRef.current?.current ?? false;
      const isHandoffOrPortal = blend > 0.001 || handoffAlignActive;
      const wasHandoffOrPortal = prevHandoffOrPortalRef.current;

      if (isHandoffOrPortal && !wasHandoffOrPortal) {
        isDragging = false;
        gestureAxis = 'pending';
        const curMod = ((currentRef.current.lon % 360) + 360) % 360;
        let diff = CORE_ALIGN_LON_DEG - curMod;
        if (diff > 180) diff -= 360;
        if (diff < -180) diff += 360;
        currentRef.current.lon = curMod;
        targetRef.current = {
          lon: curMod + diff,
          lat: CORE_ALIGN_LAT_DEG,
          fov: CORE_ALIGN_FOV_DEG,
        };
        restingAnglesRef.current = {
          lon: curMod,
          lat: currentRef.current.lat,
          fov: currentRef.current.fov,
        };
      } else if (!isHandoffOrPortal && wasHandoffOrPortal) {
        restingAnglesRef.current = null;
        targetRef.current.fov = CORE_DEFAULT_VIEW.fov;
      }
      prevHandoffOrPortalRef.current = isHandoffOrPortal;

      if (
        autoDriftRef.current &&
        !isDragging &&
        !prefersReducedMotion &&
        !isHandoffOrPortal &&
        now >= coreDwellUntilRef.current
      ) {
        targetRef.current.lon += delta * AUTO_ROTATE_DEG_PER_SEC;
      }

      let desiredLon = targetRef.current.lon;
      let desiredLat = targetRef.current.lat;
      let desiredFov = targetRef.current.fov;

      if (handoffAlignActive && blend <= 0.001) {
        desiredLon = targetRef.current.lon;
        desiredLat = CORE_ALIGN_LAT_DEG;
        desiredFov = CORE_ALIGN_FOV_DEG;
      } else if (blend > 0.001) {
        const base = restingAnglesRef.current ?? targetRef.current;
        const baseMod = ((base.lon % 360) + 360) % 360;
        let diff = CORE_ALIGN_LON_DEG - baseMod;
        if (diff > 180) diff -= 360;
        if (diff < -180) diff += 360;
        const shieldLon = base.lon + diff;
        desiredLon = THREE.MathUtils.lerp(base.lon, shieldLon, blend);
        desiredLat = THREE.MathUtils.lerp(base.lat, CORE_ALIGN_LAT_DEG, blend);
        desiredFov = THREE.MathUtils.lerp(base.fov, CORE_ALIGN_FOV_DEG, blend);
      }

      const dampFactor = prefersReducedMotion ? 1 : isHandoffOrPortal ? 10 : 7.5;
      currentRef.current.lon =
        dampFactor === 1
          ? desiredLon
          : THREE.MathUtils.damp(currentRef.current.lon, desiredLon, dampFactor, delta);
      currentRef.current.lat =
        dampFactor === 1
          ? desiredLat
          : THREE.MathUtils.damp(currentRef.current.lat, desiredLat, dampFactor, delta);
      currentRef.current.fov =
        dampFactor === 1
          ? desiredFov
          : THREE.MathUtils.damp(currentRef.current.fov, desiredFov, dampFactor, delta);

      if (externalCoreAlignedRef.current) {
        externalCoreAlignedRef.current.current = isCoreAligned(
          currentRef.current.lon,
          currentRef.current.lat,
          currentRef.current.fov
        );
      }

      if (Math.abs(camera.fov - currentRef.current.fov) > 0.01) {
        camera.fov = currentRef.current.fov;
        camera.updateProjectionMatrix();
      }

      const phi = THREE.MathUtils.degToRad(90 - currentRef.current.lat);
      const theta = THREE.MathUtils.degToRad(currentRef.current.lon);
      lookTarget.set(
        Math.sin(phi) * Math.cos(theta),
        Math.cos(phi),
        Math.sin(phi) * Math.sin(theta)
      );
      camera.lookAt(lookTarget);
      camera.updateMatrixWorld();
      camera.getWorldDirection(camDir);

      const cw = container.clientWidth || window.innerWidth;
      const ch = Math.max(1, container.clientHeight || window.innerHeight);
      for (let i = 0; i < hotspotAnchors.length; i++) {
        const anchor = hotspotAnchors[i];
        anchor.beacon.children[0].rotation.y = elapsed * 1.4 + i;
        anchor.beacon.children[1].rotation.z = -elapsed * 0.8 + i;

        const el = hotspotElsRef.current[anchor.data.id];
        if (el) {
          toBeacon.copy(anchor.worldPos).normalize();
          const dot = camDir.dot(toBeacon);
          if (
            dot > 0.25 &&
            !handoffAlignActive &&
            blend < 0.15 &&
            portalInteractiveRef.current
          ) {
            projVec.copy(anchor.worldPos).project(camera);
            const sx = (projVec.x * 0.5 + 0.5) * cw;
            const sy = (-projVec.y * 0.5 + 0.5) * ch;
            const bottomReserve = controlsOpenRef.current ? 148 : 68;
            const inSafeBounds = sx > 60 && sx < cw - 60 && sy > 48 && sy < ch - bottomReserve;
            if (inSafeBounds) {
              el.style.opacity = '1';
              el.style.pointerEvents = 'auto';
              el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -135%)`;
            } else {
              el.style.opacity = '0';
              el.style.pointerEvents = 'none';
            }
          } else {
            el.style.opacity = '0';
            el.style.pointerEvents = 'none';
          }
        }
      }

      if (!prefersReducedMotion) {
        const posAttr = emberGeo.getAttribute('position') as THREE.BufferAttribute;
        const arr = posAttr.array as Float32Array;
        for (let i = 0; i < EMBER_COUNT; i++) {
          const r = emberMeta[i * 4];
          const baseAngle = emberMeta[i * 4 + 1];
          const speedY = emberMeta[i * 4 + 2];
          const phase = emberMeta[i * 4 + 3];

          let y = arr[i * 3 + 1] + speedY * delta;
          if (y > 65) y = -32;
          const swirl = baseAngle + elapsed * 0.06 + Math.sin(elapsed * 0.6 + phase) * 0.06;
          arr[i * 3] = Math.cos(swirl) * r;
          arr[i * 3 + 1] = y;
          arr[i * 3 + 2] = Math.sin(swirl) * r;
        }
        posAttr.needsUpdate = true;
      }

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = window.requestAnimationFrame(tick);
      }
    };

    resumeFromPortalRef.current = () => {
      if (disposed || !isInViewport) return;
      if (externalPausedRef.current?.current) return;
      if (frameId === null && timeoutId === null) {
        lastTickTime = performance.now();
        tick();
      }
    };

    const visObserver =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            (entries) => {
              const nowInView = entries[0]?.isIntersecting ?? true;
              const isPortalPaused = externalPausedRef.current?.current ?? false;
              if (nowInView && !isInViewport && !disposed) {
                isInViewport = true;
                if (!hasInitialDwellTriggeredRef.current && portalInteractiveRef.current) {
                  hasInitialDwellTriggeredRef.current = true;
                  coreDwellUntilRef.current = performance.now() + CORE_DWELL_MS;
                }
                if (!isPortalPaused) {
                  lastTickTime = performance.now();
                  tick();
                }
              } else if (!nowInView && isInViewport) {
                isInViewport = false;
                cancelScheduledFrame();
              }
            },
            { rootMargin: '250px' }
          )
        : null;
    visObserver?.observe(sectionEl);

    if (isInViewport && !(externalPausedRef.current?.current ?? false)) {
      if (!hasInitialDwellTriggeredRef.current && portalInteractiveRef.current) {
        hasInitialDwellTriggeredRef.current = true;
        coreDwellUntilRef.current = performance.now() + CORE_DWELL_MS;
      }
      tick();
    }

    return () => {
      disposed = true;
      visObserver?.disconnect();
      cancelScheduledFrame();
      if (activeSync) {
        const gl = renderer.getContext() as WebGL2RenderingContext;
        gl.deleteSync?.(activeSync);
        activeSync = null;
      }
      vistaImages.forEach((img) => {
        img.onload = null;
        img.onerror = null;
      });
      window.removeEventListener('resize', onResize);
      resizeObserver?.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointercancel', onPointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);

      skyGeo.dispose();
      skyMat.dispose();
      stormSkyTex.dispose();
      groundGeo.dispose();
      groundMat.dispose();
      groundTex.dispose();
      vistaGeos.forEach((g) => g.dispose());
      vistaMats.forEach((m) => m.dispose());
      vistaTextures.forEach((t) => t.dispose());
      beaconGeo.dispose();
      ringGeo.dispose();
      beaconMaterials.forEach((m) => m.dispose());
      ringMaterials.forEach((m) => m.dispose());
      orbitArcGeo.dispose();
      orbitArcMat.dispose();
      emberGeo.dispose();
      emberMat.dispose();
      emberTex.dispose();
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.key.toLowerCase() === 'h' &&
        !(e.target instanceof HTMLInputElement) &&
        !(e.target instanceof HTMLTextAreaElement)
      ) {
        setControlsOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const panToAngles = (lon: number, lat: number, fov: number) => {
    setAutoDrift(false);
    autoDriftRef.current = false;
    const currentMod = ((currentRef.current.lon % 360) + 360) % 360;
    let targetLon = lon;
    const diff = targetLon - currentMod;
    if (diff > 180) targetLon -= 360;
    if (diff < -180) targetLon += 360;
    currentRef.current.lon = currentMod;
    targetRef.current = { lon: targetLon, lat, fov };
  };

  const handlePresetClick = (preset: ViewPreset) => {
    if (handoffLockedRef.current || externalHandoffAlignRef.current?.current) return;
    setActivePreset(preset.id);
    if (preset.id === 'inverter') {
      setSelectedHotspot(HOTSPOTS_3D.find((h) => h.id === 'hs-inverter-risk') ?? null);
    } else if (preset.id === 'toto') {
      setSelectedHotspot(HOTSPOTS_3D.find((h) => h.id === 'hs-toto-risk') ?? null);
    } else if (preset.id === 'toto-raghubir') {
      setSelectedHotspot(HOTSPOTS_3D.find((h) => h.id === 'hs-toto-raghubir') ?? null);
    } else if (preset.id === 'toto-running') {
      setSelectedHotspot(HOTSPOTS_3D.find((h) => h.id === 'hs-toto-running') ?? null);
    } else {
      setSelectedHotspot(null);
    }
    panToAngles(preset.lon, preset.lat, preset.fov);
  };

  const handleHotspotClick = (hs: Hotspot3D) => {
    if (handoffLockedRef.current || externalHandoffAlignRef.current?.current) return;
    setActivePreset('');
    setSelectedHotspot(hs);
    panToAngles(hs.lon, hs.lat, hs.fov);
  };

  const handleResetView = () => {
    if (handoffLockedRef.current || externalHandoffAlignRef.current?.current) return;
    setActivePreset(CORE_DEFAULT_VIEW.id);
    setSelectedHotspot(null);
    coreDwellUntilRef.current = performance.now() + CORE_DWELL_MS;
    panToAngles(CORE_DEFAULT_VIEW.lon, CORE_DEFAULT_VIEW.lat, CORE_DEFAULT_VIEW.fov);
    setAutoDrift(true);
    autoDriftRef.current = true;
  };

  const controlsInteractive = portalInteractive && !handoffLocked;
  const activeHotspotCopy = selectedHotspot ? getHotspotCopy(lang, selectedHotspot.id) : null;

  return (
    <section
      ref={sectionRef}
      id="panorama-stage"
      data-panorama-stage-state={webglFallback ? 'fallback' : 'ready'}
      data-loaded-vistas={loadedVistas}
      aria-label={copy.stage3.ariaLabel}
      aria-hidden={!portalInteractive}
      className={`relative w-full ${embedded ? 'h-full' : 'h-dvh'} overflow-hidden bg-[#04070e] select-none`}
      style={{ pointerEvents: controlsInteractive ? 'auto' : 'none' }}
    >
      {/* Dedicated WebGL Mount Container */}
      <div
        ref={mountRef}
        data-testid="stage3-panorama-canvas"
        style={{ touchAction: 'pan-y' }}
        className="absolute inset-0 w-full h-full cursor-grab active:cursor-grabbing"
      />

      {/* Graceful Static Fallback if WebGL unavailable */}
      {webglFallback && (
        <div className="absolute inset-0 bg-[#04070e]">
          <img
            src={SCENE_SHIELD_WIDE}
            alt={copy.stage3.fallbackAlt}
            className="w-full h-full object-cover opacity-90"
            referrerPolicy="no-referrer"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#04070e]/85 via-transparent to-[#04070e]/45" />
        </div>
      )}

      {/* Subtle Top & Bottom Obsidian Horizon Blending Scrims */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-[#04070e]/90 via-[#04070e]/35 to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-36 bg-gradient-to-t from-[#04070e]/92 via-[#04070e]/45 to-transparent" />

      {/* Projected 3D Interactive Hotspot Labels */}
      {HOTSPOTS_3D.map((hs) => (
        <button
          key={hs.id}
          ref={(el) => {
            hotspotElsRef.current[hs.id] = el;
          }}
          type="button"
          onClick={() => handleHotspotClick(hs)}
          style={{ opacity: 0, pointerEvents: 'none', top: 0, left: 0 }}
          className={`absolute z-10 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap cursor-pointer ${
            selectedHotspot?.id === hs.id
              ? 'bg-amber-500 text-slate-950 border-amber-300 font-semibold'
              : 'bg-[#0B0E17]/90 text-slate-100 border-amber-400/35 hover:border-amber-300'
          }`}
        >
          {getHotspotCopy(lang, hs.id).title}
        </button>
      ))}

      {/* Active Hotspot Inspection Popup */}
      {selectedHotspot && activeHotspotCopy && (
        <aside
          aria-label={activeHotspotCopy.title}
          className={`absolute top-14 sm:top-6 right-4 sm:right-6 z-20 bg-[#0B0E17]/95 border rounded-2xl p-4 sm:p-5 space-y-3 shadow-2xl max-h-[calc(100dvh-13rem)] overflow-y-auto ${
            activeHotspotCopy.problemSummary
              ? 'w-[min(420px,calc(100vw-2rem))] border-rose-500/55 ring-1 ring-rose-400/20 shadow-rose-950/50'
              : 'max-w-xs border-amber-400/35'
          }`}
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <div
                className={`text-xs font-mono-tabular ${
                  selectedHotspot.tone === 'rose'
                    ? 'text-rose-400'
                    : selectedHotspot.tone === 'cyan'
                    ? 'text-cyan-400'
                    : 'text-amber-400'
                }`}
              >
                {activeHotspotCopy.subtitle}
              </div>
              <h2 className="font-display text-base font-bold text-white mt-0.5">
                {activeHotspotCopy.title}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setSelectedHotspot(null)}
              aria-label={copy.stage3.closeHotspotAria}
              className="p-1.5 rounded-lg bg-slate-900/80 border border-slate-700/80 text-slate-300 hover:text-white hover:border-slate-500 transition-colors cursor-pointer shrink-0"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>

          {activeHotspotCopy.problemSummary ? (
            <div className="space-y-3 pt-1 border-t border-slate-800/90 text-xs leading-relaxed">
              <div className="space-y-1">
                <div className="font-semibold text-amber-300">{copy.stage3.problemSummary}</div>
                <p className="text-slate-200">{activeHotspotCopy.problemSummary}</p>
              </div>

              {activeHotspotCopy.incidentSummary && (
                <div className="space-y-1 pt-2 border-t border-slate-800/80">
                  <div className="font-semibold text-rose-300">{copy.stage3.incidentSummary}</div>
                  <p className="text-slate-300">{activeHotspotCopy.incidentSummary}</p>
                </div>
              )}

              {activeHotspotCopy.decisions && activeHotspotCopy.decisions.length > 0 && (
                <div className="space-y-1.5 pt-2 border-t border-slate-800/80">
                  <div className="font-semibold text-emerald-300">
                    {copy.stage3.recommendedDecisions}
                  </div>
                  <ul className="space-y-1 text-slate-300 list-disc pl-4">
                    {activeHotspotCopy.decisions.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </div>
              )}

              {selectedHotspot.sourceUrl && (
                <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between gap-2">
                  <span className="text-slate-400">{copy.stage3.source}</span>
                  <a
                    href={selectedHotspot.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-amber-300 hover:text-amber-200 font-medium underline underline-offset-2"
                  >
                    <span>{activeHotspotCopy.sourceLabel || copy.stage3.defaultNewsLabel}</span>
                    <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
                  </a>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              <p className="text-xs text-slate-300 leading-relaxed">{activeHotspotCopy.detail}</p>
              {selectedHotspot.id === 'hs-shield-core' && onEnterPortal && (
                <div className="pt-2 border-t border-slate-800/80 space-y-2">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedHotspot(null);
                      onEnterPortal();
                    }}
                    className="w-full py-2 px-3 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs transition-colors cursor-pointer"
                  >
                    {copy.stage3.enterPortal}
                  </button>
                  <p className="text-[11px] text-slate-400 text-center">
                    {copy.stage3.swipeOrScrollPortal}
                  </p>
                </div>
              )}
            </div>
          )}
        </aside>
      )}

      {/* Collapsible Floating Controls Toggle + Unified Bottom Dock */}
      <div
        className="absolute inset-x-0 bottom-[max(16px,env(safe-area-inset-bottom))] sm:bottom-[max(20px,env(safe-area-inset-bottom))] z-20 flex flex-col items-center gap-2 px-3 pointer-events-none transition-opacity duration-200"
        style={{ opacity: 'var(--stage3-hud-opacity, 1)' }}
      >
        <button
          type="button"
          onClick={() => setControlsOpen((prev) => !prev)}
          aria-expanded={controlsOpen}
          aria-controls="viewer-controls-dock"
          title={copy.stage3.controlsToggleTitle}
          className={`${controlsInteractive ? 'pointer-events-auto' : 'pointer-events-none'} inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-medium bg-[#04070e]/85 backdrop-blur-md text-slate-200 border border-[#C89E4C]/35 hover:border-[#22f3ff]/65 hover:text-amber-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer`}
        >
          <SlidersHorizontal className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
          <span>{controlsOpen ? copy.stage3.controlsHide : copy.stage3.controlsShow}</span>
          {controlsOpen ? (
            <ChevronDown className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
          ) : (
            <ChevronUp className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
          )}
        </button>

        <div
          id="viewer-controls-dock"
          className={`${controlsInteractive ? 'pointer-events-auto' : 'pointer-events-none'} w-auto max-w-[min(1140px,95vw)] bg-[#04070e]/85 backdrop-blur-md border border-[#C89E4C]/30 rounded-xl p-2.5 sm:p-3 transition-all duration-200 ${
            controlsOpen
              ? 'opacity-100 translate-y-0'
              : 'opacity-0 translate-y-4 pointer-events-none hidden'
          }`}
        >
          <div className="flex flex-col items-center justify-center gap-2">
            {/* Viewpoint Presets */}
            <div
              className="flex flex-wrap items-center justify-center gap-1.5"
              role="group"
              aria-label={copy.stage3.presetsGroupAria}
            >
              {VIEW_PRESETS.map((preset) => {
                const isActive = activePreset === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handlePresetClick(preset)}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isActive
                        ? 'bg-amber-500 text-slate-950 font-semibold'
                        : 'bg-[#121726] text-slate-200 border border-slate-700/80 hover:border-amber-400/45 hover:text-amber-200'
                    }`}
                  >
                    {getPresetLabel(lang, preset.id)}
                  </button>
                );
              })}
            </div>

            <div className="w-full max-w-md h-px bg-slate-700/70 shrink-0" aria-hidden="true" />

            {/* Viewer Actions */}
            <div className="flex flex-wrap items-center justify-center gap-1.5">
              <button
                type="button"
                onClick={() => setAutoDrift((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  autoDrift
                    ? 'bg-[#151C2C] text-amber-300 border-amber-400/45'
                    : 'bg-[#121726] text-slate-300 border-slate-700/80 hover:border-amber-400/40'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
                <span>{autoDrift ? copy.stage3.autoRotateOn : copy.stage3.autoRotateOff}</span>
              </button>

              <button
                type="button"
                onClick={handleResetView}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium bg-[#121726] text-slate-200 border border-slate-700/80 hover:border-amber-400/50 hover:text-amber-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
                <span>{copy.stage3.resetView}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
