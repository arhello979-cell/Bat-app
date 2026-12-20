import * as THREE from 'three';
import type { ProceduralTextures } from './textures';

export type HotspotId = 'battery' | 'sensors' | 'relay' | 'bimetallic' | 'telemetry';

export interface BatshieldSceneRefs {
  root: THREE.Group;
  shieldLidGroup: THREE.Group;
  sensorPodGroup: THREE.Group;
  relayArmature: THREE.Mesh;
  relayIndicatorMat: THREE.MeshStandardMaterial;
  bimetallicStrip: THREE.Mesh;
  bimetallicIndicatorMat: THREE.MeshStandardMaterial;
  batterySwellingMesh: THREE.Mesh;
  batteryGlowMat: THREE.MeshStandardMaterial;
  totoGroup: THREE.Group;
  inverterGroup: THREE.Group;
  flowParticles: THREE.InstancedMesh;
  flowCurve: THREE.CatmullRomCurve3;
  interactables: THREE.Object3D[];
}

function makeContactShadow(textures: ProceduralTextures, radius: number): THREE.Mesh {
  const geo = new THREE.CircleGeometry(radius, 32);
  const mat = new THREE.MeshBasicMaterial({
    map: textures.contactShadowMap,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.015;
  return mesh;
}

function tagHotspot(obj: THREE.Object3D, hotspotId: HotspotId) {
  obj.userData.hotspotId = hotspotId;
  obj.traverse((child) => {
    child.userData.hotspotId = hotspotId;
  });
}

export function buildBatshieldSceneModels(
  textures: ProceduralTextures,
  isSoftwareGl: boolean,
): BatshieldSceneRefs {
  const root = new THREE.Group();
  const interactables: THREE.Object3D[] = [];

  // Shared PBR material palette (varying roughness >= 0.25 across adjacent parts)
  const matteRubberMat = new THREE.MeshStandardMaterial({
    color: 0x181d26,
    roughness: 0.85,
    metalness: 0.05,
  });
  const brushedAlumMat = new THREE.MeshPhysicalMaterial({
    color: 0x8b98a9,
    roughness: 0.24,
    metalness: 0.88,
    roughnessMap: textures.brushedMetalRoughness,
    anisotropy: 0.75,
  });
  const darkAnodizedMat = new THREE.MeshStandardMaterial({
    color: 0x1c2536,
    roughness: 0.48,
    metalness: 0.65,
  });
  const copperMat = new THREE.MeshStandardMaterial({
    color: 0xd97736,
    roughness: 0.22,
    metalness: 0.92,
  });
  const ceramicMat = new THREE.MeshStandardMaterial({
    color: 0xd9dfe8,
    roughness: 0.65,
    metalness: 0.04,
  });
  const steelMat = new THREE.MeshStandardMaterial({
    color: 0xc2cbd6,
    roughness: 0.2,
    metalness: 0.94,
  });
  const acrylicCoverMat = new THREE.MeshPhysicalMaterial({
    color: 0x88b4e6,
    roughness: 0.12,
    metalness: 0.05,
    transmission: isSoftwareGl ? 0 : 0.78,
    transparent: true,
    opacity: isSoftwareGl ? 0.32 : 0.92,
    ior: 1.49,
    thickness: 0.3,
    clearcoat: 1.0,
    depthWrite: false,
  });

  // -------------------------------------------------------------------------
  // 0. Studio Workbench Plinth & Garage Floor
  // -------------------------------------------------------------------------
  const floorMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.floorColorMap,
    bumpMap: textures.floorBumpMap,
    bumpScale: 0.02,
    roughness: 0.82,
    metalness: 0.08,
  });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(42, 42), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  root.add(floor);

  // Heavy steel & phenolic workbench platform
  const benchGroup = new THREE.Group();
  const benchTopShape = new THREE.Shape();
  benchTopShape.moveTo(-4.4, -2.0);
  benchTopShape.lineTo(4.4, -2.0);
  benchTopShape.lineTo(4.4, 2.0);
  benchTopShape.lineTo(-4.4, 2.0);
  benchTopShape.closePath();

  const benchTopGeo = new THREE.ExtrudeGeometry(benchTopShape, {
    depth: 0.14,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.03,
    bevelSegments: 2,
  });
  benchTopGeo.rotateX(Math.PI / 2);
  const benchTop = new THREE.Mesh(benchTopGeo, darkAnodizedMat);
  benchTop.position.y = 0.86;
  benchTop.receiveShadow = true;
  benchTop.castShadow = true;
  benchGroup.add(benchTop);

  // 4 tubular bench legs grounded at y = 0
  const legGeo = new THREE.CylinderGeometry(0.07, 0.07, 0.76, 16);
  const legCoords: Array<[number, number]> = [
    [-4.0, -1.65],
    [4.0, -1.65],
    [-4.0, 1.65],
    [4.0, 1.65],
  ];
  for (const [lx, lz] of legCoords) {
    const leg = new THREE.Mesh(legGeo, brushedAlumMat);
    leg.position.set(lx, 0.38, lz);
    leg.castShadow = true;
    benchGroup.add(leg);
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.06, 16), matteRubberMat);
    foot.position.set(lx, 0.03, lz);
    benchGroup.add(foot);
  }
  const benchShadow = makeContactShadow(textures, 4.9);
  benchGroup.add(benchShadow);
  root.add(benchGroup);

  const benchSurfaceY = 0.89;

  // -------------------------------------------------------------------------
  // 1. AC/DC Charger Module (Left on Bench, x = -2.8)
  // -------------------------------------------------------------------------
  const chargerGroup = new THREE.Group();
  chargerGroup.position.set(-2.75, benchSurfaceY, 0.15);

  const chargerBodyShape = new THREE.Shape();
  chargerBodyShape.moveTo(-0.62, -0.45);
  chargerBodyShape.lineTo(0.62, -0.45);
  chargerBodyShape.lineTo(0.62, 0.45);
  chargerBodyShape.lineTo(-0.62, 0.45);
  chargerBodyShape.closePath();
  const chargerBodyGeo = new THREE.ExtrudeGeometry(chargerBodyShape, {
    depth: 0.56,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.03,
    bevelSegments: 2,
  });
  chargerBodyGeo.rotateX(-Math.PI / 2);
  const chargerBody = new THREE.Mesh(chargerBodyGeo, darkAnodizedMat);
  chargerBody.position.y = 0.03;
  chargerBody.castShadow = true;
  chargerBody.receiveShadow = true;
  chargerGroup.add(chargerBody);

  // Cooling fins on top of charger
  const finGeo = new THREE.BoxGeometry(1.08, 0.06, 0.04);
  for (let i = -4; i <= 4; i += 1) {
    const fin = new THREE.Mesh(finGeo, brushedAlumMat);
    fin.position.set(0, 0.65, i * 0.09);
    fin.castShadow = true;
    chargerGroup.add(fin);
  }

  // Front meter faceplate + output terminals
  const chargerFace = new THREE.Mesh(
    new THREE.BoxGeometry(0.85, 0.24, 0.04),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.35, metalness: 0.2 }),
  );
  chargerFace.position.set(0, 0.34, 0.47);
  chargerGroup.add(chargerFace);

  const termGeo = new THREE.CylinderGeometry(0.05, 0.05, 0.14, 16);
  termGeo.rotateZ(Math.PI / 2);
  const chargerOutPos = new THREE.Mesh(termGeo, copperMat);
  chargerOutPos.position.set(0.68, 0.24, 0.12);
  chargerGroup.add(chargerOutPos);
  const chargerOutNeg = new THREE.Mesh(termGeo, steelMat);
  chargerOutNeg.position.set(0.68, 0.24, -0.14);
  chargerGroup.add(chargerOutNeg);
  root.add(chargerGroup);

  // -------------------------------------------------------------------------
  // 2. B.A.T.S.H.I.E.L.D. Core Protection Unit (Center, x = -0.35)
  // -------------------------------------------------------------------------
  const unitGroup = new THREE.Group();
  unitGroup.position.set(-0.35, benchSurfaceY, 0.15);

  // Base heatsink tray
  const trayShape = new THREE.Shape();
  trayShape.moveTo(-1.05, -0.78);
  trayShape.lineTo(1.05, -0.78);
  trayShape.lineTo(1.05, 0.78);
  trayShape.lineTo(-1.05, 0.78);
  trayShape.closePath();
  const trayGeo = new THREE.ExtrudeGeometry(trayShape, {
    depth: 0.12,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.025,
    bevelSegments: 2,
  });
  trayGeo.rotateX(-Math.PI / 2);
  const unitBaseTray = new THREE.Mesh(trayGeo, brushedAlumMat);
  unitBaseTray.position.y = 0.025;
  unitBaseTray.castShadow = true;
  unitBaseTray.receiveShadow = true;
  unitGroup.add(unitBaseTray);

  // PCB Motherboard seated inside tray
  const pcbMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.pcbMap,
    roughness: 0.45,
    metalness: 0.15,
  });
  const pcbBoard = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.05, 1.38), pcbMat);
  pcbBoard.position.y = 0.17;
  pcbBoard.castShadow = true;
  pcbBoard.receiveShadow = true;
  unitGroup.add(pcbBoard);

  // 2A. Multi-Signal Sensor Array + Signal Conditioning Resistors (Front-Left of PCB)
  const sensorPodGroup = new THREE.Group();
  sensorPodGroup.position.set(-0.45, 0.2, 0.26);

  // Pull-up & voltage-divider resistor bank (4 axial resistors with metallic leads)
  const resistorMat = new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.55, metalness: 0.1 });
  const bandMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.4, metalness: 0.3 });
  for (let r = 0; r < 4; r += 1) {
    const rx = -0.3 + r * 0.16;
    const resBody = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.14, 12), resistorMat);
    resBody.rotation.z = Math.PI / 2;
    resBody.position.set(rx, 0.05, 0.22);
    sensorPodGroup.add(resBody);

    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.027, 0.027, 0.03, 12), bandMat);
    band.rotation.z = Math.PI / 2;
    band.position.set(rx, 0.05, 0.22);
    sensorPodGroup.add(band);
  }

  // Hall-effect current sensing toroid
  const currentToroid = new THREE.Mesh(
    new THREE.TorusGeometry(0.11, 0.035, 14, 28),
    new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.38, metalness: 0.45 }),
  );
  currentToroid.position.set(-0.28, 0.16, -0.18);
  currentToroid.castShadow = true;
  sensorPodGroup.add(currentToroid);

  // Perforated gas sensor mesh dome
  const gasSensorBase = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.06, 20), darkAnodizedMat);
  gasSensorBase.position.set(0.06, 0.03, -0.14);
  sensorPodGroup.add(gasSensorBase);
  const gasSensorMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.14, 20), steelMat);
  gasSensorMesh.position.set(0.06, 0.13, -0.14);
  gasSensorMesh.castShadow = true;
  sensorPodGroup.add(gasSensorMesh);

  // Thermal & physical stress sensor bridge
  const stressBridge = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.08, 0.12), ceramicMat);
  stressBridge.position.set(0.36, 0.06, -0.04);
  sensorPodGroup.add(stressBridge);

  tagHotspot(sensorPodGroup, 'sensors');
  interactables.push(sensorPodGroup);
  unitGroup.add(sensorPodGroup);

  // 2B. Active Relay Cutoff Module (Center-Right of PCB)
  const relayGroup = new THREE.Group();
  relayGroup.position.set(0.38, 0.2, -0.25);

  const relayBase = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.08, 0.42), darkAnodizedMat);
  relayBase.position.y = 0.04;
  relayBase.castShadow = true;
  relayGroup.add(relayBase);

  const relayCoil = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.22, 20), copperMat);
  relayCoil.position.set(-0.1, 0.18, 0);
  relayCoil.castShadow = true;
  relayGroup.add(relayCoil);

  // Moving contact armature (pivots up when tripped)
  const relayArmature = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.03, 0.09), steelMat);
  relayArmature.position.set(0.08, 0.31, 0);
  relayGroup.add(relayArmature);

  const relayIndicatorMat = new THREE.MeshStandardMaterial({
    color: 0x10b981,
    emissive: 0x10b981,
    emissiveIntensity: 0.7,
    roughness: 0.25,
    metalness: 0.1,
  });
  const relayLed = new THREE.Mesh(new THREE.SphereGeometry(0.045, 16, 16), relayIndicatorMat);
  relayLed.position.set(0.18, 0.14, 0.14);
  relayGroup.add(relayLed);

  tagHotspot(relayGroup, 'relay');
  interactables.push(relayGroup);
  unitGroup.add(relayGroup);

  // 2C. Independent 60°C Normally Closed Bi-Metallic Thermal Switch Fail-Safe (Right-Front of PCB)
  const bimetallicGroup = new THREE.Group();
  bimetallicGroup.position.set(0.45, 0.2, 0.32);

  const ceramicInsulator = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.08, 24), ceramicMat);
  ceramicInsulator.position.y = 0.04;
  ceramicInsulator.castShadow = true;
  bimetallicGroup.add(ceramicInsulator);

  // Contact posts
  const postLeft = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.16, 14), copperMat);
  postLeft.position.set(-0.14, 0.12, 0);
  bimetallicGroup.add(postLeft);
  const postRight = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.16, 14), copperMat);
  postRight.position.set(0.14, 0.12, 0);
  bimetallicGroup.add(postRight);

  // Bi-metallic strip (lifts/bends at >= 60°C!)
  const bimetallicStrip = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.025, 0.09),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.2, metalness: 0.92 }),
  );
  bimetallicStrip.position.set(0, 0.21, 0);
  bimetallicGroup.add(bimetallicStrip);

  const bimetallicIndicatorMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.6,
    roughness: 0.3,
  });
  const bimetalRing = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.018, 12, 28), bimetallicIndicatorMat);
  bimetalRing.rotation.x = Math.PI / 2;
  bimetalRing.position.y = 0.08;
  bimetallicGroup.add(bimetalRing);

  tagHotspot(bimetallicGroup, 'bimetallic');
  interactables.push(bimetallicGroup);
  unitGroup.add(bimetallicGroup);

  // 2D. Smoked Acrylic Protective Cover + Fasteners (Explodable Lid)
  const shieldLidGroup = new THREE.Group();
  shieldLidGroup.position.set(0, 0.2, 0);

  const lidFrame = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.36, 1.48), acrylicCoverMat);
  lidFrame.position.y = 0.28;
  lidFrame.renderOrder = 5;
  shieldLidGroup.add(lidFrame);

  // Corner brass standoffs
  const standoffGeo = new THREE.CylinderGeometry(0.03, 0.03, 0.42, 12);
  for (const [sx, sz] of [
    [-0.95, -0.68],
    [0.95, -0.68],
    [-0.95, 0.68],
    [0.95, 0.68],
  ]) {
    const bolt = new THREE.Mesh(standoffGeo, copperMat);
    bolt.position.set(sx, 0.22, sz);
    shieldLidGroup.add(bolt);
  }
  unitGroup.add(shieldLidGroup);
  root.add(unitGroup);

  // -------------------------------------------------------------------------
  // 3. Battery Pack + Toto / Inverter Context Rig (Right on Bench, x = 2.45)
  // -------------------------------------------------------------------------
  const batteryGroup = new THREE.Group();
  batteryGroup.position.set(2.45, benchSurfaceY, 0.15);

  const batteryCaseShape = new THREE.Shape();
  batteryCaseShape.moveTo(-0.85, -0.58);
  batteryCaseShape.lineTo(0.85, -0.58);
  batteryCaseShape.lineTo(0.85, 0.58);
  batteryCaseShape.lineTo(-0.85, 0.58);
  batteryCaseShape.closePath();
  const batteryCaseGeo = new THREE.ExtrudeGeometry(batteryCaseShape, {
    depth: 0.78,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.04,
    bevelSegments: 2,
  });
  batteryCaseGeo.rotateX(-Math.PI / 2);
  const batteryCase = new THREE.Mesh(batteryCaseGeo, matteRubberMat);
  batteryCase.position.y = 0.04;
  batteryCase.castShadow = true;
  batteryCase.receiveShadow = true;
  batteryGroup.add(batteryCase);

  // Thermal stress swelling / glow overlay mesh on casing
  const batteryGlowMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    emissive: 0x000000,
    emissiveIntensity: 0,
    roughness: 0.55,
    metalness: 0.2,
  });
  const batterySwellingMesh = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.62, 1.14), batteryGlowMat);
  batterySwellingMesh.position.y = 0.44;
  batteryGroup.add(batterySwellingMesh);

  // Battery terminal posts & copper busbars
  const battTopCap = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.08, 1.12), darkAnodizedMat);
  battTopCap.position.y = 0.86;
  battTopCap.castShadow = true;
  batteryGroup.add(battTopCap);

  const posPost = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 0.07, 0.14, 16),
    new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.35, metalness: 0.6 }),
  );
  posPost.position.set(-0.55, 0.95, 0.3);
  batteryGroup.add(posPost);

  const negPost = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.14, 16), steelMat);
  negPost.position.set(-0.55, 0.95, -0.3);
  batteryGroup.add(negPost);

  tagHotspot(batteryGroup, 'battery');
  interactables.push(batteryGroup);
  root.add(batteryGroup);

  // 3A. Toto E-Rickshaw Rear Charging Frame (grounded beside bench at x = 3.95, y = 0)
  const totoGroup = new THREE.Group();
  totoGroup.position.set(3.95, 0, -0.55);
  totoGroup.rotation.y = -0.35;

  // Rear tire & spoked rim
  const tireMesh = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.15, 18, 36), matteRubberMat);
  tireMesh.position.set(0, 0.71, 0.95);
  tireMesh.castShadow = true;
  totoGroup.add(tireMesh);
  const rimMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.41, 0.41, 0.14, 24), brushedAlumMat);
  rimMesh.rotation.x = Math.PI / 2;
  rimMesh.position.set(0, 0.71, 0.95);
  totoGroup.add(rimMesh);

  // Tubular e-rickshaw canopy frame
  const totoFrameCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.7, 0.72, -0.7),
    new THREE.Vector3(-0.7, 2.35, -0.7),
    new THREE.Vector3(0.7, 2.35, -0.7),
    new THREE.Vector3(0.7, 2.35, 0.8),
    new THREE.Vector3(0.7, 0.72, 0.8),
  ]);
  const totoFrameTube = new THREE.Mesh(
    new THREE.TubeGeometry(totoFrameCurve, 32, 0.045, 12, false),
    new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.42, metalness: 0.55 }),
  );
  totoFrameTube.castShadow = true;
  totoGroup.add(totoFrameTube);

  // Toto canvas roof canopy
  const totoRoof = new THREE.Mesh(
    new THREE.BoxGeometry(1.55, 0.08, 1.7),
    new THREE.MeshStandardMaterial({ color: 0x115e59, roughness: 0.88, metalness: 0.04 }),
  );
  totoRoof.position.set(0, 2.4, 0.05);
  totoRoof.castShadow = true;
  totoGroup.add(totoRoof);
  totoGroup.add(makeContactShadow(textures, 1.65));
  root.add(totoGroup);

  // 3B. Home Backup Inverter Wall Unit (behind bench, visible when rigType === 'inverter')
  const inverterGroup = new THREE.Group();
  inverterGroup.position.set(2.45, 0, -2.05);
  inverterGroup.visible = false;

  const wallColumn = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 3.1, 0.28),
    new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.85, metalness: 0.05 }),
  );
  wallColumn.position.set(0, 1.55, -0.15);
  wallColumn.receiveShadow = true;
  inverterGroup.add(wallColumn);

  const inverterBox = new THREE.Mesh(
    new THREE.BoxGeometry(1.3, 0.9, 0.44),
    new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: 0.38, metalness: 0.35 }),
  );
  inverterBox.position.set(0, 1.95, 0.2);
  inverterBox.castShadow = true;
  inverterGroup.add(inverterBox);

  const inverterDisplay = new THREE.Mesh(
    new THREE.BoxGeometry(0.65, 0.22, 0.04),
    new THREE.MeshStandardMaterial({ color: 0x090d16, roughness: 0.2, metalness: 0.1 }),
  );
  inverterDisplay.position.set(0, 2.08, 0.42);
  inverterGroup.add(inverterDisplay);
  inverterGroup.add(makeContactShadow(textures, 1.4));
  root.add(inverterGroup);

  // -------------------------------------------------------------------------
  // 4. Desktop Telemetry Display Station (Rear Left on Bench, elevated clear of lid)
  // -------------------------------------------------------------------------
  const telemetryGroup = new THREE.Group();
  telemetryGroup.position.set(-2.1, benchSurfaceY, -1.2);
  telemetryGroup.rotation.y = 0.36;

  const standBase = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.05, 24), brushedAlumMat);
  standBase.position.y = 0.025;
  telemetryGroup.add(standBase);
  const standNeck = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.62, 0.08), darkAnodizedMat);
  standNeck.position.set(0, 0.34, -0.08);
  telemetryGroup.add(standNeck);
  const monitorFrame = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.9, 0.06), darkAnodizedMat);
  monitorFrame.position.set(0, 0.85, 0);
  monitorFrame.castShadow = true;
  telemetryGroup.add(monitorFrame);

  const screenMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(1.32, 0.8),
    new THREE.MeshBasicMaterial({ map: textures.telemetryTexture }),
  );
  screenMesh.position.set(0, 0.85, 0.035);
  telemetryGroup.add(screenMesh);

  tagHotspot(telemetryGroup, 'telemetry');
  interactables.push(telemetryGroup);
  root.add(telemetryGroup);

  // -------------------------------------------------------------------------
  // 5. Heavy Power Cables + Animated Energy Flow Particles (InstancedMesh)
  // -------------------------------------------------------------------------
  const flowCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-2.05, benchSurfaceY + 0.24, 0.27), // Charger out
    new THREE.Vector3(-1.45, benchSurfaceY + 0.22, 0.27), // Into B.A.T.S.H.I.E.L.D.
    new THREE.Vector3(-0.35, benchSurfaceY + 0.24, 0.15), // Across PCB bus
    new THREE.Vector3(0.03, benchSurfaceY + 0.32, -0.1), // Through Active Relay
    new THREE.Vector3(0.1, benchSurfaceY + 0.32, 0.47), // Through 60C Bi-Metallic Switch
    new THREE.Vector3(0.95, benchSurfaceY + 0.34, 0.45), // Out of B.A.T.S.H.I.E.L.D.
    new THREE.Vector3(1.9, benchSurfaceY + 0.95, 0.45), // Into Battery Pos Terminal
  ]);

  const cableTube = new THREE.Mesh(
    new THREE.TubeGeometry(flowCurve, 64, 0.04, 12, false),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.72, metalness: 0.15 }),
  );
  cableTube.castShadow = true;
  root.add(cableTube);

  // Return ground wire
  const returnCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(1.9, benchSurfaceY + 0.95, -0.15),
    new THREE.Vector3(0.95, benchSurfaceY + 0.24, -0.15),
    new THREE.Vector3(-1.45, benchSurfaceY + 0.24, -0.05),
    new THREE.Vector3(-2.05, benchSurfaceY + 0.24, 0.01),
  ]);
  const returnCable = new THREE.Mesh(
    new THREE.TubeGeometry(returnCurve, 32, 0.035, 10, false),
    matteRubberMat,
  );
  returnCable.castShadow = true;
  root.add(returnCable);

  const particleCount = 28;
  const particleGeo = new THREE.SphereGeometry(0.055, 12, 12);
  const particleMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
  const flowParticles = new THREE.InstancedMesh(particleGeo, particleMat, particleCount);
  flowParticles.frustumCulled = false;
  root.add(flowParticles);

  return {
    root,
    shieldLidGroup,
    sensorPodGroup,
    relayArmature,
    relayIndicatorMat,
    bimetallicStrip,
    bimetallicIndicatorMat,
    batterySwellingMesh,
    batteryGlowMat,
    totoGroup,
    inverterGroup,
    flowParticles,
    flowCurve,
    interactables,
  };
}
