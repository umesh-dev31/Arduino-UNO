import * as THREE from 'three';

function createHcsr04FrontTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 456;
  const ctx = canvas.getContext('2d')!;

  // Deep blue HC-SR04 PCB
  ctx.fillStyle = '#16489c';
  ctx.fillRect(0, 0, 1024, 456);

  // Subtle copper ground-plane border
  ctx.strokeStyle = '#1e58b8';
  ctx.lineWidth = 10;
  ctx.strokeRect(10, 10, 1004, 436);

  // 4 corner mounting holes (drawn in texture for crisp OutlinePass)
  for (const [hx, hy] of [[44, 44], [980, 44], [44, 412], [980, 412]]) {
    ctx.fillStyle = '#d4d8e0';
    ctx.beginPath();
    ctx.arc(hx, hy, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(hx, hy, 13, 0, Math.PI * 2);
    ctx.fill();
  }

  // White silkscreen markings
  ctx.fillStyle = '#f8fafc';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // T and R beside the transducers
  ctx.font = 'bold 42px sans-serif';
  ctx.fillText('T', 92, 345);
  ctx.fillText('R', 932, 345);

  // HC-SR04 below the crystal
  ctx.font = 'bold 46px sans-serif';
  ctx.fillText('HC-SR04', 512, 265);

  // 4 bottom pin labels above the pins: VCC, TRIG, ECHO, GND
  ctx.font = 'bold 26px monospace';
  const pinLabels = ['VCC', 'TRIG', 'ECHO', 'GND'];
  const pinZs = [-3.81, -1.27, 1.27, 3.81];
  pinLabels.forEach((lbl, idx) => {
    // Map Z (-22.5..+22.5) to canvas X (0..1024)
    const cx = 512 + (pinZs[idx] / 22.5) * 512;
    ctx.fillText(lbl, cx, 396);
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createHcsr04BackTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 456;
  const ctx = canvas.getContext('2d')!;

  // Deep blue PCB back
  ctx.fillStyle = '#16489c';
  ctx.fillRect(0, 0, 1024, 456);

  // Faint copper traces
  ctx.strokeStyle = '#2460c4';
  ctx.lineWidth = 4;
  const traces: Array<Array<[number, number]>> = [
    [[240, 220], [320, 220], [360, 180], [460, 180]],
    [[240, 245], [310, 245], [350, 280], [460, 280]],
    [[560, 190], [640, 190], [680, 220], [770, 220]],
    [[560, 240], [650, 240], [690, 270], [770, 270]],
    [[425, 420], [425, 340], [470, 300]],
    [[483, 420], [483, 330], [500, 300]],
    [[541, 420], [541, 330], [530, 300]],
    [[599, 420], [599, 340], [560, 300]],
    [[140, 150], [210, 150], [210, 190]],
    [[880, 150], [810, 150], [810, 190]]
  ];
  for (const path of traces) {
    ctx.beginPath();
    path.forEach(([px, py], i) => (i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)));
    ctx.stroke();
  }

  // 4 corner mounting holes
  for (const [hx, hy] of [[44, 44], [980, 44], [44, 412], [980, 412]]) {
    ctx.fillStyle = '#d4d8e0';
    ctx.beginPath();
    ctx.arc(hx, hy, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(hx, hy, 13, 0, Math.PI * 2);
    ctx.fill();
  }

  // Helper to draw an SMD IC with silver gull-wing legs
  const drawSmdIc = (cx: number, cy: number, w: number, h: number, pinsPerSide: number, label: string) => {
    const legW = 8;
    const legH = 14;
    const step = (w - 16) / (pinsPerSide - 1);
    ctx.fillStyle = '#cbd5e1';
    for (let i = 0; i < pinsPerSide; i++) {
      const lx = cx - w / 2 + 8 + i * step - legW / 2;
      ctx.fillRect(lx, cy - h / 2 - legH, legW, legH);
      ctx.fillRect(lx, cy + h / 2, legW, legH);
    }
    ctx.fillStyle = '#14171f';
    ctx.fillRect(cx - w / 2, cy - h / 2, w, h);
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2;
    ctx.strokeRect(cx - w / 2, cy - h / 2, w, h);
    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 14px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, cx, cy);
  };

  // Three small black SMD chips with silver legs
  drawSmdIc(250, 225, 110, 62, 7, 'MAX232');
  drawSmdIc(512, 225, 128, 66, 8, 'LM324');
  drawSmdIc(774, 225, 110, 62, 7, 'STC11');

  // SMD resistors (black body + silver caps)
  const drawResistor = (cx: number, cy: number, horiz = true) => {
    if (horiz) {
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(cx - 18, cy - 8, 36, 16);
      ctx.fillStyle = '#181a20';
      ctx.fillRect(cx - 11, cy - 8, 22, 16);
    } else {
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(cx - 8, cy - 18, 16, 36);
      ctx.fillStyle = '#181a20';
      ctx.fillRect(cx - 8, cy - 11, 16, 22);
    }
  };

  // SMD ceramic capacitors (tan body + silver caps)
  const drawCapacitor = (cx: number, cy: number, horiz = true) => {
    if (horiz) {
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(cx - 16, cy - 8, 32, 16);
      ctx.fillStyle = '#c9935b';
      ctx.fillRect(cx - 9, cy - 8, 18, 16);
    } else {
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(cx - 8, cy - 16, 16, 32);
      ctx.fillStyle = '#c9935b';
      ctx.fillRect(cx - 8, cy - 9, 16, 18);
    }
  };

  drawResistor(165, 145, true);
  drawResistor(375, 145, false);
  drawResistor(645, 145, false);
  drawResistor(855, 145, true);
  drawResistor(375, 315, true);
  drawResistor(645, 315, true);

  drawCapacitor(250, 125, true);
  drawCapacitor(512, 125, true);
  drawCapacitor(774, 125, true);
  drawCapacitor(165, 315, false);
  drawCapacitor(855, 315, false);

  // Gold solder pads for the 4 bottom pins
  ctx.fillStyle = '#eab308';
  const pinZs = [-3.81, -1.27, 1.27, 3.81];
  for (const pz of pinZs) {
    const cx = 512 - (pz / 22.5) * 512;
    ctx.beginPath();
    ctx.arc(cx, 428, 14, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createMeshFaceTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#aeb8c4';
  ctx.fillRect(0, 0, 256, 256);

  // Dark acoustic mesh dots on grey
  ctx.fillStyle = '#2c3442';
  for (let y = 14; y < 256; y += 16) {
    for (let x = 14; x < 256; x += 16) {
      const dx = x - 128;
      const dy = y - 128;
      if (dx * dx + dy * dy < 118 * 118) {
        ctx.beginPath();
        ctx.arc(x, y, 4.0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // Subtle inner rim shadow
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(128, 128, 120, 0, Math.PI * 2);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export interface UltrasonicSensorResult {
  group: THREE.Group;
  pinAnchors: {
    vcc: THREE.Vector3;
    trig: THREE.Vector3;
    echo: THREE.Vector3;
    gnd: THREE.Vector3;
  };
  txOrigin: THREE.Vector3;
  rxOrigin: THREE.Vector3;
}

/**
 * Builds an opaque HC-SR04 ultrasonic sensor from scratch:
 * - 45 x 20 x 1.6 mm deep-blue PCB with front silkscreen ("HC-SR04", "T", "R",
 *   "VCC TRIG ECHO GND", 4 corner mounting holes) & detailed SMD back texture
 * - Two 16 mm diameter x 12 mm deep hollow silver transducers (26 mm apart) with
 *   mesh discs recessed 2 mm inside
 * - Small silver oval crystal between them near the top
 * - 4 gold right-angle pins (2.54 mm pitch) bending backwards with a black strip
 * - Simple dark floor stand
 */
export function buildUltrasonicSensor(): UltrasonicSensorResult {
  const group = new THREE.Group();

  const pcbMat = new THREE.MeshStandardMaterial({
    color: '#16489c',
    roughness: 0.42,
    metalness: 0.06
  });
  const frontMat = new THREE.MeshStandardMaterial({
    map: createHcsr04FrontTexture(),
    roughness: 0.44,
    metalness: 0.04
  });
  const backMat = new THREE.MeshStandardMaterial({
    map: createHcsr04BackTexture(),
    roughness: 0.44,
    metalness: 0.05
  });
  const silverMat = new THREE.MeshStandardMaterial({
    color: '#cbd5e1',
    roughness: 0.28,
    metalness: 0.72
  });
  const meshDiscMat = new THREE.MeshStandardMaterial({
    map: createMeshFaceTexture(),
    roughness: 0.42,
    metalness: 0.45
  });
  const smdBlackMat = new THREE.MeshStandardMaterial({
    color: '#14171f',
    roughness: 0.55,
    metalness: 0.08
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: '#eab308',
    roughness: 0.26,
    metalness: 0.86
  });
  const standMat = new THREE.MeshStandardMaterial({
    color: '#262a33',
    roughness: 0.65,
    metalness: 0.08
  });

  // 1. Simple dark floor stand holding the PCB upright (y = 0..4.2)
  const standBase = new THREE.Mesh(new THREE.BoxGeometry(9.6, 2.0, 22.0), standMat);
  standBase.position.set(0, 1.0, 0);
  standBase.castShadow = true;
  standBase.receiveShadow = true;
  group.add(standBase);

  const standSlot = new THREE.Mesh(new THREE.BoxGeometry(4.2, 2.6, 17.5), standMat);
  standSlot.position.set(0, 3.0, 0);
  standSlot.castShadow = true;
  group.add(standSlot);

  // 2. PCB: 45 mm wide (Z), 20 mm tall (Y), 1.6 mm thick (X)
  const pcbCenterY = 14.2;
  const pcb = new THREE.Mesh(
    new THREE.BoxGeometry(1.6, 20.0, 45.0),
    [frontMat, backMat, pcbMat, pcbMat, pcbMat, pcbMat]
  );
  pcb.position.set(0, pcbCenterY, 0);
  pcb.castShadow = true;
  pcb.receiveShadow = true;
  group.add(pcb);

  // 3. Subtle 3D bodies for the 3 SMD ICs on the back (-X)
  for (const icZ of [-11.5, 0, 11.5]) {
    const ic = new THREE.Mesh(new THREE.BoxGeometry(0.65, 2.8, 5.2), smdBlackMat);
    ic.position.set(-1.1, pcbCenterY, icZ);
    group.add(ic);
  }

  // 4. Two hollow transducers: 16 mm diameter (R=8), 12 mm deep (x = 0.8 -> 12.8), 26 mm apart (z = -13, +13)
  // Built as single LatheGeometry hollow cups with 2 mm front recess + recessed mesh disc at x = 10.8
  const cupProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(8.0, 0.0),
    new THREE.Vector2(8.0, 12.0),
    new THREE.Vector2(7.15, 12.0),
    new THREE.Vector2(7.15, 10.0),
    new THREE.Vector2(0.0, 10.0)
  ];
  const cupGeo = new THREE.LatheGeometry(cupProfile, 32);
  cupGeo.rotateZ(-Math.PI / 2);

  const discGeo = new THREE.CircleGeometry(7.12, 28);
  discGeo.rotateY(Math.PI / 2);

  const txZ = -13.0;
  const rxZ = 13.0;
  for (const tz of [txZ, rxZ]) {
    const barrel = new THREE.Mesh(cupGeo, silverMat);
    barrel.position.set(0.8, pcbCenterY, tz);
    barrel.castShadow = true;
    barrel.receiveShadow = true;
    group.add(barrel);

    const disc = new THREE.Mesh(discGeo, meshDiscMat);
    disc.position.set(10.82, pcbCenterY, tz);
    group.add(disc);
  }

  // 5. Small silver oval crystal on FRONT face (+X) between transducers near top
  const crystal = new THREE.Mesh(new THREE.CapsuleGeometry(1.4, 4.4, 8, 16), silverMat);
  crystal.rotation.x = Math.PI / 2;
  crystal.position.set(1.5, pcbCenterY + 6.4, 0);
  crystal.castShadow = true;
  group.add(crystal);

  // 6. 4 gold right-angle pins (2.54 mm apart) at bottom center bending backwards (-X) + black plastic strip
  const pinZOffsets = [-3.81, -1.27, 1.27, 3.81];
  const strip = new THREE.Mesh(new THREE.BoxGeometry(2.5, 2.5, 10.2), smdBlackMat);
  strip.position.set(-1.6, 2.8, 0);
  strip.castShadow = true;
  group.add(strip);

  for (const pz of pinZOffsets) {
    // Vertical stem from PCB bottom (y = 4.2 -> 1.8)
    const vPin = new THREE.Mesh(new THREE.BoxGeometry(0.62, 2.6, 0.62), goldMat);
    vPin.position.set(-0.2, 2.9, pz);
    group.add(vPin);

    // Horizontal leg bending backwards (-X: x = -0.2 -> -5.8)
    const hPin = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.62, 0.62), goldMat);
    hPin.position.set(-3.0, 1.9, pz);
    group.add(hPin);
  }

  const pinAnchors = {
    vcc: new THREE.Vector3(-5.8, 1.9, pinZOffsets[0]),
    trig: new THREE.Vector3(-5.8, 1.9, pinZOffsets[1]),
    echo: new THREE.Vector3(-5.8, 1.9, pinZOffsets[2]),
    gnd: new THREE.Vector3(-5.8, 1.9, pinZOffsets[3])
  };

  // TX (blue) & RX (red) wave arcs on layer 1 (no black OutlinePass border, .visible = false when idle)
  const txArcs: THREE.Mesh[] = [];
  const rxArcs: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) {
    const txMat = new THREE.MeshBasicMaterial({
      color: '#3b82f6',
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const txArc = new THREE.Mesh(new THREE.RingGeometry(4.2, 5.4, 24, 1, -Math.PI * 0.35, Math.PI * 0.7), txMat);
    txArc.rotation.y = Math.PI / 2;
    txArc.layers.set(1);
    txArc.visible = false;
    group.add(txArc);
    txArcs.push(txArc);

    const rxMat = new THREE.MeshBasicMaterial({
      color: '#ef4444',
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const rxArc = new THREE.Mesh(new THREE.RingGeometry(4.2, 5.4, 24, 1, Math.PI * 0.65, Math.PI * 0.7), rxMat);
    rxArc.rotation.y = Math.PI / 2;
    rxArc.layers.set(1);
    rxArc.visible = false;
    group.add(rxArc);
    rxArcs.push(rxArc);
  }

  group.userData.txArcs = txArcs;
  group.userData.rxArcs = rxArcs;
  group.userData.pcbCenterY = pcbCenterY;
  group.userData.txZ = txZ;
  group.userData.rxZ = rxZ;

  return {
    group,
    pinAnchors,
    txOrigin: new THREE.Vector3(12.8, pcbCenterY, txZ),
    rxOrigin: new THREE.Vector3(12.8, pcbCenterY, rxZ)
  };
}

/**
 * Animates a single complete TX -> Box -> RX wave cycle (`cyclePhase` 0..1).
 * `txProgress` (0..0.5) sends arcs from T toward `boxFrontLocalX`;
 * `rxProgress` (0.5..1) returns echo arcs from `boxFrontLocalX` back to R.
 * All arcs stay .visible = false when idle or out-of-range.
 */
export function setUltrasonicWaves(
  sensorGroup: THREE.Group,
  active: boolean,
  cyclePhase: number,
  boxFrontLocalX: number,
  hasEcho: boolean
): void {
  const txArcs = sensorGroup.userData.txArcs as THREE.Mesh[] | undefined;
  const rxArcs = sensorGroup.userData.rxArcs as THREE.Mesh[] | undefined;
  if (!txArcs || !rxArcs) return;

  if (!active) {
    txArcs.forEach(a => (a.visible = false));
    rxArcs.forEach(a => (a.visible = false));
    return;
  }

  const y = (sensorGroup.userData.pcbCenterY as number) ?? 14.2;
  const txZ = (sensorGroup.userData.txZ as number) ?? -13.0;
  const rxZ = (sensorGroup.userData.rxZ as number) ?? 13.0;
  const startX = 13.2;
  const endX = Math.max(startX + 4, boxFrontLocalX);

  const isTxPhase = cyclePhase < 0.5;
  const txLocal = Math.min(1, cyclePhase / 0.5);
  const rxLocal = Math.min(1, Math.max(0, (cyclePhase - 0.5) / 0.5));

  txArcs.forEach((arc, i) => {
    if (!isTxPhase) {
      arc.visible = false;
      return;
    }
    const p = Math.max(0, Math.min(1, txLocal - i * 0.14));
    if (p <= 0.02 || p >= 0.98) {
      arc.visible = false;
      return;
    }
    arc.visible = true;
    arc.position.set(THREE.MathUtils.lerp(startX, endX, p), y, txZ);
    const s = 0.85 + p * 0.8;
    arc.scale.set(s, s, 1);
    (arc.material as THREE.MeshBasicMaterial).opacity = Math.sin(p * Math.PI) * 0.85;
  });

  rxArcs.forEach((arc, i) => {
    if (isTxPhase || !hasEcho) {
      arc.visible = false;
      return;
    }
    const p = Math.max(0, Math.min(1, rxLocal - i * 0.14));
    if (p <= 0.02 || p >= 0.98) {
      arc.visible = false;
      return;
    }
    arc.visible = true;
    arc.position.set(THREE.MathUtils.lerp(endX, startX, p), y, rxZ);
    const s = 1.65 - p * 0.8;
    arc.scale.set(s, s, 1);
    (arc.material as THREE.MeshBasicMaterial).opacity = Math.sin(p * Math.PI) * 0.85;
  });
}

export type ObstacleKind = 'car' | 'box' | 'ball' | 'wall';

function createCardboardTopTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  // Kraft cardboard base
  ctx.fillStyle = '#c4915b';
  ctx.fillRect(0, 0, 256, 256);

  // Flap seam line across middle
  ctx.fillStyle = '#5c3d22';
  ctx.fillRect(0, 125, 256, 6);

  // Cream packing tape strip perpendicular to seam
  ctx.fillStyle = '#eadcc0';
  ctx.fillRect(96, 0, 64, 256);
  ctx.strokeStyle = '#c9b896';
  ctx.lineWidth = 3;
  ctx.strokeRect(96, 0, 64, 256);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createCardboardSideTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#b9854f';
  ctx.fillRect(0, 0, 256, 256);

  // Cream tape tab folding slightly down top edge
  ctx.fillStyle = '#eadcc0';
  ctx.fillRect(96, 0, 64, 46);
  ctx.strokeStyle = '#c9b896';
  ctx.lineWidth = 2;
  ctx.strokeRect(96, 0, 64, 46);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Builds the draggable obstacle target in front of the HC-SR04 supporting
 * 4 switchable presets: 'box' (default cardboard box), 'car', 'ball', and 'wall'.
 */
export function buildTargetBox(): THREE.Group {
  const group = new THREE.Group();

  // 1. Cardboard Box (default): 18 x 18 x 22 mm kraft box with top flaps & cream tape
  const boxGroup = new THREE.Group();
  const cardSideMat = new THREE.MeshStandardMaterial({ color: '#b9854f', roughness: 0.72, metalness: 0.02 });
  const cardFlapSideMat = new THREE.MeshStandardMaterial({ map: createCardboardSideTexture(), roughness: 0.72, metalness: 0.02 });
  const cardTopMat = new THREE.MeshStandardMaterial({ map: createCardboardTopTexture(), roughness: 0.68, metalness: 0.02 });
  const cardMesh = new THREE.Mesh(
    new THREE.BoxGeometry(12, 18, 22),
    [cardFlapSideMat, cardFlapSideMat, cardTopMat, cardSideMat, cardSideMat, cardSideMat]
  );
  cardMesh.position.y = 9;
  cardMesh.castShadow = true;
  cardMesh.receiveShadow = true;
  boxGroup.add(cardMesh);

  // Slight raised top flap edges + tape strip for 3D crispness
  const tapeMat = new THREE.MeshStandardMaterial({ color: '#eadcc0', roughness: 0.45, metalness: 0.02 });
  const tapeStrip = new THREE.Mesh(new THREE.BoxGeometry(12.2, 0.35, 5.4), tapeMat);
  tapeStrip.position.y = 18.1;
  boxGroup.add(tapeStrip);
  group.add(boxGroup);

  // 2. Toy Car
  const carGroup = new THREE.Group();
  const carRedMat = new THREE.MeshStandardMaterial({ color: '#dc4a3a', roughness: 0.36, metalness: 0.1 });
  const cabinMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.28, metalness: 0.15 });
  const wheelMat = new THREE.MeshStandardMaterial({ color: '#1e222a', roughness: 0.7, metalness: 0.05 });
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(12, 5.2, 22), carRedMat);
  chassis.position.y = 4.2;
  chassis.castShadow = true;
  carGroup.add(chassis);
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(10.5, 4.8, 11.5), cabinMat);
  cabin.position.set(0, 9.0, 0);
  cabin.castShadow = true;
  carGroup.add(cabin);
  const wheelGeo = new THREE.CylinderGeometry(2.6, 2.6, 1.8, 18);
  wheelGeo.rotateZ(Math.PI / 2);
  for (const [wx, wz] of [[-6.2, -6.8], [6.2, -6.8], [-6.2, 6.8], [6.2, 6.8]]) {
    const w = new THREE.Mesh(wheelGeo, wheelMat);
    w.position.set(wx, 2.6, wz);
    w.castShadow = true;
    carGroup.add(w);
  }
  carGroup.rotation.y = Math.PI / 2;
  carGroup.visible = false;
  group.add(carGroup);

  // 3. Ball
  const ballGroup = new THREE.Group();
  const ballMat = new THREE.MeshStandardMaterial({ color: '#f97316', roughness: 0.42, metalness: 0.06 });
  const ballMesh = new THREE.Mesh(new THREE.SphereGeometry(8.5, 28, 22), ballMat);
  ballMesh.position.y = 8.5;
  ballMesh.castShadow = true;
  ballMesh.receiveShadow = true;
  ballGroup.add(ballMesh);
  ballGroup.visible = false;
  group.add(ballGroup);

  // 4. Wall
  const wallGroup = new THREE.Group();
  const wallMat = new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.78, metalness: 0.04 });
  const wallMesh = new THREE.Mesh(new THREE.BoxGeometry(6, 26, 40), wallMat);
  wallMesh.position.y = 13;
  wallMesh.castShadow = true;
  wallMesh.receiveShadow = true;
  wallGroup.add(wallMesh);
  wallGroup.visible = false;
  group.add(wallGroup);

  group.userData.obstacles = { car: carGroup, box: boxGroup, ball: ballGroup, wall: wallGroup };
  return group;
}

export function setObstacleKind(group: THREE.Group, kind: ObstacleKind): void {
  const map = group.userData.obstacles as Record<ObstacleKind, THREE.Group> | undefined;
  if (!map) return;
  (Object.keys(map) as ObstacleKind[]).forEach(k => {
    map[k].visible = k === kind;
  });
}

/**
 * Builds a female-to-male jumper wire from an HC-SR04 pin (female Dupont housing)
 * to an Arduino Uno header pin (male Dupont plug seated in header), routed low
 * around board components.
 */
export function buildUltrasonicJumper(
  sensorPinWorld: THREE.Vector3,
  unoHeaderPin: THREE.Vector3,
  color: string,
  archY: number,
  sideWaypoints?: THREE.Vector3[]
): THREE.Group {
  const group = new THREE.Group();
  const plugH = 8.5;
  const blackMat = new THREE.MeshStandardMaterial({ color: '#1b1f29', roughness: 0.5, metalness: 0.08 });
  const sleeveMat = new THREE.MeshStandardMaterial({ color, roughness: 0.42 });
  const metalMat = new THREE.MeshStandardMaterial({ color: '#d4d8e0', roughness: 0.25, metalness: 0.85 });

  // Female connector housing on the HC-SR04 back pin
  const femalePlug = new THREE.Mesh(new THREE.BoxGeometry(6.2, 2.3, 2.3), blackMat);
  femalePlug.position.set(sensorPinWorld.x - 1.5, sensorPinWorld.y, sensorPinWorld.z);
  femalePlug.castShadow = true;
  group.add(femalePlug);

  // Male Dupont plug seated on the Uno header
  const plugGroup = new THREE.Group();
  plugGroup.position.copy(unoHeaderPin);
  const housing = new THREE.Mesh(new THREE.BoxGeometry(2.45, plugH, 2.45), blackMat);
  housing.position.y = plugH / 2;
  housing.castShadow = true;
  plugGroup.add(housing);

  const collar = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.4, 2.6), sleeveMat);
  collar.position.y = plugH - 0.7;
  plugGroup.add(collar);

  const pinTip = new THREE.Mesh(new THREE.BoxGeometry(0.6, 1.0, 0.6), metalMat);
  pinTip.position.y = -0.4;
  plugGroup.add(pinTip);
  group.add(plugGroup);

  const pStart = new THREE.Vector3(sensorPinWorld.x - 4.6, sensorPinWorld.y, sensorPinWorld.z);
  const pMid = sideWaypoints && sideWaypoints.length > 0
    ? sideWaypoints
    : [new THREE.Vector3(THREE.MathUtils.lerp(pStart.x, unoHeaderPin.x, 0.5), archY, THREE.MathUtils.lerp(pStart.z, unoHeaderPin.z, 0.5))];
  const pDrop = new THREE.Vector3(unoHeaderPin.x, unoHeaderPin.y + plugH + 3.0, unoHeaderPin.z);
  const pEnd = new THREE.Vector3(unoHeaderPin.x, unoHeaderPin.y + plugH, unoHeaderPin.z);

  const curve = new THREE.CatmullRomCurve3([pStart, ...pMid, pDrop, pEnd]);
  const tubeGeo = new THREE.TubeGeometry(curve, 80, 0.68, 8, false);
  const tube = new THREE.Mesh(tubeGeo, sleeveMat);
  tube.castShadow = true;
  group.add(tube);

  group.userData.wire = {
    tube,
    count: tubeGeo.index ? tubeGeo.index.count : tubeGeo.attributes.position.count,
    ends: [plugGroup]
  };

  return group;
}
