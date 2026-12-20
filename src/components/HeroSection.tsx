import {useEffect, useRef, useState} from 'react';
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import FRONT_PANORAMA_SRC from '../assets/images/scene_toto_hazard_natural_1797488317180.jpg';
import INVERTER_BLAST_SRC from '../assets/images/scene_inverter_blast_clean_1797488316831.jpg';
import SHIELD_DIAGRAM_SRC from '../assets/images/scene_batshield_concept_clean_1797488315858.jpg';
import CANYON_SIDE_SRC from '../assets/images/hero_sky_canyon_pano_1797488317837.jpg';
import SKY_DOME_SRC from '../assets/images/hero_storm_sky_dome_1797488317284.jpg';
import GROUND_DOME_SRC from '../assets/images/hero_ember_ground_dome_1797488319218.jpg';
import {
  clampAlphaFadeFraction,
  computePanoramaLayoutMetrics,
  getInitialFov,
  isSoftwareRendererString,
} from '../utils/panoramaMath';
import { useLanguage } from '../context/LanguageContext';

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    try {
      const resolvedUrl = new URL(src, window.location.href);
      if (resolvedUrl.origin !== window.location.origin) {
        img.crossOrigin = 'anonymous';
      }
    } catch {
      img.crossOrigin = 'anonymous';
    }
    img.referrerPolicy = 'no-referrer';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load ${src}`));
    img.src = src;
  });
}

function drawFeatheredPanel(
  targetCtx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  destX: number,
  destY: number,
  panelW: number,
  panelH: number,
  fadePx: number,
  mirrorX = false,
  topFadePx = 0,
  bottomFadePx = 0,
) {
  const scratch = document.createElement('canvas');
  scratch.width = panelW;
  scratch.height = panelH;
  const sctx = scratch.getContext('2d');
  if (!sctx) return;

  if (mirrorX) {
    sctx.save();
    sctx.translate(panelW, 0);
    sctx.scale(-1, 1);
    sctx.drawImage(img, 0, 0, panelW, panelH);
    sctx.restore();
  } else {
    sctx.drawImage(img, 0, 0, panelW, panelH);
  }

  // Feather left and right edges with alpha mask for seamless panoramic blending
  sctx.globalCompositeOperation = 'destination-in';
  const alphaMask = sctx.createLinearGradient(0, 0, panelW, 0);
  const f = clampAlphaFadeFraction(fadePx, panelW, 0.25);
  alphaMask.addColorStop(0, 'rgba(0,0,0,0)');
  alphaMask.addColorStop(f, 'rgba(0,0,0,1)');
  alphaMask.addColorStop(1 - f, 'rgba(0,0,0,1)');
  alphaMask.addColorStop(1, 'rgba(0,0,0,0)');
  sctx.fillStyle = alphaMask;
  sctx.fillRect(0, 0, panelW, panelH);

  // Optional vertical alpha feathering along top & bottom edges into sky dome / abyss
  if (topFadePx > 0 || bottomFadePx > 0) {
    const vMask = sctx.createLinearGradient(0, 0, 0, panelH);
    const tf = clampAlphaFadeFraction(Math.max(0, topFadePx), panelH, 0.32);
    const bf = clampAlphaFadeFraction(Math.max(0, bottomFadePx), panelH, 0.32);
    vMask.addColorStop(0, topFadePx > 0 ? 'rgba(0,0,0,0)' : 'rgba(0,0,0,1)');
    if (tf > 0) vMask.addColorStop(tf, 'rgba(0,0,0,1)');
    if (bf > 0) vMask.addColorStop(1 - bf, 'rgba(0,0,0,1)');
    vMask.addColorStop(1, bottomFadePx > 0 ? 'rgba(0,0,0,0)' : 'rgba(0,0,0,1)');
    sctx.fillStyle = vMask;
    sctx.fillRect(0, 0, panelW, panelH);
  }

  targetCtx.drawImage(scratch, destX, destY);
}

function buildMultiScene360Texture(
  frontImg: HTMLImageElement,
  inverterImg: HTMLImageElement,
  shieldImg: HTMLImageElement,
  canyonImg: HTMLImageElement,
  skyImg: HTMLImageElement,
  groundImg: HTMLImageElement,
  maxTexSize: number,
): THREE.CanvasTexture {
  const {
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
  } = computePanoramaLayoutMetrics(maxTexSize);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    // Base obsidian storm ground
    ctx.fillStyle = '#09090D';
    ctx.fillRect(0, 0, width, height);

    // 1. Real volumetric storm-cloud sky dome filling the entire upper hemisphere
    const skyDomeH = bandY + topFeather + 36;
    drawFeatheredPanel(ctx, skyImg, -tileW / 2 - overlap, 0, panelW, skyDomeH, overlap, true);
    drawFeatheredPanel(ctx, skyImg, width - tileW / 2 - overlap, 0, panelW, skyDomeH, overlap, true);
    drawFeatheredPanel(ctx, skyImg, tileW * 1.5 - overlap, 0, panelW, skyDomeH, overlap, true);
    drawFeatheredPanel(ctx, skyImg, tileW * 2.5 - overlap, 0, panelW, skyDomeH, overlap, false);
    drawFeatheredPanel(ctx, skyImg, tileW * 0.5 - overlap, 0, panelW, skyDomeH, overlap, false);

    // Warm smoky charcoal atmospheric veil over the sky dome so cloud tones harmonize across all scenes
    const skyHarmony = ctx.createLinearGradient(0, 0, 0, skyDomeH);
    skyHarmony.addColorStop(0, 'rgba(10, 11, 15, 0.88)');
    skyHarmony.addColorStop(0.28, 'rgba(15, 16, 20, 0.36)');
    skyHarmony.addColorStop(0.75, 'rgba(24, 19, 17, 0.26)');
    skyHarmony.addColorStop(1, 'rgba(26, 20, 17, 0.3)');
    ctx.fillStyle = skyHarmony;
    ctx.fillRect(0, 0, width, skyDomeH);

    // 1b. Ember-lit dark basalt rocky ground filling the entire lower hemisphere
    const groundStartY = Math.max(0, bandY + tileH - bottomFeather - 40);
    const groundDomeH = height - groundStartY;
    drawFeatheredPanel(ctx, groundImg, -tileW / 2 - overlap, groundStartY, panelW, groundDomeH, overlap, true);
    drawFeatheredPanel(ctx, groundImg, width - tileW / 2 - overlap, groundStartY, panelW, groundDomeH, overlap, true);
    drawFeatheredPanel(ctx, groundImg, tileW * 1.5 - overlap, groundStartY, panelW, groundDomeH, overlap, true);
    drawFeatheredPanel(ctx, groundImg, tileW * 2.5 - overlap, groundStartY, panelW, groundDomeH, overlap, false);
    drawFeatheredPanel(ctx, groundImg, tileW * 0.5 - overlap, groundStartY, panelW, groundDomeH, overlap, false);

    const groundHarmony = ctx.createLinearGradient(0, groundStartY, 0, height);
    groundHarmony.addColorStop(0, 'rgba(16, 13, 12, 0.35)');
    groundHarmony.addColorStop(0.55, 'rgba(12, 11, 13, 0.45)');
    groundHarmony.addColorStop(0.88, 'rgba(9, 8, 11, 0.85)');
    groundHarmony.addColorStop(1, 'rgba(8, 8, 10, 0.96)');
    ctx.fillStyle = groundHarmony;
    ctx.fillRect(0, groundStartY, width, groundDomeH);

    // 2. Combine all three showcase scenes + ancient hazardous canyon around the 360° sphere
    for (let q = 0; q < 4; q++) {
      drawFeatheredPanel(
        ctx,
        canyonImg,
        q * tileW - overlap,
        bandY,
        panelW,
        tileH,
        overlap,
        q % 2 === 1,
        topFeather,
        bottomFeather,
      );
    }

    // Opposite Back Quadrant (u = 0.75, x = 3 * tileW): Ancient hazardous canyon bridging the circle
    drawFeatheredPanel(
      ctx,
      canyonImg,
      tileW * 2.5 - overlap,
      bandY,
      panelW,
      tileH,
      overlap,
      false,
      topFeather,
      bottomFeather,
    );

    // Left Turn Quadrant (u = 0.0 / 1.0, wrapped cleanly at x = 0 & x = width): B.A.T.S.H.I.E.L.D. System Diagram
    drawFeatheredPanel(
      ctx,
      shieldImg,
      -Math.round(sceneW / 2),
      sceneY,
      sceneW,
      sceneH,
      sceneSideFade,
      false,
      sceneTopFeather,
      bottomFeather,
    );
    drawFeatheredPanel(
      ctx,
      shieldImg,
      width - Math.round(sceneW / 2),
      sceneY,
      sceneW,
      sceneH,
      sceneSideFade,
      false,
      sceneTopFeather,
      bottomFeather,
    );

    // Right Turn Quadrant (u = 0.50, x = 2 * tileW): Inverter Battery Blast Scene
    drawFeatheredPanel(
      ctx,
      inverterImg,
      tileW * 2 - Math.round(sceneW / 2),
      sceneY,
      sceneW,
      sceneH,
      sceneSideFade,
      false,
      sceneTopFeather,
      bottomFeather,
    );

    // Main Front Quadrant (u = 0.25, x = tileW): Toto Blast Family Hazard Scene
    drawFeatheredPanel(
      ctx,
      frontImg,
      tileW - Math.round(sceneW / 2),
      sceneY,
      sceneW,
      sceneH,
      sceneSideFade,
      false,
      sceneTopFeather,
      bottomFeather,
    );
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.mapping = THREE.EquirectangularReflectionMapping;
  texture.needsUpdate = true;
  return texture;
}

export interface HeroSectionProps {
  embedded?: boolean;
  renderActive?: boolean;
  interactive?: boolean;
  onLoadProgress?: (fraction: number) => void;
  onReady?: () => void;
  onOrbitChange?: (isOrbiting: boolean) => void;
}

export function HeroSection({
  embedded = false,
  renderActive = true,
  interactive = true,
  onLoadProgress,
  onReady,
  onOrbitChange,
}: HeroSectionProps = {}) {
  const { copy } = useLanguage();
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglFailed, setWebglFailed] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const renderActiveRef = useRef<boolean>(renderActive);
  const resumeLoopRef = useRef<(() => void) | null>(null);
  const onLoadProgressRef = useRef<((fraction: number) => void) | undefined>(onLoadProgress);
  const onReadyRef = useRef<(() => void) | undefined>(onReady);
  const onOrbitChangeRef = useRef<((isOrbiting: boolean) => void) | undefined>(onOrbitChange);

  renderActiveRef.current = renderActive;
  onLoadProgressRef.current = onLoadProgress;
  onReadyRef.current = onReady;
  onOrbitChangeRef.current = onOrbitChange;

  useEffect(() => {
    if (renderActive) {
      resumeLoopRef.current?.();
    }
  }, [renderActive]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches;

    const isSoftwareGl = (() => {
      try {
        const probeCanvas = document.createElement('canvas');
        const gl = probeCanvas.getContext('webgl2');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return isSoftwareRendererString(gpu);
      } catch {
        return true;
      }
    })();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglFailed(true);
      setIsLoading(false);
      onLoadProgressRef.current?.(1);
      onReadyRef.current?.();
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2),
    );
    renderer.setSize(
      container.clientWidth || window.innerWidth,
      Math.max(1, container.clientHeight || window.innerHeight),
    );
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x04070e);

    const initialW = container.clientWidth || window.innerWidth;
    const initialH = Math.max(1, container.clientHeight || window.innerHeight);
    const camera = new THREE.PerspectiveCamera(
      getInitialFov(initialW, initialH),
      initialW / initialH,
      0.1,
      200,
    );
    camera.position.set(0, 0, 0.15);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 0, 0);
    controls.enableZoom = false;
    controls.enablePan = false;
    controls.enableDamping = !isSoftwareGl && !prefersReducedMotion;
    controls.dampingFactor = 0.06;
    controls.rotateSpeed = -0.42;
    controls.minPolarAngle = Math.PI * 0.24;
    controls.maxPolarAngle = Math.PI * 0.68;
    controls.autoRotate = false;
    controls.update();
    // Apply pan-y after OrbitControls attaches so mobile vertical scroll passes through
    renderer.domElement.style.touchAction = 'pan-y';

    const handleOrbitStart = () => {
      onOrbitChangeRef.current?.(true);
    };
    const handleOrbitEnd = () => {
      onOrbitChangeRef.current?.(false);
    };
    controls.addEventListener('start', handleOrbitStart);
    controls.addEventListener('end', handleOrbitEnd);

    const handleContextLost = (event: Event) => {
      event.preventDefault();
      setWebglFailed(true);
      setIsLoading(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);

    const sphereGeo = new THREE.SphereGeometry(60, 64, 40);
    sphereGeo.scale(-1, 1, 1);
    const sphereMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
    });
    const sphereMesh = new THREE.Mesh(sphereGeo, sphereMat);
    sphereMesh.rotation.y = Math.PI;
    scene.add(sphereMesh);

    const emberCount = 110;
    const emberPositions = new Float32Array(emberCount * 3);
    const emberSpeeds = new Float32Array(emberCount);
    for (let i = 0; i < emberCount; i++) {
      const angle = Math.random() * Math.PI * 2;
      const radius = 14 + Math.random() * 24;
      emberPositions[i * 3] = Math.cos(angle) * radius;
      emberPositions[i * 3 + 1] = -6 + Math.random() * 20;
      emberPositions[i * 3 + 2] = Math.sin(angle) * radius;
      emberSpeeds[i] = 0.5 + Math.random() * 1.4;
    }
    const emberGeo = new THREE.BufferGeometry();
    emberGeo.setAttribute(
      'position',
      new THREE.BufferAttribute(emberPositions, 3),
    );
    const emberMat = new THREE.PointsMaterial({
      color: 0xf59e0b,
      size: 0.24,
      transparent: true,
      opacity: 0.7,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const embers = new THREE.Points(emberGeo, emberMat);
    scene.add(embers);

    let loadedTexture: THREE.CanvasTexture | null = null;
    let disposed = false;

    const heroSources = [
      FRONT_PANORAMA_SRC,
      INVERTER_BLAST_SRC,
      SHIELD_DIAGRAM_SRC,
      CANYON_SIDE_SRC,
      SKY_DOME_SRC,
      GROUND_DOME_SRC,
    ];
    let loadedCount = 0;
    const trackHeroImage = (src: string) =>
      loadImage(src).then((img) => {
        if (!disposed) {
          loadedCount += 1;
          onLoadProgressRef.current?.(Math.min(0.92, (loadedCount / heroSources.length) * 0.92));
        }
        return img;
      });

    Promise.all(heroSources.map(trackHeroImage))
      .then(([frontImg, inverterImg, shieldImg, canyonImg, skyImg, groundImg]) => {
        if (disposed) return;
        loadedTexture = buildMultiScene360Texture(
          frontImg,
          inverterImg,
          shieldImg,
          canyonImg,
          skyImg,
          groundImg,
          renderer.capabilities.maxTextureSize,
        );
        loadedTexture.anisotropy = Math.min(
          4,
          renderer.capabilities.getMaxAnisotropy(),
        );
        sphereMat.map = loadedTexture;
        sphereMat.needsUpdate = true;
        setIsLoading(false);
        onLoadProgressRef.current?.(1);
        onReadyRef.current?.();
      })
      .catch(() => {
        if (!disposed) {
          setWebglFailed(true);
          setIsLoading(false);
          onLoadProgressRef.current?.(1);
          onReadyRef.current?.();
        }
      });

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = Math.max(1, container.clientHeight);
      if (w === 0) return;
      camera.fov = getInitialFov(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);
    const resizeObserver =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(handleResize)
        : null;
    resizeObserver?.observe(container);

    let lastTickTime = performance.now();
    let rafId: number | null = null;
    let timeoutId: number | null = null;
    let activeSync: WebGLSync | null = null;
    let isInViewport = true;

    const cancelScheduledFrame = () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
      if (timeoutId !== null) {
        window.clearTimeout(timeoutId);
        timeoutId = null;
      }
    };

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) ?? null;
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
    }

    function tick() {
      rafId = null;
      if (disposed || !isInViewport || !renderActiveRef.current) return;
      const now = performance.now();
      const delta = Math.min(0.05, (now - lastTickTime) / 1000);
      lastTickTime = now;

      if (!prefersReducedMotion) {
        const posAttr = emberGeo.getAttribute('position') as THREE.BufferAttribute;
        const arr = posAttr.array as Float32Array;
        for (let i = 0; i < emberCount; i++) {
          arr[i * 3 + 1] += emberSpeeds[i] * delta;
          if (arr[i * 3 + 1] > 14) {
            arr[i * 3 + 1] = -6;
          }
        }
        posAttr.needsUpdate = true;
        embers.rotation.y += delta * 0.03;
      }

      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        rafId = window.requestAnimationFrame(tick);
      }
    }

    resumeLoopRef.current = () => {
      if (disposed || !isInViewport || !renderActiveRef.current) return;
      if (rafId === null && timeoutId === null) {
        lastTickTime = performance.now();
        tick();
      }
    };

    const visObserver =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            (entries) => {
              const nowInView = entries[0]?.isIntersecting ?? true;
              if (nowInView && !isInViewport && !disposed) {
                isInViewport = true;
                if (renderActiveRef.current) {
                  lastTickTime = performance.now();
                  tick();
                }
              } else if (!nowInView && isInViewport) {
                isInViewport = false;
                cancelScheduledFrame();
              }
            },
            {rootMargin: '250px'},
          )
        : null;
    visObserver?.observe(container);

    if (renderActiveRef.current) {
      tick();
    }

    return () => {
      disposed = true;
      resumeLoopRef.current = null;
      visObserver?.disconnect();
      cancelScheduledFrame();
      if (activeSync) {
        const gl = renderer.getContext() as WebGL2RenderingContext;
        gl.deleteSync?.(activeSync);
        activeSync = null;
      }
      window.removeEventListener('resize', handleResize);
      resizeObserver?.disconnect();
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      controls.removeEventListener('start', handleOrbitStart);
      controls.removeEventListener('end', handleOrbitEnd);
      onOrbitChangeRef.current?.(false);
      controls.dispose();
      sphereGeo.dispose();
      sphereMat.dispose();
      emberGeo.dispose();
      emberMat.dispose();
      if (loadedTexture) {
        loadedTexture.dispose();
      }
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <section
      id="panorama-360"
      aria-hidden={!interactive}
      data-panorama-state={webglFailed ? 'fallback' : isLoading ? 'loading' : 'ready'}
      className={`relative w-full ${embedded ? 'h-full' : 'h-[100dvh]'} overflow-hidden bg-[#04070e]`}
      style={{ pointerEvents: interactive ? 'auto' : 'none' }}
    >
      <div
        ref={mountRef}
        data-testid="hero-panorama-canvas"
        aria-label={copy.stage1.canvasAria}
        className="absolute inset-0 w-full h-full z-0 cursor-grab active:cursor-grabbing"
      />

      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 z-10 bg-[#04070e] transition-opacity duration-500 ${
          isLoading && !webglFailed ? 'opacity-100' : 'opacity-0'
        }`}
      />

      {webglFailed && (
        <img
          src={FRONT_PANORAMA_SRC}
          alt={copy.stage1.fallbackAlt}
          referrerPolicy="no-referrer"
          className="pointer-events-none absolute inset-0 z-0 h-full w-full object-cover object-[50%_25%]"
        />
      )}

      {/* Subtle Obsidian Horizon Feather blending Stage 1 seamlessly into Stage 2 */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-28 z-10 bg-gradient-to-t from-[#04070e] via-[#04070e]/55 to-transparent"
      />

      {/* Clean Obsidian, Brushed-Gold & Cyan Hero Brand Anchor */}
      <div className="pointer-events-none absolute inset-x-0 top-[max(56px,calc(env(safe-area-inset-top)+44px))] sm:top-[max(24px,env(safe-area-inset-top))] z-20 flex justify-center px-4 select-none">
        <div
          className="inline-flex flex-col items-center max-w-[min(92vw,420px)] px-5 py-2 rounded-xl border border-[#C89E4C]/45 bg-[#04070e]/80 backdrop-blur-md shadow-[0_12px_32px_rgba(0,0,0,0.65)]"
          style={{
            boxShadow:
              '0 12px 32px rgba(0, 0, 0, 0.65), 0 0 24px rgba(34, 243, 255, 0.14), inset 0 1px 0 rgba(229, 193, 108, 0.24)',
          }}
        >
          <h1
            className="font-display text-xl sm:text-2xl md:text-[1.75rem] font-bold tracking-[0.14em] leading-none"
            style={{
              background: 'linear-gradient(180deg, #FFFFFF 15%, #E5C16C 68%, #C89E4C 100%)',
              WebkitBackgroundClip: 'text',
              backgroundClip: 'text',
              color: 'transparent',
            }}
          >
            BatShield
          </h1>
          <div
            aria-hidden="true"
            className="mt-1.5 h-[2px] w-14 rounded-full"
            style={{
              background: 'linear-gradient(90deg, #C89E4C 0%, #22f3ff 50%, #C89E4C 100%)',
            }}
          />
          <p className="mt-1.5 text-center text-[11px] sm:text-xs font-medium tracking-[0.04em] text-[#CBD5E1]/90 leading-snug">
            {copy.stage1.tagline}
          </p>
        </div>
      </div>
    </section>
  );
}
