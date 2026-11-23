import * as THREE from 'three';

export interface SceneComponents {
  scene: THREE.Scene;
  ledMesh: THREE.Mesh;
  ledPointLight: THREE.PointLight;
  builtInLedMesh: THREE.Mesh;
  currentParticles: THREE.Points;
  updateWires: (time: number, isHigh: boolean) => void;
}

export function buildCircuitScene(): SceneComponents {
  const scene = new THREE.Scene();

  // 1. Table / Soft Ground Plane
  const groundGeo = new THREE.PlaneGeometry(30, 30);
  const groundMat = new THREE.MeshStandardMaterial({
    color: 0xede4d3,
    roughness: 0.9,
    metalness: 0.05
  });
  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.05;
  ground.receiveShadow = true;
  scene.add(ground);

  // Soft Grid Texture on ground
  const gridHelper = new THREE.GridHelper(20, 40, 0xdfd4c0, 0xe8dfce);
  gridHelper.position.y = -0.04;
  scene.add(gridHelper);

  // 2. Lighting Setup
  const ambientLight = new THREE.AmbientLight(0xfffdf7, 1.4);
  scene.add(ambientLight);

  const mainLight = new THREE.DirectionalLight(0xfff8ea, 2.2);
  mainLight.position.set(8, 14, 10);
  mainLight.castShadow = true;
  mainLight.shadow.mapSize.width = 2048;
  mainLight.shadow.mapSize.height = 2048;
  mainLight.shadow.bias = -0.0001;
  scene.add(mainLight);

  const fillLight = new THREE.DirectionalLight(0xd9ebff, 0.8);
  fillLight.position.set(-8, 8, -6);
  scene.add(fillLight);

  // ==========================================
  // ARDUINO UNO BOARD (Procedural 3D Model)
  // ==========================================
  const arduinoGroup = new THREE.Group();
  arduinoGroup.position.set(-3.2, 0, 0);

  // Arduino PCB
  const pcbWidth = 6.8;
  const pcbLength = 5.3;
  const pcbHeight = 0.16;
  const pcbGeo = new THREE.BoxGeometry(pcbWidth, pcbHeight, pcbLength);
  const pcbMat = new THREE.MeshStandardMaterial({
    color: 0x008184, // Classic Arduino teal
    roughness: 0.4,
    metalness: 0.1
  });
  const pcb = new THREE.Mesh(pcbGeo, pcbMat);
  pcb.position.y = pcbHeight / 2;
  pcb.castShadow = true;
  pcb.receiveShadow = true;
  arduinoGroup.add(pcb);

  // Silkscreen Canvas Texture for Arduino
  const silkCanvas = document.createElement('canvas');
  silkCanvas.width = 1024;
  silkCanvas.height = 800;
  const sCtx = silkCanvas.getContext('2d')!;
  sCtx.fillStyle = 'rgba(0,0,0,0)';
  sCtx.fillRect(0, 0, 1024, 800);
  sCtx.fillStyle = '#ffffff';
  sCtx.font = 'bold 36px "Barlow", sans-serif';
  sCtx.fillText('ARDUINO', 120, 240);
  sCtx.font = '24px "Barlow", sans-serif';
  sCtx.fillText('UNO', 280, 240);
  sCtx.font = '18px "JetBrains Mono", monospace';
  sCtx.fillText('DIGITAL (PWM ~)', 450, 70);
  sCtx.fillText('POWER', 520, 740);
  sCtx.fillText('ANALOG IN', 680, 740);

  const silkTexture = new THREE.CanvasTexture(silkCanvas);
  const silkPlaneGeo = new THREE.PlaneGeometry(pcbWidth * 0.96, pcbLength * 0.96);
  const silkMat = new THREE.MeshBasicMaterial({
    map: silkTexture,
    transparent: true,
    opacity: 0.75
  });
  const silkPlane = new THREE.Mesh(silkPlaneGeo, silkMat);
  silkPlane.rotation.x = -Math.PI / 2;
  silkPlane.position.y = pcbHeight + 0.005;
  arduinoGroup.add(silkPlane);

  // USB Type-B Port
  const usbGeo = new THREE.BoxGeometry(1.6, 1.1, 1.2);
  const metalMat = new THREE.MeshStandardMaterial({ color: 0xcccccc, metalness: 0.9, roughness: 0.2 });
  const usbPort = new THREE.Mesh(usbGeo, metalMat);
  usbPort.position.set(-2.8, 0.55 + pcbHeight, -1.6);
  usbPort.castShadow = true;
  arduinoGroup.add(usbPort);

  // DC Power Barrel Jack
  const dcGeo = new THREE.CylinderGeometry(0.55, 0.55, 1.4, 24);
  const dcMat = new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.6 });
  const dcJack = new THREE.Mesh(dcGeo, dcMat);
  dcJack.rotation.z = Math.PI / 2;
  dcJack.position.set(-2.8, 0.55 + pcbHeight, 1.5);
  dcJack.castShadow = true;
  arduinoGroup.add(dcJack);

  // ATmega328P DIP-28 Chip
  const icGeo = new THREE.BoxGeometry(3.4, 0.35, 0.85);
  const icMat = new THREE.MeshStandardMaterial({ color: 0x222222, roughness: 0.5 });
  const icChip = new THREE.Mesh(icGeo, icMat);
  icChip.position.set(0.6, 0.18 + pcbHeight, 0.7);
  icChip.castShadow = true;
  arduinoGroup.add(icChip);

  // 16MHz Crystal Oscillator
  const oscGeo = new THREE.CylinderGeometry(0.2, 0.2, 0.9, 16);
  const osc = new THREE.Mesh(oscGeo, metalMat);
  osc.rotation.z = Math.PI / 2;
  osc.position.set(-1.1, 0.15 + pcbHeight, -0.6);
  arduinoGroup.add(osc);

  // Female Header Sockets (Digital & Power)
  const headerMat = new THREE.MeshStandardMaterial({ color: 0x282828, roughness: 0.7 });

  // Top digital header (D8-D13, GND, AREF)
  const headerDigital = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.85, 0.28), headerMat);
  headerDigital.position.set(1.4, 0.42 + pcbHeight, -2.4);
  headerDigital.castShadow = true;
  arduinoGroup.add(headerDigital);

  // Bottom power header (5V, GND, VIN, etc.)
  const headerPower = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.85, 0.28), headerMat);
  headerPower.position.set(-0.2, 0.42 + pcbHeight, 2.4);
  headerPower.castShadow = true;
  arduinoGroup.add(headerPower);

  // Bottom analog header
  const headerAnalog = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.85, 0.28), headerMat);
  headerAnalog.position.set(1.9, 0.42 + pcbHeight, 2.4);
  headerAnalog.castShadow = true;
  arduinoGroup.add(headerAnalog);

  // Onboard "L" LED (Pin 13 Indicator)
  const builtInLedGeo = new THREE.BoxGeometry(0.2, 0.1, 0.15);
  const builtInLedMat = new THREE.MeshStandardMaterial({
    color: 0x332200,
    emissive: 0x000000,
    roughness: 0.2
  });
  const builtInLedMesh = new THREE.Mesh(builtInLedGeo, builtInLedMat);
  builtInLedMesh.position.set(-0.2, 0.1 + pcbHeight, -1.2);
  arduinoGroup.add(builtInLedMesh);

  // Onboard "ON" Power LED (Green, always on)
  const onLedGeo = new THREE.BoxGeometry(0.2, 0.1, 0.15);
  const onLedMat = new THREE.MeshStandardMaterial({
    color: 0x22c55e,
    emissive: 0x22c55e,
    emissiveIntensity: 0.8,
    roughness: 0.2
  });
  const onLedMesh = new THREE.Mesh(onLedGeo, onLedMat);
  onLedMesh.position.set(-0.2, 0.1 + pcbHeight, -0.6);
  arduinoGroup.add(onLedMesh);

  scene.add(arduinoGroup);

  // ==========================================
  // HALF-SIZE BREADBOARD (Procedural 3D Model)
  // ==========================================
  const bbGroup = new THREE.Group();
  bbGroup.position.set(3.4, 0, 0);

  const bbWidth = 5.2;
  const bbLength = 8.2;
  const bbHeight = 0.85;

  const bbGeo = new THREE.BoxGeometry(bbWidth, bbHeight, bbLength);
  const bbMat = new THREE.MeshStandardMaterial({
    color: 0xf4f4f2,
    roughness: 0.35,
    metalness: 0.05
  });
  const breadboard = new THREE.Mesh(bbGeo, bbMat);
  breadboard.position.y = bbHeight / 2;
  breadboard.castShadow = true;
  breadboard.receiveShadow = true;
  bbGroup.add(breadboard);

  // Breadboard Top Decal (Holes, Rails, Pin Labels)
  const bbCanvas = document.createElement('canvas');
  bbCanvas.width = 512;
  bbCanvas.height = 800;
  const bCtx = bbCanvas.getContext('2d')!;
  bCtx.fillStyle = '#f8f8f6';
  bCtx.fillRect(0, 0, 512, 800);

  // Red (+) and Blue (-) power rails
  bCtx.fillStyle = '#ef4444';
  bCtx.fillRect(40, 40, 4, 720);
  bCtx.fillStyle = '#3b82f6';
  bCtx.fillRect(65, 40, 4, 720);

  bCtx.fillStyle = '#3b82f6';
  bCtx.fillRect(445, 40, 4, 720);
  bCtx.fillStyle = '#ef4444';
  bCtx.fillRect(470, 40, 4, 720);

  // Tie point hole dots
  bCtx.fillStyle = '#222222';
  for (let r = 0; r < 30; r++) {
    const y = 60 + r * 23;
    // Power rails
    bCtx.fillRect(40 - 4, y, 4, 4);
    bCtx.fillRect(65 + 4, y, 4, 4);
    bCtx.fillRect(445 - 4, y, 4, 4);
    bCtx.fillRect(470 + 4, y, 4, 4);

    // Left terminal strips a-e
    for (let c = 0; c < 5; c++) {
      bCtx.fillRect(110 + c * 24, y, 4, 4);
    }
    // Right terminal strips f-j
    for (let c = 0; c < 5; c++) {
      bCtx.fillRect(280 + c * 24, y, 4, 4);
    }
  }

  const bbTexture = new THREE.CanvasTexture(bbCanvas);
  const bbTopPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(bbWidth * 0.98, bbLength * 0.98),
    new THREE.MeshBasicMaterial({ map: bbTexture })
  );
  bbTopPlane.rotation.x = -Math.PI / 2;
  bbTopPlane.position.y = bbHeight + 0.002;
  bbGroup.add(bbTopPlane);

  // ==========================================
  // BREADBOARD COMPONENTS (LED & Resistor)
  // ==========================================

  // 1. 5mm Red LED
  const ledGroup = new THREE.Group();
  // Place LED at row 15 (center area)
  ledGroup.position.set(0.2, bbHeight, -0.6);

  // LED Epoxy Dome
  const domeRadius = 0.35;
  const domeHeight = 0.7;
  const domeGeo = new THREE.CylinderGeometry(domeRadius, domeRadius, domeHeight, 24);
  const capGeo = new THREE.SphereGeometry(domeRadius, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2);
  capGeo.translate(0, domeHeight / 2, 0);

  const ledMat = new THREE.MeshPhysicalMaterial({
    color: 0xcc1111,
    emissive: 0x000000,
    emissiveIntensity: 0.0,
    roughness: 0.15,
    transmission: 0.6,
    thickness: 0.5,
    transparent: true,
    opacity: 0.92
  });

  const domeMesh = new THREE.Mesh(domeGeo, ledMat);
  domeMesh.position.y = 0.8;
  const capMesh = new THREE.Mesh(capGeo, ledMat);
  capMesh.position.y = 0.8;
  ledGroup.add(domeMesh);
  ledGroup.add(capMesh);

  // LED Base Flange
  const rimGeo = new THREE.CylinderGeometry(domeRadius * 1.15, domeRadius * 1.15, 0.1, 24);
  const rimMesh = new THREE.Mesh(rimGeo, ledMat);
  rimMesh.position.y = 0.45;
  ledGroup.add(rimMesh);

  // Point Light for LED glow
  const ledPointLight = new THREE.PointLight(0xff2222, 0.0, 4.5);
  ledPointLight.position.set(0, 1.2, 0);
  ledGroup.add(ledPointLight);

  // LED Metal Anode & Cathode Legs
  const legMat = metalMat;
  const leg1 = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.5, 8), legMat);
  leg1.position.set(-0.15, 0.25, 0);
  const leg2 = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.5, 8), legMat);
  leg2.position.set(0.15, 0.25, 0);
  ledGroup.add(leg1);
  ledGroup.add(leg2);

  bbGroup.add(ledGroup);

  // 2. 220 Ohm Resistor (Row 16 to Ground Rail)
  const resGroup = new THREE.Group();
  resGroup.position.set(1.1, bbHeight + 0.15, -0.6);

  // Resistor Body
  const resBodyGeo = new THREE.CylinderGeometry(0.16, 0.16, 0.7, 16);
  const resMat = new THREE.MeshStandardMaterial({ color: 0xecd5ab, roughness: 0.5 });
  const resBody = new THREE.Mesh(resBodyGeo, resMat);
  resBody.rotation.x = Math.PI / 2;
  resGroup.add(resBody);

  // Color bands: Red, Red, Brown, Gold (220 Ohm ±5%)
  const bandMatRed = new THREE.MeshBasicMaterial({ color: 0xcc2222 });
  const bandMatBrown = new THREE.MeshBasicMaterial({ color: 0x6e3b1f });
  const bandMatGold = new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.8 });

  const b1 = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.165, 0.08, 16), bandMatRed);
  b1.rotation.x = Math.PI / 2;
  b1.position.z = -0.22;
  resGroup.add(b1);

  const b2 = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.165, 0.08, 16), bandMatRed);
  b2.rotation.x = Math.PI / 2;
  b2.position.z = -0.08;
  resGroup.add(b2);

  const b3 = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.165, 0.08, 16), bandMatBrown);
  b3.rotation.x = Math.PI / 2;
  b3.position.z = 0.06;
  resGroup.add(b3);

  const b4 = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.165, 0.08, 16), bandMatGold);
  b4.rotation.x = Math.PI / 2;
  b4.position.z = 0.22;
  resGroup.add(b4);

  // Bent Resistor Legs
  const resLegCurve1 = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, -0.35),
    new THREE.Vector3(0, 0, -0.65),
    new THREE.Vector3(0, -0.3, -0.65)
  ]);
  const resLeg1 = new THREE.Mesh(new THREE.TubeGeometry(resLegCurve1, 16, 0.03, 8, false), legMat);
  resGroup.add(resLeg1);

  const resLegCurve2 = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0.35),
    new THREE.Vector3(0.9, 0, 0.35),
    new THREE.Vector3(0.9, -0.3, 0.35)
  ]);
  const resLeg2 = new THREE.Mesh(new THREE.TubeGeometry(resLegCurve2, 16, 0.03, 8, false), legMat);
  resGroup.add(resLeg2);

  bbGroup.add(resGroup);
  scene.add(bbGroup);

  // ==========================================
  // PROCEDURAL JUMPER WIRES (CatmullRom Curves)
  // ==========================================

  // World coordinates of Pin 13 on Arduino Uno
  // Arduino is at (-3.2, 0, 0), Digital 13 is near (1.7, 0.9, -2.4) in local coords
  const pin13World = new THREE.Vector3(-3.2 + 1.85, 0.9 + pcbHeight, -2.4);

  // World coordinates of LED Anode on Breadboard Row 15
  // Breadboard is at (3.4, 0, 0), row 15 is around (0.2 - 0.15, bbHeight, -0.6)
  const ledAnodeWorld = new THREE.Vector3(3.4 + 0.05, bbHeight + 0.1, -0.6);

  // Arduino GND Header
  const gndArduinoWorld = new THREE.Vector3(-3.2 + 1.6, 0.9 + pcbHeight, -2.4);

  // Breadboard Ground Rail (-)
  const gndRailWorld = new THREE.Vector3(3.4 + 2.0, bbHeight + 0.1, -0.25);

  // 1. Red Signal Jumper Wire (Pin 13 -> Breadboard Row 15)
  const redWireCurve = new THREE.CatmullRomCurve3([
    pin13World,
    new THREE.Vector3(-1.0, 3.4, -2.6),
    new THREE.Vector3(1.4, 3.2, -1.8),
    ledAnodeWorld
  ]);

  const redWireGeo = new THREE.TubeGeometry(redWireCurve, 64, 0.08, 12, false);
  const redWireMat = new THREE.MeshStandardMaterial({
    color: 0xeb3b5a,
    roughness: 0.35,
    metalness: 0.1
  });
  const redWireMesh = new THREE.Mesh(redWireGeo, redWireMat);
  redWireMesh.castShadow = true;
  scene.add(redWireMesh);

  // 2. Black Ground Jumper Wire (GND -> Breadboard Ground Rail)
  const blackWireCurve = new THREE.CatmullRomCurve3([
    gndArduinoWorld,
    new THREE.Vector3(-0.6, 2.6, -1.2),
    new THREE.Vector3(1.8, 2.2, 0.2),
    gndRailWorld
  ]);

  const blackWireGeo = new THREE.TubeGeometry(blackWireCurve, 64, 0.08, 12, false);
  const blackWireMat = new THREE.MeshStandardMaterial({
    color: 0x222222,
    roughness: 0.5,
    metalness: 0.1
  });
  const blackWireMesh = new THREE.Mesh(blackWireGeo, blackWireMat);
  blackWireMesh.castShadow = true;
  scene.add(blackWireMesh);

  // ==========================================
  // ELECTRON FLOW CURRENT PARTICLES (Animated)
  // ==========================================
  const particleCount = 20;
  const particlePositions = new Float32Array(particleCount * 3);
  const particleGeo = new THREE.BufferGeometry();
  particleGeo.setAttribute('position', new THREE.BufferAttribute(particlePositions, 3));

  const particleMat = new THREE.PointsMaterial({
    color: 0xffe66d,
    size: 0.25,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending
  });
  const currentParticles = new THREE.Points(particleGeo, particleMat);
  scene.add(currentParticles);

  // Particle animation loop along the wire
  function updateWires(time: number, isHigh: boolean) {
    if (isHigh) {
      particleMat.opacity = 0.9;
      const positions = particleGeo.attributes.position.array as Float32Array;
      for (let i = 0; i < particleCount; i++) {
        // Offset each particle along the parametric curve [0, 1]
        const t = ((time * 0.45 + i / particleCount) % 1);
        const point = redWireCurve.getPoint(t);
        positions[i * 3] = point.x;
        positions[i * 3 + 1] = point.y;
        positions[i * 3 + 2] = point.z;
      }
      particleGeo.attributes.position.needsUpdate = true;
    } else {
      particleMat.opacity = 0.0;
    }
  }

  return {
    scene,
    ledMesh: domeMesh,
    ledPointLight,
    builtInLedMesh,
    currentParticles,
    updateWires
  };
}
