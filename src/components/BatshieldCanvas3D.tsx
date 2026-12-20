import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { buildBatshieldSceneModels, type HotspotId } from '../scene/models';
import { createProceduralTextures, drawTelemetryScreen } from '../scene/textures';
import type { SimulationSnapshot, RigType } from '../utils/simulation';

interface BatshieldCanvas3DProps {
  snapshot: SimulationSnapshot;
  rigType?: RigType;
  explodedAmount?: number;
  activeHotspot?: HotspotId | null;
  onSelectHotspot?: (id: HotspotId) => void;
}

function getShowcaseFov(width: number, height: number): number {
  const aspect = width / Math.max(1, height);
  return aspect < 1 ? Math.min(74, 44 / Math.max(0.58, aspect)) : 44;
}

const CAMERA_PRESETS: Record<
  'overview' | HotspotId,
  { pos: [number, number, number]; target: [number, number, number] }
> = {
  overview: { pos: [0.55, 3.75, 6.2], target: [0.45, 1.3, -0.15] },
  battery: { pos: [3.2, 2.7, 3.1], target: [2.45, 1.35, 0.15] },
  sensors: { pos: [-1.1, 2.35, 2.25], target: [-0.75, 1.15, 0.35] },
  relay: { pos: [0.35, 2.3, 1.85], target: [0.02, 1.2, -0.1] },
  bimetallic: { pos: [0.55, 2.25, 2.15], target: [0.1, 1.2, 0.45] },
  telemetry: { pos: [-1.55, 2.55, 1.3], target: [-2.1, 1.72, -1.18] },
};

// Scratch math objects outside rAF to eliminate per-frame GC allocations
const _vec3 = new THREE.Vector3();
const _targetPos = new THREE.Vector3();
const _targetLook = new THREE.Vector3();
const _mat4 = new THREE.Matrix4();
const _scaleVec = new THREE.Vector3(1, 1, 1);
const _quat = new THREE.Quaternion();
const _pointer = new THREE.Vector2();

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export const BatshieldCanvas3D: React.FC<BatshieldCanvas3DProps> = ({
  snapshot,
  rigType = 'toto',
  explodedAmount = 0.25,
  activeHotspot = null,
  onSelectHotspot,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [contextLost, setContextLost] = useState(false);

  // Store reactive state in refs so WebGLRenderer mounts once and never tears down on UI updates
  const snapshotRef = useRef(snapshot);
  snapshotRef.current = snapshot;

  const rigTypeRef = useRef(rigType);
  rigTypeRef.current = rigType;

  const explodedRef = useRef(explodedAmount);
  explodedRef.current = explodedAmount;

  const onSelectHotspotRef = useRef(onSelectHotspot);
  onSelectHotspotRef.current = onSelectHotspot;

  const cameraTransitionRef = useRef<{
    active: boolean;
    pos: THREE.Vector3;
    target: THREE.Vector3;
  }>({
    active: false,
    pos: new THREE.Vector3(...CAMERA_PRESETS.overview.pos),
    target: new THREE.Vector3(...CAMERA_PRESETS.overview.target),
  });

  useEffect(() => {
    const preset = activeHotspot ? CAMERA_PRESETS[activeHotspot] : CAMERA_PRESETS.overview;
    cameraTransitionRef.current.pos.set(...preset.pos);
    cameraTransitionRef.current.target.set(...preset.target);
    cameraTransitionRef.current.active = true;
  }, [activeHotspot]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const bgHex = 0x0b0f17;
    scene.background = new THREE.Color(bgHex);
    scene.fog = new THREE.FogExp2(bgHex, 0.048);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(getShowcaseFov(width, height), width / height, 0.1, 80);
    camera.position.set(...CAMERA_PRESETS.overview.pos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...CAMERA_PRESETS.overview.target);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.maxPolarAngle = Math.PI * 0.48;
    controls.minDistance = 1.6;
    controls.maxDistance = 14.0;
    controls.update();

    const handleControlStart = () => {
      cameraTransitionRef.current.active = false;
    };
    controls.addEventListener('start', handleControlStart);

    // 3-Point Studio Lighting with warm/cool contrast
    const keyLight = new THREE.DirectionalLight(0xfff1dc, 2.2);
    keyLight.position.set(5.5, 8.5, 5.0);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 26;
    keyLight.shadow.camera.left = -7;
    keyLight.shadow.camera.right = 7;
    keyLight.shadow.camera.top = 7;
    keyLight.shadow.camera.bottom = -7;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const hemiFill = new THREE.HemisphereLight(0x93c5fd, 0x1e293b, 0.75);
    scene.add(hemiFill);

    const rimLight = new THREE.DirectionalLight(0x60a5fa, 0.9);
    rimLight.position.set(-6, 4.5, -5.5);
    scene.add(rimLight);

    const textures = createProceduralTextures(renderer.capabilities.getMaxAnisotropy());
    const models = buildBatshieldSceneModels(textures, isSoftwareGl);
    scene.add(models.root);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Raycasting on pointer click (never recursive over entire scene)
    const raycaster = new THREE.Raycaster();
    let pointerDownPos = { x: 0, y: 0 };
    const onPointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };
    const onPointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      if (dist > 6) return; // Ignore orbit drags
      const rect = renderer.domElement.getBoundingClientRect();
      _pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(_pointer, camera);
      const hits = raycaster.intersectObjects(models.interactables, true);
      if (hits.length > 0) {
        const hotspot = hits[0].object.userData?.hotspotId as HotspotId | undefined;
        if (hotspot) {
          onSelectHotspotRef.current?.(hotspot);
        }
      }
    };
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => {
      setContextLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = Math.max(1, container.clientHeight || window.innerHeight);
      camera.fov = getShowcaseFov(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);
    const resizeObserver =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(onResize) : null;
    resizeObserver?.observe(container);

    // State interpolation tracking
    let currentExploded = 0;
    let currentRelayRot = 0;
    let currentBimetalLift = 0;
    let flowPhase = 0;
    let lastTelemetryDraw = 0;
    let lastTime = performance.now();
    let rafId: number | null = null;
    let timeoutId: number | null = null;
    let activeSync: WebGLSync | null = null;
    let disposed = false;
    let isInViewport = true;

    const cancelScheduledFrame = () => {
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      if (timeoutId !== null) {
        clearTimeout(timeoutId);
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
      if (disposed || !isInViewport) return;
      const now = performance.now();
      const dt = Math.min((now - lastTime) / 1000, 0.1);
      lastTime = now;

      const snap = snapshotRef.current;

      // Toggle Toto vs Inverter rig visibility
      models.totoGroup.visible = rigTypeRef.current === 'toto';
      models.inverterGroup.visible = rigTypeRef.current === 'inverter';

      // Smooth exploded view lift (lid + sensor pod elevation)
      currentExploded = THREE.MathUtils.damp(currentExploded, explodedRef.current, 6, dt);
      models.shieldLidGroup.position.y = 0.2 + currentExploded * 1.15;
      models.sensorPodGroup.position.y = 0.2 + currentExploded * 0.28;

      // Smooth active relay armature (tilts up when cutoff is active)
      const targetRelayRot = snap.relayClosed ? 0 : 0.48;
      currentRelayRot = THREE.MathUtils.damp(currentRelayRot, targetRelayRot, 10, dt);
      models.relayArmature.rotation.z = currentRelayRot;
      models.relayIndicatorMat.color.setHex(snap.relayClosed ? 0x10b981 : 0xef4444);
      models.relayIndicatorMat.emissive.setHex(snap.relayClosed ? 0x10b981 : 0xef4444);

      // Smooth 60°C Bi-Metallic thermal switch deflection
      const targetBimetalLift = snap.bimetallicClosed ? 0 : 0.16;
      currentBimetalLift = THREE.MathUtils.damp(currentBimetalLift, targetBimetalLift, 8, dt);
      models.bimetallicStrip.position.y = 0.21 + currentBimetalLift;
      models.bimetallicStrip.rotation.z = currentBimetalLift * 1.8;
      models.bimetallicIndicatorMat.color.setHex(snap.bimetallicClosed ? 0x38bdf8 : 0xef4444);
      models.bimetallicIndicatorMat.emissive.setHex(snap.bimetallicClosed ? 0x38bdf8 : 0xef4444);

      // Battery thermal/stress subtle expansion & glow
      const stressScale =
        snap.safetyTier === 'THERMAL_FAILSAFE'
          ? 1.035
          : snap.casingStressIndex > 50
            ? 1.045
            : 1.0;
      const sx = THREE.MathUtils.damp(models.batterySwellingMesh.scale.x, stressScale, 5, dt);
      models.batterySwellingMesh.scale.set(sx, 1, sx);
      if (snap.batteryTempC >= 55) {
        models.batteryGlowMat.emissive.setHex(0xdc2626);
        models.batteryGlowMat.emissiveIntensity = 0.35;
      } else if (snap.safetyTier === 'ACTIVE_CUTOFF') {
        models.batteryGlowMat.emissive.setHex(0xd97706);
        models.batteryGlowMat.emissiveIntensity = 0.22;
      } else {
        models.batteryGlowMat.emissiveIntensity = 0;
      }

      // Animate InstancedMesh charge flow particles along flowCurve
      if (snap.powerFlowing) {
        flowPhase = (flowPhase + dt * 0.38) % 1;
        models.flowParticles.visible = true;
        const count = models.flowParticles.count;
        for (let i = 0; i < count; i += 1) {
          const t = (flowPhase + i / count) % 1;
          models.flowCurve.getPointAt(t, _vec3);
          _mat4.compose(_vec3, _quat, _scaleVec);
          models.flowParticles.setMatrixAt(i, _mat4);
        }
        models.flowParticles.instanceMatrix.needsUpdate = true;
      } else {
        models.flowParticles.visible = false;
      }

      // Update Desktop Telemetry Canvas Texture at <= 4Hz
      if (now - lastTelemetryDraw > 260) {
        lastTelemetryDraw = now;
        drawTelemetryScreen(textures.telemetryCanvas, textures.telemetryTexture, snap);
      }

      // Smooth damped camera preset transitions
      if (cameraTransitionRef.current.active) {
        _targetPos.copy(cameraTransitionRef.current.pos);
        _targetLook.copy(cameraTransitionRef.current.target);
        const factor = 1 - Math.exp(-5.5 * dt);
        camera.position.lerp(_targetPos, factor);
        controls.target.lerp(_targetLook, factor);
        if (
          camera.position.distanceTo(_targetPos) < 0.03 &&
          controls.target.distanceTo(_targetLook) < 0.03
        ) {
          cameraTransitionRef.current.active = false;
        }
      }

      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        rafId = requestAnimationFrame(tick);
      }
    }

    const visObserver =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            (entries) => {
              const nowInView = entries[0]?.isIntersecting ?? true;
              if (nowInView && !isInViewport && !disposed) {
                isInViewport = true;
                lastTime = performance.now();
                tick();
              } else if (!nowInView && isInViewport) {
                isInViewport = false;
                cancelScheduledFrame();
              }
            },
            {rootMargin: '200px'},
          )
        : null;
    visObserver?.observe(container);

    drawTelemetryScreen(textures.telemetryCanvas, textures.telemetryTexture, snapshotRef.current);
    tick();

    return () => {
      disposed = true;
      visObserver?.disconnect();
      cancelScheduledFrame();
      if (activeSync) {
        const gl = renderer.getContext() as WebGL2RenderingContext;
        gl.deleteSync?.(activeSync);
        activeSync = null;
      }
      window.removeEventListener('resize', onResize);
      resizeObserver?.disconnect();
      controls.removeEventListener('start', handleControlStart);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      controls.dispose();
      textures.dispose();
      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const mesh = obj as THREE.Mesh;
          mesh.geometry.dispose();
          if (Array.isArray(mesh.material)) {
            mesh.material.forEach((m) => m.dispose());
          } else {
            mesh.material.dispose();
          }
        }
      });
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div className="relative w-full h-full">
      <div
        ref={mountRef}
        data-testid="batshield-canvas-container"
        className="w-full h-full cursor-grab active:cursor-grabbing"
      />
      {contextLost && (
        <div className="absolute inset-0 bg-[#0B0F17] flex items-center justify-center p-6 text-center">
          <div className="max-w-md space-y-2 border border-slate-800 bg-[#111622] p-6 rounded-xl">
            <h3 className="text-base font-semibold text-amber-400">3D Viewport Suspended</h3>
            <p className="text-sm text-slate-300">
              WebGL context was temporarily interrupted. Reload or switch tabs to restore the 3D workbench.
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
