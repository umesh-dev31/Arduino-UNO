import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  buildUno,
  getUnoPin,
  buildBreadboard,
  getBreadboardPin,
  buildWire,
  buildLED,
  buildResistor,
  setLEDState,
  attachWireCurrentFlow,
  OutlinePass
} from './assets';
import { sound } from './audio';

// DOM Elements
const canvas = document.getElementById('stage3d') as HTMLCanvasElement;
const container = document.getElementById('stage-section') as HTMLElement;
const calloutsSvg = document.getElementById('callouts-svg') as unknown as SVGSVGElement;

const dateEl = document.getElementById('live-date') as HTMLElement;
const timeEl = document.getElementById('live-time') as HTMLElement;

const resetToast = document.getElementById('reset-toast') as HTMLElement;
const partTooltip = document.getElementById('part-tooltip') as HTMLElement;

// Live Clock Ticker
function updateClock() {
  const now = new Date();
  const months = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
  dateEl.textContent = `${months[now.getMonth()]} ${now.getDate()}, ${now.getFullYear()}`;
  timeEl.textContent = now.toTimeString().split(' ')[0];
}
setInterval(updateClock, 1000);
updateClock();

// 1. Three.js Renderer Setup
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: false,
  alpha: true,
  premultipliedAlpha: true,
  powerPreference: 'high-performance'
});
renderer.setClearColor(0x000000, 0);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.shadowMap.autoUpdate = false;
renderer.shadowMap.needsUpdate = true;

// 2. Scene & Lighting Setup
const scene = new THREE.Scene();

// Dilum's PMREM RoomEnvironment for realistic metallic/dielectric specular reflections
const pmremGenerator = new THREE.PMREMGenerator(renderer);
scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.18;
pmremGenerator.dispose();

// Hemisphere Light for soft warm ambient fill
const hemiLight = new THREE.HemisphereLight(0xfffaf3, 0xd8c8b0, 0.8);
scene.add(hemiLight);

// Key Directional Light
const keyLight = new THREE.DirectionalLight(0xfff6ea, 1.05);
keyLight.position.set(-55, 100, 62);
scene.add(keyLight);

// Opposite Fill Directional Light so 360-degree rotation stays evenly lit
const fillLight = new THREE.DirectionalLight(0xfffaf2, 0.55);
fillLight.position.set(60, 95, -58);
scene.add(fillLight);

// Shadow Directional Light with subtle intensity (soft grounding shadow)
const shadowLight = new THREE.DirectionalLight(0xffffff, 0.001);
shadowLight.position.set(70, 104, -34);
shadowLight.target.position.set(30, 0, 0);
shadowLight.castShadow = true;
shadowLight.shadow.mapSize.set(2048, 2048);
shadowLight.shadow.bias = -0.0004;
shadowLight.shadow.radius = 11;
shadowLight.shadow.blurSamples = 20;
const sc = shadowLight.shadow.camera;
sc.left = -120;
sc.right = 120;
sc.top = 120;
sc.bottom = -120;
sc.near = 20;
sc.far = 300;
scene.add(shadowLight);
scene.add(shadowLight.target);

// Dilum's Multi-Pass OutlinePass Edge Detector (Sobel normal/depth edge filter)
const outlinePass = new OutlinePass(renderer, {
  lineColor: '#141a2c',
  thickness: 1.3
});

// 3. Ground Plane & Grid Setup (Positioned at y = -4.0, BELOW the board)
const groundGeo = new THREE.PlaneGeometry(900, 900);
const groundMat = new THREE.ShadowMaterial({
  color: 0x7a5532,
  opacity: 0.25,
  depthWrite: false
});
const ground = new THREE.Mesh(groundGeo, groundMat);
ground.rotation.x = -Math.PI / 2;
ground.position.y = -4.0;
ground.receiveShadow = true;
ground.layers.set(1);
ground.renderOrder = -1;
scene.add(ground);

// Procedural Grid Shader (Dilum-style fading radial diamond grid, depthWrite: false)
function createGridMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      color: { value: new THREE.Color('#d9c7ae') },
      cell: { value: 9.0 },
      center: { value: new THREE.Vector2(0, 0) },
      inner: { value: 38.0 },
      outer: { value: 110.0 },
      strength: { value: 0.85 }
    },
    vertexShader: `
      varying vec2 vPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vPos = wp.xz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 color;
      uniform float cell;
      uniform vec2 center;
      uniform float inner;
      uniform float outer;
      uniform float strength;
      varying vec2 vPos;
      void main() {
        vec2 g = abs(fract(vPos / cell - 0.5) - 0.5) / fwidth(vPos / cell);
        float line = 1.0 - min(min(g.x, g.y), 1.0);
        vec2 q = (vPos - center) / vec2(1.25, 1.0);
        float fade = 1.0 - smoothstep(inner, outer, length(q));
        float a = line * fade * strength;
        gl_FragColor = vec4(color, a);
      }
    `
  });
}

const gridMat = createGridMaterial();
const gridMesh = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), gridMat);
gridMesh.rotation.x = -Math.PI / 2;
gridMesh.position.y = -4.01;
gridMesh.layers.set(1);
gridMesh.renderOrder = -2;
scene.add(gridMesh);

// 4. Build Exact Procedural Arduino Uno (Top at y = 0, Bottom at y = -1.6)
const { root: unoBoard, anchors, leds } = buildUno(renderer);
scene.add(unoBoard);

// Find the 3D Reset Button & Cap Mesh
let resetCapMesh: THREE.Mesh | null = null;
let resetButtonObj: THREE.Object3D | null = null;

// Collect all liftable discrete components on Uno board
const liftableParts: THREE.Object3D[] = [];
const keyToPartMap: Record<string, THREE.Object3D> = {};

unoBoard.traverse((child) => {
  if (child.name === 'resetButtonCap' || (child as any).userData?.isResetCap) {
    resetCapMesh = child as THREE.Mesh;
  }
  if (child.name === 'resetButton' || (child as any).userData?.cap) {
    resetButtonObj = child;
  }
  if (child.userData?.part && child.userData.part.lift !== false) {
    child.userData.restY = child.position.y;
    child.userData.currentLift = 0;
    child.userData.targetLift = 0;
    liftableParts.push(child);

    const k = child.userData.part.key;
    if (k) keyToPartMap[k] = child;
  }
});

function findLiftableParent(obj: THREE.Object3D | null): THREE.Object3D | null {
  let curr = obj;
  while (curr && curr !== unoBoard && curr !== scene) {
    if (curr.userData?.part && curr.userData.part.lift !== false) {
      return curr;
    }
    curr = curr.parent;
  }
  return null;
}

// 5. Build Ultra-Realistic Solderless Breadboard with Dual Power Rails
const breadboardGroup = new THREE.Group();

const workbenchLiftables = new Set<THREE.Object3D>();
function registerLiftablePart(obj: THREE.Object3D, key: string, name: string, desc: string, isWorkbench = false, liftAmount = 4.5) {
  obj.userData.restY = obj.position.y;
  obj.userData.currentLift = 0;
  obj.userData.targetLift = 0;
  obj.userData.liftAmount = liftAmount;
  obj.userData.part = { key, name, desc };
  liftableParts.push(obj);
  keyToPartMap[key] = obj;
  if (isWorkbench) workbenchLiftables.add(obj);
}

const breadboard = buildBreadboard({ cols: 30, rails: true });
breadboard.position.set(88, -4.0, -50);
registerLiftablePart(breadboard, 'breadboard', 'BREADBOARD', 'Half-size 30-column solderless prototyping board with ± rails', true, 0);
const bbAnchor = new THREE.Object3D();
bbAnchor.position.set(0, 5, 0);
breadboard.add(bbAnchor);
breadboard.userData.anchor = bbAnchor;
breadboard.traverse((child: any) => {
  if (child.isMesh) {
    child.castShadow = true;
    child.receiveShadow = true;
  }
});
breadboardGroup.add(breadboard);

// 6. Prototyping Circuit on the Breadboard (Dilum's Canonical Blink Circuit)
// Calculate precise tie-point world coordinates
const bbCol10a = breadboard.position.clone().add(getBreadboardPin(10, 'a', 30));
const bbCol12b = breadboard.position.clone().add(getBreadboardPin(12, 'b', 30));
const bbCol14_5c = breadboard.position.clone().add(getBreadboardPin(14.5, 'c', 30));
const bbCol15a = breadboard.position.clone().add(getBreadboardPin(15, 'a', 30));

const [d13x, d13y, d13z] = getUnoPin('D13');
const unoD13 = unoBoard.position.clone().add(new THREE.Vector3(d13x, d13y, d13z));

const [gndx, gndy, gndz] = getUnoPin('GND');
const unoGND = unoBoard.position.clone().add(new THREE.Vector3(gndx, gndy, gndz));

// 220 Ohm Current Limiting Resistor across cols 10 and 14
const resistor = buildResistor(220);
resistor.position.copy(bbCol12b);
registerLiftablePart(resistor, 'resistor', '220 Ω RESISTOR', 'Current-limiting resistor · Red-Red-Brown-Gold bands', true);
resistor.traverse((c: any) => {
  if (c.isMesh) {
    c.castShadow = true;
    c.receiveShadow = true;
  }
});
breadboardGroup.add(resistor);

// 5mm Diffused Red LED in cols 14 (anode) and 15 (cathode)
const led5mm = buildLED('#e8392e');
led5mm.position.copy(bbCol14_5c);
registerLiftablePart(led5mm, 'led5mm', '5 mm RED LED', 'Anode on col 14, cathode on col 15 · Driven by pin 13', true);
led5mm.traverse((c: any) => {
  if (c.isMesh) {
    c.castShadow = true;
    c.receiveShadow = true;
  }
});
breadboardGroup.add(led5mm);

// Soft radial red glow on breadboard surface under 5mm LED
const ledGlowCanvas = document.createElement('canvas');
ledGlowCanvas.width = 128;
ledGlowCanvas.height = 128;
const gCtx = ledGlowCanvas.getContext('2d')!;
const grad = gCtx.createRadialGradient(64, 64, 2, 64, 64, 62);
grad.addColorStop(0, 'rgba(232, 57, 46, 0.7)');
grad.addColorStop(0.35, 'rgba(232, 57, 46, 0.35)');
grad.addColorStop(0.7, 'rgba(232, 57, 46, 0.08)');
grad.addColorStop(1, 'rgba(232, 57, 46, 0)');
gCtx.fillStyle = grad;
gCtx.fillRect(0, 0, 128, 128);
const ledGlowTex = new THREE.CanvasTexture(ledGlowCanvas);
const ledGlowMat = new THREE.MeshBasicMaterial({
  map: ledGlowTex,
  transparent: true,
  opacity: 0,
  depthWrite: false,
  blending: THREE.AdditiveBlending
});
const ledSurfaceGlow = new THREE.Mesh(new THREE.PlaneGeometry(32, 24), ledGlowMat);
ledSurfaceGlow.rotation.x = -Math.PI / 2;
ledSurfaceGlow.position.set(bbCol14_5c.x, -3.92, bbCol14_5c.z);
breadboardGroup.add(ledSurfaceGlow);

// Flexible Arched Jumper Wire (Orange): Uno D13 Header -> Breadboard Column 10 Row A
const wireD13 = buildWire(unoD13, bbCol10a, '#f0a53a', { arch: 22 });
registerLiftablePart(wireD13, 'wireD13', 'JUMPER WIRE (D13)', 'Carries digital output signal from Uno D13 to breadboard', true);
wireD13.traverse((c: any) => {
  if (c.isMesh) {
    c.castShadow = true;
    c.receiveShadow = true;
  }
});
breadboardGroup.add(wireD13);

// Attach pulsating current flow to D13 wire (flows forward from Uno Pin 13 to Breadboard)
const wireD13Flow = attachWireCurrentFlow(wireD13, {
  baseColor: '#f0a53a',
  pulseColor: '#fbe044',
  speed: 1.8,
  repeat: 10
});
wireD13Flow.setFlowing(false);

// Floating wire pill anchor on D13 wire curve
const anchorWireD13 = new THREE.Object3D();
const pathD13 = wireD13Flow.getPath();
if (pathD13) {
  anchorWireD13.position.copy(pathD13.getPoint(0.38));
  wireD13.add(anchorWireD13);
}

// Flexible Arched Jumper Wire (Navy): Uno GND Header -> Breadboard Column 15 Row A
const wireGnd = buildWire(unoGND, bbCol15a, '#2f3547', { arch: 26 });
registerLiftablePart(wireGnd, 'wireGnd', 'JUMPER WIRE (GND)', 'Connects breadboard ground return row to Arduino GND', true);
wireGnd.traverse((c: any) => {
  if (c.isMesh) {
    c.castShadow = true;
    c.receiveShadow = true;
  }
});
breadboardGroup.add(wireGnd);

// Attach pulsating return current flow to GND wire (flows from Breadboard to Uno GND)
const wireGndFlow = attachWireCurrentFlow(wireGnd, {
  baseColor: '#2b2f3e',
  pulseColor: '#52d3f7',
  speed: -1.8,
  repeat: 11
});
wireGndFlow.setFlowing(false);

// Floating wire pill anchor on GND wire curve
const anchorWireGnd = new THREE.Object3D();
const pathGnd = wireGndFlow.getPath();
if (pathGnd) {
  anchorWireGnd.position.copy(pathGnd.getPoint(0.52));
  wireGnd.add(anchorWireGnd);
}

// Technical anchors for Lesson 2 callout cards (matching reference image)
const anchorL2GND = new THREE.Object3D();
anchorL2GND.position.copy(unoGND);
scene.add(anchorL2GND);

const anchorL2Pin13 = new THREE.Object3D();
anchorL2Pin13.position.copy(unoD13);
scene.add(anchorL2Pin13);

const anchorL2LED = new THREE.Object3D();
anchorL2LED.position.copy(bbCol14_5c).add(new THREE.Vector3(0, 14, 0));
breadboardGroup.add(anchorL2LED);

const anchorL2Builtin = new THREE.Object3D();
let lMesh: THREE.Object3D | null = null;
if (leds && leds.L) {
  unoBoard.traverse((c: any) => {
    if (!lMesh && c.isMesh && c.material === leds.L) {
      lMesh = c;
    }
  });
}
if (lMesh) {
  const lBox = new THREE.Box3().setFromObject(lMesh);
  const lCenter = lBox.getCenter(new THREE.Vector3());
  unoBoard.worldToLocal(lCenter);
  anchorL2Builtin.position.copy(lCenter);
} else {
  anchorL2Builtin.position.set(11, 0.8, 17);
}
unoBoard.add(anchorL2Builtin);

const anchorL2Resistor = new THREE.Object3D();
anchorL2Resistor.position.copy(bbCol12b);
breadboardGroup.add(anchorL2Resistor);

// Keep breadboard code intact, but hide on first page / Lesson 1 (Meet the Board)
breadboardGroup.visible = false;
scene.add(breadboardGroup);

// 7. Isometric Orthographic Camera & Multi-Preset Framing
const DEG2RAD = Math.PI / 180;
const cameraPresets = {
  uno: {
    target: new THREE.Vector3(0, 2, 0),
    zoom: 6.2,
    azimuth: 36 * DEG2RAD,
    elevation: 43 * DEG2RAD
  },
  workbench: {
    target: new THREE.Vector3(34, 0, -24),
    zoom: 6.0,
    azimuth: 36 * DEG2RAD,
    elevation: 43 * DEG2RAD
  }
};

function getLayoutScale(): number {
  const w = container.clientWidth || window.innerWidth;
  const h = container.clientHeight || window.innerHeight;
  return Math.min(1.0, Math.max(0.62, Math.min(w / 1160, h / 720)));
}

function getPresetZoom(presetName: 'uno' | 'workbench'): number {
  return cameraPresets[presetName].zoom * getLayoutScale();
}

// Check if current camera view is near home view
function isHome(): boolean {
  const home = cameraPresets[activePreset];
  const homeZoom = getPresetZoom(activePreset);
  const azDiff = Math.abs(cameraView.azimuth - home.azimuth);
  const elDiff = Math.abs(cameraView.elevation - home.elevation);
  const zoomDiff = Math.abs(cameraView.zoom - homeZoom);
  const tgtDist = cameraView.target.distanceTo(home.target);
  return azDiff < 0.04 && elDiff < 0.04 && zoomDiff < 0.25 && tgtDist < 1.0;
}

// Camera animation tween engine
interface CameraTargetState {
  target?: THREE.Vector3;
  zoom?: number;
  azimuth?: number;
  elevation?: number;
}
let cameraTween: {
  start: { target: THREE.Vector3; zoom: number; azimuth: number; elevation: number };
  end: { target: THREE.Vector3; zoom: number; azimuth: number; elevation: number };
  startTime: number;
  duration: number;
} | null = null;

function animateCameraTo(targetState: CameraTargetState, duration = 650) {
  cameraTween = {
    start: {
      target: cameraView.target.clone(),
      zoom: cameraView.zoom,
      azimuth: cameraView.azimuth,
      elevation: cameraView.elevation
    },
    end: {
      target: targetState.target ? targetState.target.clone() : cameraView.target.clone(),
      zoom: targetState.zoom !== undefined ? targetState.zoom : cameraView.zoom,
      azimuth: targetState.azimuth !== undefined ? targetState.azimuth : cameraView.azimuth,
      elevation: targetState.elevation !== undefined ? targetState.elevation : cameraView.elevation
    },
    startTime: performance.now(),
    duration
  };
}

// 3D Selection Ring (authentically wraps clicked component on the board)
const selectionRing = new THREE.Group();
const ringMat1 = new THREE.MeshBasicMaterial({ color: 0x1aa3a1, transparent: true, opacity: 0.85, depthWrite: false });
const ringMesh1 = new THREE.Mesh(new THREE.RingGeometry(0.93, 1, 64), ringMat1);
const ringMat2 = new THREE.MeshBasicMaterial({ color: 0x1aa3a1, transparent: true, opacity: 0.45, depthWrite: false });
const ringMesh2 = new THREE.Mesh(new THREE.RingGeometry(0.8, 0.84, 64), ringMat2);
ringMesh1.rotation.x = -Math.PI / 2;
ringMesh2.rotation.x = -Math.PI / 2;
ringMesh1.layers.set(1);
ringMesh2.layers.set(1);
selectionRing.add(ringMesh1, ringMesh2);
selectionRing.visible = false;
scene.add(selectionRing);

// Component metadata dictionary matching Dilum's official definitions
const componentInfo: Record<string, { name: string; desc: string }> = {
  usb: { name: 'USB-B PORT', desc: 'Uploads sketches and powers the board from your computer.' },
  jack: { name: 'DC POWER JACK', desc: 'External DC power (7–12V recommended).' },
  reset: { name: 'RESET BUTTON', desc: 'Restarts your sketch from the top.' },
  mcu: { name: 'ATMEGA328P', desc: 'The 8-bit microcontroller that runs your code at 16 MHz.' },
  dip: { name: 'ATMEGA328P', desc: 'The 8-bit microcontroller that runs your code at 16 MHz.' },
  icsp: { name: 'ICSP HEADER', desc: 'Programs the ATmega328P directly, without the bootloader.' },
  icsp2: { name: 'ICSP HEADER (USB)', desc: 'Programs the ATmega16U2 USB interface.' },
  ecap: { name: '47 µF CAPACITOR', desc: 'Smooths the supply voltage.' },
  crystal: { name: '16 MHZ CRYSTAL', desc: 'Keeps time for the USB interface chip.' },
  qfn: { name: 'ATMEGA16U2', desc: 'Turns USB into serial so your computer can talk to the board.' },
  polyfuse: { name: 'RESETTABLE FUSE', desc: 'Protects your USB port from short circuits.' },
  sot223: { name: '5 V REGULATOR', desc: 'Steps the jack voltage down to a steady 5 V.' },
  soic8: { name: 'LMV358 OP-AMP', desc: 'Switches between USB and jack power automatically.' },
  sma: { name: 'PROTECTION DIODE', desc: 'Blocks reverse voltage from the power jack.' },
  sot23: { name: 'TRANSISTOR', desc: 'A tiny switch used by the power circuitry.' },
  resonator: { name: '16 MHZ RESONATOR', desc: 'Clocks the ATmega328P.' },
  ferrite: { name: 'FERRITE BEAD', desc: 'Filters noise on the USB supply.' },
  digital: { name: 'DIGITAL PINS', desc: 'Pins 0–13 for digital input/output. (~ PWM on some pins)' },
  analog: { name: 'ANALOG PINS', desc: 'A0–A5 for reading analog signals.' },
  power: { name: 'POWER PINS', desc: '5V, 3.3V, GND and VIN for power.' },
  L: { name: '“L” LED', desc: 'Wired to pin 13 — blinks with LED_BUILTIN.' },
  TX: { name: 'TX LED', desc: 'Flickers when the board sends serial data.' },
  RX: { name: 'RX LED', desc: 'Flickers when the board receives serial data.' },
  ON: { name: 'POWER LED', desc: 'Lit whenever the board has power.' }
};

let selectedPart: THREE.Object3D | null = null;
let selectedKey: string | null = null;

const inspectorCard = document.getElementById('inspector-card') as HTMLElement;
const inspTitle = document.getElementById('insp-title') as HTMLElement;
const inspDesc = document.getElementById('insp-desc') as HTMLElement;
const inspClose = document.getElementById('insp-close') as HTMLElement;
const inspFocus = document.getElementById('insp-focus') as HTMLElement;

function selectPart(part: THREE.Object3D | null, customKey?: string) {
  if (!part) {
    if (selectedPart) {
      selectedPart.userData.targetLift = 0;
    }
    selectedPart = null;
    selectedKey = null;
    if (inspectorCard) inspectorCard.classList.remove('is-on');
    selectionRing.visible = false;
    return;
  }

  if (selectedPart && selectedPart !== part) {
    selectedPart.userData.targetLift = 0;
  }

  selectedPart = part;
  selectedKey = customKey || part.userData?.part?.key || part.name;
  selectedPart.userData.targetLift = 4.5;

  const info = (selectedKey && componentInfo[selectedKey]) ||
    (part.userData?.part?.name ? { name: part.userData.part.name.toUpperCase(), desc: part.userData.part.desc || '' } : null) ||
    { name: 'COMPONENT', desc: 'Part of the Arduino Uno system.' };

  if (inspTitle) inspTitle.textContent = info.name;
  if (inspDesc) inspDesc.textContent = info.desc;

  // Position ring
  const box = new THREE.Box3().setFromObject(part);
  const center = box.getCenter(new THREE.Vector3());
  const size = box.getSize(new THREE.Vector3());
  const radius = Math.max(7.5, Math.hypot(size.x, size.z) / 2 + 2.5);
  selectionRing.position.set(center.x, 2.55, center.z);
  selectionRing.scale.setScalar(radius);
  selectionRing.visible = true;

  if (inspectorCard) {
    inspectorCard.classList.remove('is-on');
    void inspectorCard.offsetWidth; // trigger reflow for smooth animation
    inspectorCard.classList.add('is-on');
  }
}

inspClose?.addEventListener('click', () => selectPart(null));

inspFocus?.addEventListener('click', () => {
  if (!selectedPart) return;
  const targetPos = new THREE.Vector3();
  selectedPart.getWorldPosition(targetPos);
  animateCameraTo({
    target: targetPos,
    zoom: 12.0
  }, 750);
});

let activePreset: 'uno' | 'workbench' = 'uno';

let lastHomeZoom = getPresetZoom('uno');

const cameraView = {
  azimuth: cameraPresets.uno.azimuth,
  elevation: cameraPresets.uno.elevation,
  zoom: lastHomeZoom,
  target: cameraPresets.uno.target.clone()
};

const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 900);
camera.layers.enable(1); // Enable sprite glow layer

function updateCamera() {
  const w = container.clientWidth;
  const h = container.clientHeight;
  const cx = w / 2;
  const cy = h / 2;
  const r = cameraView.zoom;

  camera.left = -cx / r;
  camera.right = (w - cx) / r;
  camera.top = cy / r;
  camera.bottom = -(h - cy) / r;
  camera.updateProjectionMatrix();

  const dist = 320;
  camera.position.set(
    cameraView.target.x + Math.sin(cameraView.azimuth) * Math.cos(cameraView.elevation) * dist,
    cameraView.target.y + Math.sin(cameraView.elevation) * dist,
    cameraView.target.z + Math.cos(cameraView.azimuth) * Math.cos(cameraView.elevation) * dist
  );
  camera.lookAt(cameraView.target);
  camera.updateMatrixWorld();
}

function resize(forceHomeZoom = false) {
  const w = container.clientWidth;
  const h = container.clientHeight;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  renderer.setPixelRatio(dpr);
  renderer.setSize(w, h, false);
  outlinePass.setSize(w, h, dpr);
  const nextHomeZoom = getPresetZoom(activePreset);
  if (forceHomeZoom || Math.abs(cameraView.zoom - lastHomeZoom) < 0.25) {
    cameraView.zoom = nextHomeZoom;
  }
  lastHomeZoom = nextHomeZoom;
  updateCamera();
  renderer.shadowMap.needsUpdate = true;
}
window.addEventListener('resize', () => resize(false));
new ResizeObserver(() => resize(false)).observe(container);
resize(true);

// 8. Callouts Overlay & Leader Lines Setup
interface BoardCallout {
  anchor: string;
  via?: string;
  badgeId: string;
  x: number;
  y: number;
  w: number;
  side: 'top' | 'bottom' | 'left' | 'right';
  at: number;
  leg?: number;
  approach?: string;
  ring?: boolean;
}

const calloutConfigs: BoardCallout[] = [
  {
    anchor: 'usb',
    badgeId: 'card-l1-usb',
    x: -498,
    y: -314,
    w: 275,
    side: 'bottom',
    at: 131,
    leg: 30,
    ring: true
  },
  {
    anchor: 'mcu',
    via: 'mcuWay',
    badgeId: 'card-l1-mcu',
    x: -112,
    y: -355,
    w: 268,
    side: 'bottom',
    at: 84
  },
  {
    anchor: 'digital',
    badgeId: 'card-l1-digital',
    x: 278,
    y: -305,
    w: 255,
    side: 'left',
    at: 59,
    leg: 36,
    approach: 'above'
  },
  {
    anchor: 'jack',
    badgeId: 'card-l1-jack',
    x: -512,
    y: 125,
    w: 253,
    side: 'top',
    at: 89,
    leg: 48,
    ring: true
  },
  {
    anchor: 'power',
    badgeId: 'card-l1-power',
    x: -215,
    y: 188,
    w: 220,
    side: 'top',
    at: 82,
    leg: 30,
    ring: true
  },
  {
    anchor: 'analog',
    badgeId: 'card-l1-analog',
    x: 282,
    y: 185,
    w: 223,
    side: 'left',
    at: 54,
    leg: 46,
    ring: true
  }
];

function getCardContactPoint(
  cfg: BoardCallout,
  box: { x: number; y: number; w: number; h: number },
  scale: number
): [number, number] {
  const r = cfg.ring ? 7 : 0;
  const i = cfg.at * scale;
  switch (cfg.side) {
    case 'top':
      return [box.x + i, box.y - r];
    case 'left':
      return [box.x - (!cfg.ring ? 1 : 0), box.y + i];
    case 'right':
      return [box.x + box.w + (!cfg.ring ? 1 : 0), box.y + i];
    default: // 'bottom'
      return [box.x + i, box.y + box.h + r];
  }
}

function getLeaderBendPoint(
  cfg: BoardCallout,
  u: [number, number],
  anchorPt: [number, number],
  scale: number
): [number, number] {
  const leg = (cfg.leg ?? 30) * scale;
  if (cfg.approach === 'above') return [anchorPt[0], anchorPt[1] - leg];
  switch (cfg.side) {
    case 'top': return [u[0], u[1] - leg];
    case 'left': return [u[0] - leg, u[1]];
    case 'right': return [u[0] + leg, u[1]];
    default: return [u[0], u[1] + leg];
  }
}

let hoveredCardKey: string | null = null;

const tmpVec = new THREE.Vector3();

function projectPoint(obj: THREE.Object3D): { x: number; y: number } {
  obj.getWorldPosition(tmpVec);
  tmpVec.project(camera);
  const w = container.clientWidth;
  const h = container.clientHeight;
  return {
    x: (tmpVec.x * 0.5 + 0.5) * w,
    y: (-tmpVec.y * 0.5 + 0.5) * h
  };
}

// Lesson 2 Detailed Technical Callout Cards Configuration (same perimeter editorial style as Lesson 1)
interface Lesson2CardConfig extends BoardCallout {
  anchorObj: THREE.Object3D;
}

const lesson2Cards: Lesson2CardConfig[] = [
  {
    anchor: 'l2-gnd',
    anchorObj: anchorL2GND,
    badgeId: 'card-l2-gnd',
    x: -495,
    y: -275,
    w: 228,
    side: 'right',
    at: 40,
    leg: 48,
    ring: true
  },
  {
    anchor: 'l2-pin13',
    anchorObj: anchorL2Pin13,
    badgeId: 'card-l2-pin13',
    x: -175,
    y: -295,
    w: 230,
    side: 'bottom',
    at: 86,
    leg: 36,
    ring: true
  },
  {
    anchor: 'l2-led',
    anchorObj: anchorL2LED,
    badgeId: 'card-l2-led',
    x: 205,
    y: -290,
    w: 225,
    side: 'bottom',
    at: 68,
    leg: 54,
    ring: true
  },
  {
    anchor: 'l2-builtin',
    anchorObj: anchorL2Builtin,
    badgeId: 'card-l2-builtin',
    x: -480,
    y: 175,
    w: 232,
    side: 'top',
    at: 132,
    leg: 40,
    ring: true
  },
  {
    anchor: 'l2-resistor',
    anchorObj: anchorL2Resistor,
    badgeId: 'card-l2-resistor',
    x: 205,
    y: 185,
    w: 225,
    side: 'left',
    at: 40,
    leg: 46,
    ring: true
  }
];

function updateCallouts() {
  let svgContent = '';
  const w = container.clientWidth;
  const h = container.clientHeight;

  if (!breadboardGroup.visible) {
    // ==========================================
    // LESSON 1: MEET THE BOARD (Uno Callout Badges)
    // ==========================================
    // Hide Lesson 2 elements
    for (const card of lesson2Cards) {
      const el = document.getElementById(card.badgeId);
      if (el) el.style.display = 'none';
    }
    const pD13 = document.getElementById('pill-wire-d13');
    const pGnd = document.getElementById('pill-wire-gnd');
    if (pD13) pD13.style.display = 'none';
    if (pGnd) pGnd.style.display = 'none';

    const cx = w / 2;
    const cy = h / 2;
    // Unified responsive scale factor keeping board and peripheral cards aligned
    const scale = getLayoutScale();

    const isAtHome = isHome();
    const isInspectorOpen = !!(selectedPart && inspectorCard && inspectorCard.classList.contains('is-on'));
    const isSchematicOpen = !!(schematicCard && schematicCard.classList.contains('is-on'));
    const shouldShowLargeCards = isAtHome && !isInspectorOpen && !isSchematicOpen;

    const calloutsLayer = document.getElementById('callouts-layer');
    const tagsLayer = document.getElementById('tags-layer');

    if (calloutsLayer) calloutsLayer.classList.toggle('is-free', !shouldShowLargeCards);
    if (tagsLayer) {
      tagsLayer.style.display = 'block';
      tagsLayer.classList.toggle('is-free', !isAtHome);
    }
    calloutsSvg.classList.toggle('is-free', !shouldShowLargeCards);

    for (const cfg of calloutConfigs) {
      const badgeEl = document.getElementById(cfg.badgeId);
      const tagEl = document.getElementById(`tag-${cfg.anchor}`);
      const targetAnchor = (anchors as any)[cfg.anchor];
      if (!targetAnchor) continue;

      const pt = projectPoint(targetAnchor);

      // Position compact tag badge directly adjacent to 3D anchor
      if (tagEl) {
        tagEl.style.transform = `translate(${Math.round(pt.x + 13)}px, ${Math.round(pt.y - 13)}px)`;
      }

      const isHot = (currentlyHoveredPart && currentlyHoveredPart === keyToPartMap[cfg.anchor]) ||
        (hoveredCardKey === cfg.anchor) ||
        (selectedKey === cfg.anchor);

      if (shouldShowLargeCards && badgeEl) {
        badgeEl.style.display = 'flex';

        let badgeX = cx + cfg.x * scale;
        let badgeY = cy + cfg.y * scale;
        let badgeW = Math.max(195, cfg.w * scale);

        const pad = 12;
        badgeX = Math.max(pad, Math.min(w - badgeW - pad, badgeX));
        const badgeH = badgeEl.offsetHeight || 64;
        const toolbarEl = document.querySelector('.camera-toolbar') as HTMLElement | null;
        const toolbarW = toolbarEl ? toolbarEl.offsetWidth : 280;
        const toolbarH = toolbarEl ? toolbarEl.offsetHeight : 38;
        const overlapsToolbarX = (badgeX + badgeW > cx - toolbarW / 2 - 8) && (badgeX < cx + toolbarW / 2 + 8);
        const maxBottomY = overlapsToolbarX ? (h - 12 - toolbarH - 10 - badgeH) : (h - badgeH - pad);
        badgeY = Math.max(pad, Math.min(maxBottomY, badgeY));

        badgeEl.style.left = `${badgeX}px`;
        badgeEl.style.top = `${badgeY}px`;
        badgeEl.style.width = `${badgeW}px`;

        const box = { x: badgeX, y: badgeY, w: badgeW, h: badgeH };
        const u = getCardContactPoint(cfg, box, scale);

        let pathD = '';
        let viaPt: { x: number; y: number } | null = null;
        if (cfg.via && (anchors as any)[cfg.via]) {
          viaPt = projectPoint((anchors as any)[cfg.via]);
          pathD = `M ${u[0]} ${u[1]} L ${viaPt.x} ${viaPt.y} L ${pt.x} ${pt.y}`;
        } else {
          const bend = getLeaderBendPoint(cfg, u, [pt.x, pt.y], scale);
          pathD = `M ${u[0]} ${u[1]} L ${bend[0]} ${bend[1]} L ${pt.x} ${pt.y}`;
        }

        svgContent += `
          <g class="leader ${isHot ? 'is-hot' : ''}">
            <path class="leader-card-path" d="${pathD}" fill="none" stroke="${isHot ? '#00a8ad' : '#1d2236'}" stroke-width="${isHot ? '2.2' : '1.6'}" stroke-dasharray="5 4" stroke-linecap="butt" />
            ${cfg.ring ? `<circle class="leader-card-path" cx="${u[0]}" cy="${u[1]}" r="4.6" fill="#fdf8ef" stroke="#00a8ad" stroke-width="2.4" />` : ''}
            ${viaPt ? `
              <g class="leader-card-path" transform="translate(${viaPt.x}, ${viaPt.y})">
                <circle r="7.2" fill="rgba(26, 163, 161, 0.18)" />
                <circle r="4.0" fill="#e9fbfa" stroke="#00a8ad" stroke-width="2.4" />
              </g>
            ` : ''}
            <g transform="translate(${pt.x}, ${pt.y})">
              <circle r="12" fill="transparent" />
              <circle r="7.6" fill="rgba(26, 163, 161, 0.22)" />
              <circle r="6.4" fill="#e9fbfa" stroke="#00a8ad" stroke-width="3.2" />
            </g>
          </g>
        `;
      } else {
        if (badgeEl) badgeEl.style.display = 'none';
        // When rotated/zoomed: render clean anchor dot on the board
        svgContent += `
          <g class="leader ${isHot ? 'is-hot' : ''}">
            <g transform="translate(${pt.x}, ${pt.y})">
              <circle r="12" fill="transparent" />
              <circle r="7.6" fill="rgba(26, 163, 161, 0.22)" />
              <circle r="6.4" fill="#e9fbfa" stroke="#00a8ad" stroke-width="3.2" />
            </g>
          </g>
        `;
      }
    }

    // Dynamic Inspector Leader Line to Selected Part
    if (selectedPart && inspectorCard && inspectorCard.classList.contains('is-on')) {
      const pt = projectPoint(selectedPart);
      const isPartOnRight = pt.x > w / 2;
      if (isPartOnRight) {
        // Place on top-left if part is on right
        inspectorCard.style.left = '16px';
        inspectorCard.style.right = 'auto';
        inspectorCard.style.top = '16px';
      } else {
        // Place on top-right if part is on left (matches user prompt)
        inspectorCard.style.left = 'auto';
        inspectorCard.style.right = '16px';
        inspectorCard.style.top = '16px';
      }

      const cardRect = inspectorCard.getBoundingClientRect();
      const containerRect = container.getBoundingClientRect();
      const cardX = isPartOnRight
        ? (cardRect.right - containerRect.left)
        : (cardRect.left - containerRect.left);
      const cardY = cardRect.top - containerRect.top + cardRect.height / 2;

      // Authentic orthogonal step-down leader line matching Dilum's inspector styling
      const exitX = isPartOnRight
        ? (cardRect.left - containerRect.left + 50)
        : (cardRect.right - containerRect.left - 50);
      const exitY = cardRect.bottom - containerRect.top;
      const pathD = pt.y > exitY + 8
        ? `M ${exitX} ${exitY} L ${exitX} ${Math.min(pt.y - 4, exitY + 22)} L ${pt.x} ${pt.y}`
        : `M ${cardX} ${cardY} L ${pt.x} ${pt.y}`;

      svgContent += `
        <g class="insp-leader is-on">
          <path d="${pathD}" />
          <circle cx="${pt.x}" cy="${pt.y}" r="4.6" class="dot-end" />
        </g>
      `;
    }
  } else {
    // ==========================================
    // LESSON 2: BLINK AN LED (Circuit Cards & Wire Pills)
    // ==========================================
    // Hide Lesson 1 badges
    for (const cfg of calloutConfigs) {
      const badgeEl = document.getElementById(cfg.badgeId);
      if (badgeEl) badgeEl.style.display = 'none';
    }

    const cx = w / 2;
    const cy = h / 2;
    const scale = getLayoutScale();
    const isAtHome = isHome();
    const isSchematicOpen = !!(schematicCard && schematicCard.classList.contains('is-on'));
    const showL2Cards = isAtHome && !isSchematicOpen;
    const calloutsLayer = document.getElementById('callouts-layer');
    const tagsLayer = document.getElementById('tags-layer');
    if (tagsLayer) tagsLayer.style.display = 'none';
    if (calloutsLayer) calloutsLayer.classList.toggle('is-free', !showL2Cards);
    calloutsSvg.classList.toggle('is-free', !showL2Cards);

    // Position and show Lesson 2 cards with identical editorial leader lines as Lesson 1
    for (const card of lesson2Cards) {
      const cardEl = document.getElementById(card.badgeId);
      if (!cardEl || !card.anchorObj) continue;

      const pt = projectPoint(card.anchorObj);

      if (showL2Cards) {
        cardEl.style.display = 'flex';
        let badgeX = cx + card.x * scale;
        let badgeY = cy + card.y * scale;
        const badgeW = Math.max(195, card.w * scale);

        const pad = 12;
        badgeX = Math.max(pad, Math.min(w - badgeW - pad, badgeX));
        const badgeH = cardEl.offsetHeight || 64;
        badgeY = Math.max(pad, Math.min(h - badgeH - pad, badgeY));

        cardEl.style.left = `${badgeX}px`;
        cardEl.style.top = `${badgeY}px`;
        cardEl.style.width = `${badgeW}px`;

        const box = { x: badgeX, y: badgeY, w: badgeW, h: badgeH };
        const u = getCardContactPoint(card, box, scale);
        const bend = getLeaderBendPoint(card, u, [pt.x, pt.y], scale);
        const pathD = `M ${u[0]} ${u[1]} L ${bend[0]} ${bend[1]} L ${pt.x} ${pt.y}`;
        const isCardHidden = cardEl.classList.contains('l2-hidden');

        if (!isCardHidden) {
          svgContent += `
            <g class="leader">
              <path class="leader-card-path" d="${pathD}" fill="none" stroke="#1d2236" stroke-width="1.6" stroke-dasharray="5 4" stroke-linecap="butt" />
              ${card.ring ? `<circle class="leader-card-path" cx="${u[0]}" cy="${u[1]}" r="4.6" fill="#fdf8ef" stroke="#00a8ad" stroke-width="2.4" />` : ''}
              <g transform="translate(${pt.x}, ${pt.y})">
                <circle r="12" fill="transparent" />
                <circle r="7.6" fill="rgba(26, 163, 161, 0.22)" />
                <circle r="6.4" fill="#e9fbfa" stroke="#00a8ad" stroke-width="3.2" />
              </g>
            </g>
          `;
        }
      } else {
        cardEl.style.display = 'none';
        svgContent += `
          <g class="leader">
            <g transform="translate(${pt.x}, ${pt.y})">
              <circle r="12" fill="transparent" />
              <circle r="7.6" fill="rgba(26, 163, 161, 0.22)" />
              <circle r="6.4" fill="#e9fbfa" stroke="#00a8ad" stroke-width="3.2" />
            </g>
          </g>
        `;
      }
    }

    // Position and show floating wire pills riding on the curved jumper wires (only when Current Flow is enabled)
    const pD13 = document.getElementById('pill-wire-d13');
    if (pD13) {
      if (showCurrentFlow && anchorWireD13) {
        pD13.style.display = 'flex';
        const ptD13 = projectPoint(anchorWireD13);
        pD13.style.left = `${ptD13.x}px`;
        pD13.style.top = `${ptD13.y}px`;
      } else {
        pD13.style.display = 'none';
      }
    }

    const pGnd = document.getElementById('pill-wire-gnd');
    if (pGnd) {
      if (showCurrentFlow && anchorWireGnd) {
        pGnd.style.display = 'flex';
        const ptGnd = projectPoint(anchorWireGnd);
        pGnd.style.left = `${ptGnd.x}px`;
        pGnd.style.top = `${ptGnd.y}px`;
      } else {
        pGnd.style.display = 'none';
      }
    }
  }

  calloutsSvg.innerHTML = svgContent;
}

// 9. Raycaster & Interactive Hover / Tooltip Engine
const raycaster = new THREE.Raycaster();
const mouse = new THREE.Vector2();

const hoverPartCard = document.getElementById('hover-part-card') as HTMLElement;
const hoverPartTitle = document.getElementById('hover-part-title') as HTMLElement;
const hoverPartDesc = document.getElementById('hover-part-desc') as HTMLElement;
let currentlyHoveredPart: THREE.Object3D | null = null;
const lastPointerStagePos = { x: 0, y: 0 };

function positionHoverCard(targetObj: THREE.Object3D) {
  if (!hoverPartCard) return;
  const pt = projectPoint(targetObj);
  const w = container.clientWidth;
  const h = container.clientHeight;
  const cardW = hoverPartCard.offsetWidth || 210;
  const cardH = hoverPartCard.offsetHeight || 64;
  const pad = 14;

  let x: number;
  let y: number;

  if (targetObj === breadboard) {
    // Follow along the cursor with smart edge-flipping so it never covers what's under the cursor
    x = lastPointerStagePos.x + 22;
    if (x + cardW > w - pad) {
      x = lastPointerStagePos.x - cardW - 18;
    }
    y = lastPointerStagePos.y + 14;
    if (y + cardH > h - pad) {
      y = lastPointerStagePos.y - cardH - 14;
    }
  } else {
    // Place cleanly to the right (or left if near right edge) of the hovered component
    x = pt.x + 28;
    if (x + cardW > w - pad) {
      x = pt.x - cardW - 28;
    }
    y = pt.y - 12;
  }

  x = Math.max(pad, Math.min(w - cardW - pad, x));
  y = Math.max(pad, Math.min(h - cardH - pad, y));
  hoverPartCard.style.left = `${x}px`;
  hoverPartCard.style.top = `${y}px`;
}

let isResetPressed = false;
let isDragging = false;
let isPanning = false;
let prevPointer = { x: 0, y: 0 };
let resetToastTimeout: number | null = null;

function showTooltip(e: PointerEvent, title: string, desc: string) {
  const rect = container.getBoundingClientRect();
  const titleEl = document.getElementById('tooltip-title');
  const descEl = document.getElementById('tooltip-desc');
  if (titleEl) titleEl.textContent = title;
  if (descEl) descEl.textContent = desc;
  partTooltip.classList.remove('hidden');
  partTooltip.style.left = `${e.clientX - rect.left}px`;
  partTooltip.style.top = `${e.clientY - rect.top}px`;
}

function checkInteractiveHover(e: PointerEvent): boolean {
  const rect = container.getBoundingClientRect();
  lastPointerStagePos.x = e.clientX - rect.left;
  lastPointerStagePos.y = e.clientY - rect.top;
  mouse.x = (lastPointerStagePos.x / container.clientWidth) * 2 - 1;
  mouse.y = -(lastPointerStagePos.y / container.clientHeight) * 2 + 1;

  raycaster.setFromCamera(mouse, camera);

  // 1. Check Reset Button
  const resetTargets = [resetCapMesh, resetButtonObj].filter(Boolean) as THREE.Object3D[];
  if (raycaster.intersectObjects(resetTargets, true).length > 0) {
    container.style.cursor = 'pointer';
    if (hoverPartTitle) hoverPartTitle.textContent = 'RESET BUTTON';
    if (hoverPartDesc) hoverPartDesc.textContent = 'Restarts your sketch from the top.';
    if (hoverPartCard) {
      hoverPartCard.classList.remove('hidden');
      positionHoverCard(resetButtonObj || resetCapMesh!);
    }
    return true;
  }

  // 2. Check Discrete Uno Board Components for 3D Mechanical Lift & Floating Card
  const hits = raycaster.intersectObjects(unoBoard.children, true);
  let foundPart: THREE.Object3D | null = null;
  for (const hit of hits) {
    const p = findLiftableParent(hit.object);
    if (p) {
      foundPart = p;
      break;
    }
  }

  currentlyHoveredPart = foundPart;

  // Set target lift height (+4.5 mm) for hovered component
  liftableParts.forEach(part => {
    part.userData.targetLift = (part === currentlyHoveredPart) ? 4.5 : 0.0;
  });

  if (currentlyHoveredPart && currentlyHoveredPart.userData?.part) {
    container.style.cursor = 'pointer';
    const info = currentlyHoveredPart.userData.part;
    if (hoverPartTitle) hoverPartTitle.textContent = (info.name || 'COMPONENT').toUpperCase();
    if (hoverPartDesc) hoverPartDesc.textContent = info.desc || '';
    if (hoverPartCard) {
      hoverPartCard.classList.remove('hidden');
      positionHoverCard(currentlyHoveredPart);
    }
    partTooltip.classList.add('hidden');
    return false;
  } else {
    if (hoverPartCard) hoverPartCard.classList.add('hidden');
  }

  // 3. Check Other Interactive Workbench Objects (when breadboard is visible)
  if (breadboardGroup.visible && !lesson2Anim) {
    const interactiveTargets = [led5mm, resistor, wireD13, wireGnd, breadboard];

    for (const obj of interactiveTargets) {
      if (raycaster.intersectObject(obj, true).length > 0) {
        currentlyHoveredPart = obj;
        obj.userData.targetLift = obj.userData.liftAmount ?? 4.5;
        if (!isDragging) container.style.cursor = 'pointer';
        const info = obj.userData.part || { name: 'COMPONENT', desc: '' };
        if (hoverPartTitle) hoverPartTitle.textContent = info.name;
        if (hoverPartDesc) hoverPartDesc.textContent = info.desc;
        if (hoverPartCard) {
          hoverPartCard.classList.remove('hidden');
          positionHoverCard(obj);
        }
        partTooltip.classList.add('hidden');
        return false;
      }
    }
  }

  if (!isDragging) {
    container.style.cursor = 'default';
  }
  partTooltip.classList.add('hidden');
  return false;
}

// Link 2D cards with 3D component lift
const cardKeyMapping: Record<string, string> = {
  usb: 'usb',
  jack: 'jack',
  mcu: 'dip',
  power: 'power',
  analog: 'analog',
  digital: 'digitalA'
};

document.querySelectorAll('.callout-card').forEach(card => {
  const key = card.getAttribute('data-key');
  if (!key) return;
  const mappedKey = cardKeyMapping[key] || key;
  const targetObj = keyToPartMap[mappedKey];

  card.addEventListener('pointerenter', () => {
    hoveredCardKey = key;
    if (targetObj) {
      targetObj.userData.targetLift = 4.5;
    }
  });

  card.addEventListener('pointerleave', () => {
    if (hoveredCardKey === key) hoveredCardKey = null;
    if (targetObj && targetObj !== currentlyHoveredPart) {
      targetObj.userData.targetLift = 0.0;
    }
  });
});

// Trigger Authentic Arduino Optiboot Bootloader Sequence
function triggerArduinoReset() {
  // 1. Show the reset toast banner
  resetToast.classList.remove('hidden');
  if (resetToastTimeout) clearTimeout(resetToastTimeout);
  resetToastTimeout = window.setTimeout(() => {
    resetToast.classList.add('hidden');
  }, 2800);

  // 2. Pause ongoing sketch loop
  if (blinkInterval) {
    clearInterval(blinkInterval);
    blinkInterval = null;
  }

  // 3. Highlight void setup()
  document.querySelectorAll('.editor-pre code span').forEach(el => el.classList.remove('line-highlight'));
  const lineSetup = document.querySelector('.editor-pre code span:nth-of-type(2)');
  lineSetup?.classList.add('line-highlight');

  // 4. Authentic Optiboot Bootloader 3-Flash Sequence (amber "L" LED + breadboard LED rapid pulses)
  const flashes = [0, 80, 160, 240, 320, 400];
  flashes.forEach((delay, idx) => {
    setTimeout(() => {
      const state = idx % 2 === 0;
      if (leds && leds.L) {
        leds.L.emissive.setHex(state ? 0xff8800 : 0x000000);
        leds.L.emissiveIntensity = state ? 3.0 : 0.0;
      }
      if (led5mm?.userData?.light) {
        led5mm.userData.light.lens.emissiveIntensity = state ? 2.5 : 0.05;
        if (led5mm.userData.light.glow) {
          led5mm.userData.light.glow.visible = state;
        }
      }
      if (leds && leds.TX && leds.RX) {
        leds.TX.emissive.setHex(state ? 0xffaa00 : 0x000000);
        leds.TX.emissiveIntensity = state ? 1.5 : 0.0;
        leds.RX.emissive.setHex(state ? 0xffaa00 : 0x000000);
        leds.RX.emissiveIntensity = state ? 1.5 : 0.0;
      }
    }, delay);
  });

  // 5. Resume sketch execution if running
  setTimeout(() => {
    lineSetup?.classList.remove('line-highlight');
    if (isRunning) {
      startSketchLoop();
    } else {
      setLedState(false);
    }
  }, 750);
}

// Pointer Events for Interaction, Orbiting & Panning
let pointerDownPos = { x: 0, y: 0 };
let pointerDownTime = 0;

container.addEventListener('pointerdown', (e) => {
  pointerDownPos = { x: e.clientX, y: e.clientY };
  pointerDownTime = performance.now();

  if (checkInteractiveHover(e)) {
    isResetPressed = true;
    isDragging = false;
    sound.playButtonPress();

    // Physical mechanical depress
    if (resetCapMesh) {
      resetCapMesh.position.y = 1.85; // pressed down
    }
    return;
  }

  if (e.button === 2 || e.altKey) {
    isPanning = true;
  } else {
    isDragging = true;
  }
  prevPointer = { x: e.clientX, y: e.clientY };
});

window.addEventListener('pointermove', (e) => {
  checkInteractiveHover(e);

  const dx = e.clientX - prevPointer.x;
  const dy = e.clientY - prevPointer.y;
  prevPointer = { x: e.clientX, y: e.clientY };

  if (isPanning) {
    const panFactor = 0.15 / cameraView.zoom;
    cameraView.target.x -= dx * panFactor;
    cameraView.target.z += dy * panFactor;
    updateCamera();
    return;
  }

  if (!isDragging) return;

  cameraView.azimuth -= dx * 0.008;
  cameraView.elevation = Math.max(26 * DEG2RAD, Math.min(80 * DEG2RAD, cameraView.elevation + dy * 0.008));
  updateCamera();
});

window.addEventListener('pointerup', (e) => {
  if (isResetPressed) {
    isResetPressed = false;
    sound.playButtonRelease();

    // Physical spring snap back up
    if (resetCapMesh) {
      resetCapMesh.position.y = 2.75;
    }

    triggerArduinoReset();
  } else {
    const clickDist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
    if (clickDist < 6) {
      if (currentlyHoveredPart) {
        selectPart(currentlyHoveredPart);
      } else {
        // Deselect when clicking on empty stage background
        selectPart(null);
      }
    }
  }
  isDragging = false;
  isPanning = false;
});

window.addEventListener('pointercancel', () => {
  if (isResetPressed && resetCapMesh) {
    resetCapMesh.position.y = 2.75;
  }
  isResetPressed = false;
  isDragging = false;
  isPanning = false;
});

// Mouse Wheel Zoom
container.addEventListener('wheel', (e) => {
  e.preventDefault();
  const factor = e.deltaY < 0 ? 1.08 : 0.92;
  cameraView.zoom = Math.max(3.5, Math.min(20, cameraView.zoom * factor));
  updateCamera();
}, { passive: false });

container.addEventListener('contextmenu', (e) => e.preventDefault());

// Schematic Overlay Card Toggle & Sync
const schematicCard = document.getElementById('schematic-card');
const schematicSub = document.getElementById('schematic-sub');
const schematicSvgL1 = document.getElementById('schematic-svg-l1');
const schematicSvgL2 = document.getElementById('schematic-svg-l2');
const camSchematicBtn = document.getElementById('cam-schematic');
const schematicCloseBtn = document.getElementById('schematic-close');
const schematicLedDiode = document.getElementById('schematic-led-diode');
const schematicLedRays = document.getElementById('schematic-led-rays');
const schematicPinState = document.getElementById('schematic-pin-state');
const schematicL1LedDiode = document.getElementById('schematic-l1-led-diode');
const schematicL1LedRays = document.getElementById('schematic-l1-led-rays');
const schematicL1PinState = document.getElementById('schematic-l1-pin-state');
const schematicWires = document.querySelectorAll('.schematic-wire');
const serialMonitor = document.getElementById('serial-monitor');
const serialLog = document.getElementById('serial-log');
const serialCloseBtn = document.getElementById('serial-close');
let serialHiddenByUser = false;

serialCloseBtn?.addEventListener('click', () => {
  serialHiddenByUser = true;
  if (serialMonitor) serialMonitor.style.display = 'none';
});

function appendSerialLine(text: string) {
  if (!serialLog) return;
  const row = document.createElement('div');
  row.textContent = text;
  serialLog.appendChild(row);
  while (serialLog.children.length > 24) {
    serialLog.removeChild(serialLog.firstChild!);
  }
  serialLog.scrollTop = serialLog.scrollHeight;
}

function syncSchematicContent() {
  const isL2 = breadboardGroup.visible;
  if (schematicSub) schematicSub.textContent = isL2 ? 'BLINK AN LED' : 'MEET THE BOARD';
  if (schematicSvgL1) schematicSvgL1.style.display = isL2 ? 'none' : 'block';
  if (schematicSvgL2) schematicSvgL2.style.display = isL2 ? 'block' : 'none';
}

function toggleSchematic(force?: boolean) {
  if (!schematicCard) return;
  const next = force !== undefined ? force : !schematicCard.classList.contains('is-on');
  syncSchematicContent();
  schematicCard.classList.toggle('is-on', next);
  schematicCard.setAttribute('aria-hidden', String(!next));
  camSchematicBtn?.classList.toggle('active-pill', next);
  updateCallouts();
}

camSchematicBtn?.addEventListener('click', () => toggleSchematic());
schematicCloseBtn?.addEventListener('click', () => toggleSchematic(false));

const camCurrentFlowBtn = document.getElementById('cam-current-flow');
let showCurrentFlow = true;

function toggleCurrentFlow(force?: boolean) {
  showCurrentFlow = force !== undefined ? force : !showCurrentFlow;
  camCurrentFlowBtn?.classList.toggle('active-pill', showCurrentFlow);
  wireD13Flow.setFlowing(showCurrentFlow && ledState);
  wireGndFlow.setFlowing(showCurrentFlow && ledState);
  updateCallouts();
}

camCurrentFlowBtn?.addEventListener('click', () => toggleCurrentFlow());

window.addEventListener('keydown', (e) => {
  const tag = (e.target as HTMLElement)?.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA') return;
  if (e.key === 'c' || e.key === 'C') {
    toggleSchematic();
  } else if (e.key === 'f' || e.key === 'F') {
    toggleCurrentFlow();
  }
});

// Camera Toolbar Buttons
document.getElementById('cam-rot-ccw')?.addEventListener('click', () => {
  cameraView.azimuth -= 15 * DEG2RAD;
  updateCamera();
});
document.getElementById('cam-rot-cw')?.addEventListener('click', () => {
  cameraView.azimuth += 15 * DEG2RAD;
  updateCamera();
});
document.getElementById('cam-zoom-in')?.addEventListener('click', () => {
  cameraView.zoom = Math.min(18, cameraView.zoom + 1.2);
  updateCamera();
});
document.getElementById('cam-zoom-out')?.addEventListener('click', () => {
  cameraView.zoom = Math.max(4, cameraView.zoom - 1.2);
  updateCamera();
});
document.getElementById('cam-reset')?.addEventListener('click', () => {
  const preset = cameraPresets[activePreset];
  animateCameraTo({
    target: preset.target,
    zoom: getPresetZoom(activePreset),
    azimuth: preset.azimuth,
    elevation: preset.elevation
  }, 700);
});

// Wire up compact tag badges & callout cards for component selection
document.querySelectorAll('.tag').forEach(tag => {
  const key = tag.getAttribute('data-key');
  if (!key) return;
  const mappedKey = cardKeyMapping[key] || key;
  const targetObj = keyToPartMap[mappedKey] || (anchors as any)[key];

  tag.addEventListener('click', (e) => {
    e.stopPropagation();
    if (targetObj) {
      selectPart(targetObj, key);
    }
  });

  tag.addEventListener('pointerenter', () => {
    hoveredCardKey = key;
    if (targetObj) {
      targetObj.userData.targetLift = 4.5;
    }
  });

  tag.addEventListener('pointerleave', () => {
    if (hoveredCardKey === key) hoveredCardKey = null;
    if (targetObj && targetObj !== selectedPart && targetObj !== currentlyHoveredPart) {
      targetObj.userData.targetLift = 0.0;
    }
  });
});

document.querySelectorAll('.callout-card').forEach(card => {
  const key = card.getAttribute('data-key');
  if (!key) return;
  const mappedKey = cardKeyMapping[key] || key;
  const targetObj = keyToPartMap[mappedKey] || (anchors as any)[key];

  card.addEventListener('click', () => {
    if (targetObj) {
      selectPart(targetObj, key);
    }
  });
});
document.getElementById('cam-tilt-up')?.addEventListener('click', () => {
  cameraView.elevation = Math.min(80 * DEG2RAD, cameraView.elevation + 8 * DEG2RAD);
  updateCamera();
});
document.getElementById('cam-tilt-down')?.addEventListener('click', () => {
  cameraView.elevation = Math.max(26 * DEG2RAD, cameraView.elevation - 8 * DEG2RAD);
  updateCamera();
});

// 10. Interactive Tabs
const tabs = document.querySelectorAll('.panel-tab');
tabs.forEach(tab => {
  tab.addEventListener('click', () => {
    tabs.forEach(t => t.classList.remove('active'));
    tab.classList.add('active');
    const target = (tab as HTMLElement).dataset.tab;
    document.querySelectorAll('.tab-content').forEach(content => {
      content.classList.toggle('active', content.id === `tab-${target}`);
    });
  });
});

// 11. Interactive Sketch Run & Synchronized LED Illumination
const btnRunSketch = document.getElementById('btn-run-sketch') as HTMLButtonElement;
const lineHigh = document.getElementById('line-high');
const lineLow = document.getElementById('line-low');
let isRunning = false;
let blinkInterval: number | null = null;
let ledState = false;

function setLedState(state: boolean) {
  ledState = state;
  // 1. Onboard Arduino Uno "L" LED
  if (leds && leds.L) {
    leds.L.emissive.setHex(state ? 0xff8800 : 0x000000);
    leds.L.emissiveIntensity = state ? 2.5 : 0.0;
  }
  // 2. External 5mm Red Breadboard LED & Surface Glow
  setLEDState(led5mm, state);
  ledSurfaceGlow.material.opacity = state ? 0.65 : 0.0;

  // 3. Electrical Current Flow in Wires (respecting Current Flow toggle)
  wireD13Flow.setFlowing(showCurrentFlow && state);
  wireGndFlow.setFlowing(showCurrentFlow && state);

  // Sync Schematic LED Diode, Pin State Label, and Animated Wire Current (Lesson 1 & 2)
  if (schematicLedDiode) {
    schematicLedDiode.setAttribute('fill', state ? '#ff3b30' : '#b8322a');
  }
  if (schematicLedRays) {
    schematicLedRays.setAttribute('opacity', state ? '1' : '0.28');
  }
  if (schematicPinState) {
    schematicPinState.textContent = state ? 'HIGH' : 'LOW';
    schematicPinState.setAttribute('fill', state ? '#d64527' : '#8c8577');
  }
  if (schematicL1LedDiode) {
    schematicL1LedDiode.setAttribute('fill', state ? '#fbbf24' : '#c98a1e');
  }
  if (schematicL1LedRays) {
    schematicL1LedRays.setAttribute('opacity', state ? '1' : '0.28');
  }
  if (schematicL1PinState) {
    schematicL1PinState.textContent = state ? 'HIGH' : 'LOW';
    schematicL1PinState.setAttribute('fill', state ? '#d64527' : '#8c8577');
  }
  schematicWires.forEach(w => w.classList.toggle('is-high', state));

  // Append to Serial Monitor when sketch is running
  if (isRunning) {
    appendSerialLine(state ? 'D13 -> HIGH' : 'D13 -> LOW');
  }

  // 4. Update Floating Wire Pill Status (● HIGH / LOW)
  const pillD13 = document.getElementById('pill-wire-d13');
  const pillD13Text = document.getElementById('pill-wire-d13-text');
  if (pillD13 && pillD13Text) {
    pillD13.classList.toggle('high', state);
    pillD13Text.textContent = state ? 'HIGH' : 'LOW';
  }

  // 5. Code Editor Line Highlight
  if (state) {
    lineHigh?.classList.add('line-highlight');
    lineLow?.classList.remove('line-highlight');
  } else {
    lineHigh?.classList.remove('line-highlight');
    lineLow?.classList.add('line-highlight');
  }
}
(window as any).__setLedState = setLedState;

function startSketchLoop() {
  if (blinkInterval) clearInterval(blinkInterval);
  blinkInterval = window.setInterval(() => {
    setLedState(!ledState);
  }, 750);
}

function stopSketch() {
  isRunning = false;
  btnRunSketch.classList.remove('running');
  btnRunSketch.innerHTML = '<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><polygon points="5 3 19 12 5 21 5 3"></polygon></svg>';
  btnRunSketch.title = 'Run Sketch';
  if (blinkInterval) clearInterval(blinkInterval);
  blinkInterval = null;
  if (serialMonitor) serialMonitor.style.display = 'none';
  setLedState(false);
  lineHigh?.classList.remove('line-highlight');
  lineLow?.classList.remove('line-highlight');
}

btnRunSketch.addEventListener('click', () => {
  if (!isRunning) {
    isRunning = true;
    btnRunSketch.classList.add('running');
    btnRunSketch.innerHTML = '<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><rect x="6" y="6" width="12" height="12" rx="1.5"></rect></svg>';
    btnRunSketch.title = 'Stop Sketch';
    serialHiddenByUser = false;
    if (serialMonitor) serialMonitor.style.display = 'block';
    if (serialLog) serialLog.innerHTML = '';
    setLedState(true);
    startSketchLoop();
  } else {
    stopSketch();
  }
});

// 12. Lesson Carousel Interaction & Choreographed Transition
const lessonBtn1 = document.getElementById('lesson-btn-1');
const lessonBtn2 = document.getElementById('lesson-btn-2');

interface Lesson2AnimState {
  startTime: number;
  sketchStarted: boolean;
}
let lesson2Anim: Lesson2AnimState | null = null;

function setWireDrawProgress(wireGroup: THREE.Group, progress: number) {
  const p = Math.max(0, Math.min(1, progress));
  let tubeIndex = 0;
  wireGroup.traverse((c: any) => {
    if (!c.isMesh || !c.geometry) return;
    if (c.geometry.type === 'TubeGeometry') {
      const total = c.geometry.index ? c.geometry.index.count : c.geometry.attributes.position.count;
      const drawCount = Math.floor((total * p) / 6) * 6;
      c.geometry.setDrawRange(0, p >= 0.995 ? Infinity : Math.max(0, drawCount));
      c.visible = p > 0.01;
      tubeIndex++;
    } else {
      // Show start connector immediately when wire begins, end connector when wire arrives
      const pos = c.position;
      const isEndB = pos.x > 40;
      c.visible = isEndB ? p >= 0.92 : p > 0.01;
    }
  });
  void tubeIndex;
}

function resetLesson2RestState() {
  breadboard.position.set(88, -4.0, -50);
  breadboard.scale.setScalar(1.0);
  breadboard.visible = true;
  resistor.position.copy(bbCol12b);
  resistor.visible = true;
  led5mm.position.copy(bbCol14_5c);
  led5mm.visible = true;
  wireD13.position.y = wireD13.userData.restY || 0;
  wireGnd.position.y = wireGnd.userData.restY || 0;
  wireD13.visible = true;
  wireGnd.visible = true;
  workbenchLiftables.forEach(part => {
    part.userData.currentLift = 0;
    part.userData.targetLift = 0;
  });
  setWireDrawProgress(wireD13, 1);
  setWireDrawProgress(wireGnd, 1);
  for (const card of lesson2Cards) {
    document.getElementById(card.badgeId)?.classList.remove('l2-hidden');
  }
}

lessonBtn1?.addEventListener('click', () => {
  if (isRunning) stopSketch();
  lessonBtn1.classList.add('active');
  lessonBtn2?.classList.remove('active');
  lesson2Anim = null;
  activePreset = 'uno';
  resetLesson2RestState();
  breadboardGroup.visible = false;
  gridMat.uniforms.center.value.set(0, 0);
  gridMat.uniforms.inner.value = 38.0;
  gridMat.uniforms.outer.value = 110.0;
  shadowLight.target.position.set(0, 0, 0);
  const p = cameraPresets.uno;
  animateCameraTo({
    target: p.target,
    zoom: getPresetZoom('uno'),
    azimuth: p.azimuth,
    elevation: p.elevation
  }, 750);
  const bEl = document.getElementById('badge-breadboard');
  if (bEl) bEl.style.display = 'none';
  const mBb = document.getElementById('minimap-bb');
  if (mBb) mBb.style.display = 'none';
  syncSchematicContent();
});

lessonBtn2?.addEventListener('click', () => {
  if (isRunning) stopSketch();
  lessonBtn2.classList.add('active');
  lessonBtn1?.classList.remove('active');
  activePreset = 'workbench';
  breadboardGroup.visible = true;

  // Prepare choreographed Lesson 2 build-in sequence
  breadboard.position.set(88, 38, -50);
  breadboard.scale.setScalar(0.72);
  resistor.visible = false;
  led5mm.visible = false;
  wireD13.visible = false;
  wireGnd.visible = false;
  setWireDrawProgress(wireD13, 0);
  setWireDrawProgress(wireGnd, 0);

  // Stagger-hide Lesson 2 callout cards at start of transition
  for (const card of lesson2Cards) {
    document.getElementById(card.badgeId)?.classList.add('l2-hidden');
  }

  lesson2Anim = {
    startTime: performance.now(),
    sketchStarted: false
  };

  gridMat.uniforms.center.value.set(38, -24);
  gridMat.uniforms.inner.value = 65.0;
  gridMat.uniforms.outer.value = 185.0;
  shadowLight.target.position.set(38, 0, -24);
  const p = cameraPresets.workbench;
  animateCameraTo({
    target: p.target,
    zoom: getPresetZoom('workbench'),
    azimuth: p.azimuth,
    elevation: p.elevation
  }, 900);
  const bEl = document.getElementById('badge-breadboard');
  if (bEl) bEl.style.display = 'flex';
  const mBb = document.getElementById('minimap-bb');
  if (mBb) mBb.style.display = 'block';
  syncSchematicContent();
});

// 13. Animation Render Loop
function animate() {
  requestAnimationFrame(animate);

  // Choreographed Lesson 2 build-in sequence (breadboard drop -> parts -> wires -> cards)
  if (lesson2Anim) {
    const elapsed = performance.now() - lesson2Anim.startTime;
    const easeOutCubic = (t: number) => 1 - Math.pow(1 - Math.max(0, Math.min(1, t)), 3);

    // 1. Breadboard drops from above (0ms -> 520ms)
    const bbT = easeOutCubic(elapsed / 520);
    breadboard.position.y = THREE.MathUtils.lerp(38, -4.0, bbT);
    breadboard.scale.setScalar(THREE.MathUtils.lerp(0.72, 1.0, bbT));

    // 2. Resistor drops into breadboard (380ms -> 680ms)
    if (elapsed >= 380) {
      resistor.visible = true;
      const rT = easeOutCubic((elapsed - 380) / 300);
      resistor.position.set(bbCol12b.x, bbCol12b.y + THREE.MathUtils.lerp(18, 0, rT), bbCol12b.z);
    }

    // 3. LED drops into breadboard (500ms -> 820ms)
    if (elapsed >= 500) {
      led5mm.visible = true;
      const lT = easeOutCubic((elapsed - 500) / 320);
      led5mm.position.set(bbCol14_5c.x, bbCol14_5c.y + THREE.MathUtils.lerp(22, 0, lT), bbCol14_5c.z);
    }

    // 4. Orange D13 wire draws along spline (680ms -> 1080ms)
    if (elapsed >= 680) {
      wireD13.visible = true;
      setWireDrawProgress(wireD13, easeOutCubic((elapsed - 680) / 400));
    }

    // 5. Navy GND wire draws along spline (860ms -> 1240ms)
    if (elapsed >= 860) {
      wireGnd.visible = true;
      setWireDrawProgress(wireGnd, easeOutCubic((elapsed - 860) / 380));
    }

    // 6. Staggered reveal of Lesson 2 callout cards
    const cardRevealTimes: Record<string, number> = {
      'card-l2-gnd': 550,
      'card-l2-pin13': 700,
      'card-l2-led': 820,
      'card-l2-resistor': 960,
      'card-l2-builtin': 1120
    };
    for (const [id, revealAt] of Object.entries(cardRevealTimes)) {
      if (elapsed >= revealAt) {
        document.getElementById(id)?.classList.remove('l2-hidden');
      }
    }

    // 7. Complete build-in sequence (user clicks Run Sketch to start blinking)
    if (elapsed >= 1260 && !lesson2Anim.sketchStarted) {
      lesson2Anim.sketchStarted = true;
      resetLesson2RestState();
      lesson2Anim = null;
    }
  }

  // Camera animation interpolation (smooth glide on reset or focus)
  if (cameraTween) {
    const now = performance.now();
    const elapsed = now - cameraTween.startTime;
    const progress = Math.min(1.0, elapsed / cameraTween.duration);
    const ease = 1 - Math.pow(1 - progress, 3);
    cameraView.target.lerpVectors(cameraTween.start.target, cameraTween.end.target, ease);
    cameraView.zoom = THREE.MathUtils.lerp(cameraTween.start.zoom, cameraTween.end.zoom, ease);
    cameraView.azimuth = THREE.MathUtils.lerp(cameraTween.start.azimuth, cameraTween.end.azimuth, ease);
    cameraView.elevation = THREE.MathUtils.lerp(cameraTween.start.elevation, cameraTween.end.elevation, ease);
    updateCamera();
    if (progress >= 1.0) {
      cameraTween = null;
    }
  }

  // Smooth mechanical spring recovery for reset button
  if (resetCapMesh && !isResetPressed && resetCapMesh.position.y < 2.75) {
    resetCapMesh.position.y += (2.75 - resetCapMesh.position.y) * 0.45;
    if (Math.abs(2.75 - resetCapMesh.position.y) < 0.01) {
      resetCapMesh.position.y = 2.75;
    }
  }

  // Smooth mechanical spring lift for hovered/selected Uno & breadboard components (+4.5 mm)
  liftableParts.forEach(part => {
    if (lesson2Anim && workbenchLiftables.has(part)) return;
    const cur = part.userData.currentLift || 0;
    const target = (part === selectedPart) ? (part.userData.liftAmount ?? 4.5) : (part.userData.targetLift || 0);
    const next = cur + (target - cur) * 0.24;
    part.userData.currentLift = next;
    part.position.y = part.userData.restY + next;
  });

  // Track 3D selection ring under active part
  if (selectedPart && selectionRing.visible) {
    const box = new THREE.Box3().setFromObject(selectedPart);
    const center = box.getCenter(new THREE.Vector3());
    selectionRing.position.x = center.x;
    selectionRing.position.z = center.z;
  }

  // Keep hover card pinned beside moving component
  if (currentlyHoveredPart && hoverPartCard && !hoverPartCard.classList.contains('hidden')) {
    positionHoverCard(currentlyHoveredPart);
  }

  // Animate dynamic electrical current pulses along curved jumper wires
  const time = performance.now() * 0.001;
  if (showCurrentFlow && isRunning && ledState) {
    wireD13Flow.update(time);
    wireGndFlow.update(time);
  }

  const zoomScale = cameraView.zoom;
  outlinePass.setLineScale(Math.min(1.0, Math.max(0.6, Math.sqrt(zoomScale / 6.0))));
  updateCallouts();
  outlinePass.render(scene, camera);
}
// URL parameters for previewing and testing (?select=usb, ?rotate=-45, ?hover=ecap)
const urlParams = new URLSearchParams(window.location.search);
const testRotate = urlParams.get('rotate');
if (testRotate) {
  cameraView.azimuth += parseFloat(testRotate) * DEG2RAD;
  updateCamera();
}
const testZoom = urlParams.get('zoom');
if (testZoom) {
  cameraView.zoom = parseFloat(testZoom);
  updateCamera();
}
const testSelectKey = urlParams.get('select');
if (testSelectKey) {
  setTimeout(() => {
    const mappedKey = cardKeyMapping[testSelectKey] || testSelectKey;
    const targetObj = keyToPartMap[mappedKey] || (anchors as any)[testSelectKey];
    if (targetObj) {
      selectPart(targetObj, testSelectKey);
    }
  }, 100);
}

const testHoverKey = urlParams.get('hover');
if (testHoverKey) {
  setTimeout(() => {
    const p = keyToPartMap[testHoverKey];
    if (p) {
      currentlyHoveredPart = p;
      p.userData.targetLift = 4.5;
      if (hoverPartTitle) hoverPartTitle.textContent = (p.userData.part?.name || testHoverKey).toUpperCase();
      if (hoverPartDesc) hoverPartDesc.textContent = p.userData.part?.desc || '';
      if (hoverPartCard) hoverPartCard.classList.remove('hidden');
    }
  }, 150);
}

// Initial Loading Screen Controller (2-second collapse after page load/refresh)
const loaderEl = document.getElementById('loader');
const loaderFillEl = document.getElementById('loader-fill');
const loaderStepEl = document.getElementById('loader-step');

if (loaderEl && loaderFillEl && loaderStepEl) {
  const keepLoading = urlParams.get('loading');
  if (keepLoading) {
    // Keep loader frozen for visual inspection/screenshot
    loaderFillEl.style.transform = 'scaleX(0.55)';
    loaderStepEl.textContent = 'BUILDING THE BOARD';
  } else if (urlParams.get('lesson') === '2') {
    loaderEl.classList.add('is-done');
    resize(true);
    updateCallouts();
  } else {
    loaderFillEl.style.transform = 'scaleX(0.18)';
    loaderStepEl.textContent = 'LOADING 3D VIEW';

    // Step 2: Building the Board (at 0.4s)
    setTimeout(() => {
      loaderFillEl.style.transform = 'scaleX(0.55)';
      loaderStepEl.textContent = 'BUILDING THE BOARD';
    }, 400);

    // Step 3: Configuring Hardware & Circuits (at 1.1s)
    setTimeout(() => {
      loaderFillEl.style.transform = 'scaleX(0.88)';
      loaderStepEl.textContent = 'CONFIGURING HARDWARE';
    }, 1100);

    // Step 4: Ready and Smooth Collapse at 2.0s
    setTimeout(() => {
      loaderFillEl.style.transform = 'scaleX(1.0)';
      loaderStepEl.textContent = 'READY';
      setTimeout(() => {
        loaderEl.classList.add('is-done');
        // Ensure layout and projection are refreshed after collapse
        resize(true);
        updateCallouts();
      }, 280);
    }, 1720);
  }
}

const testLesson = urlParams.get('lesson');
if (testLesson === '2') {
  lessonBtn2?.classList.add('active');
  lessonBtn1?.classList.remove('active');
  activePreset = 'workbench';
  breadboardGroup.visible = true;
  resetLesson2RestState();
  gridMat.uniforms.center.value.set(38, -24);
  gridMat.uniforms.inner.value = 65.0;
  gridMat.uniforms.outer.value = 185.0;
  shadowLight.target.position.set(38, 0, -24);
  const p = cameraPresets.workbench;
  cameraView.azimuth = p.azimuth;
  cameraView.elevation = p.elevation;
  cameraView.zoom = getPresetZoom('workbench');
  cameraView.target.copy(p.target);
  updateCamera();
  const bEl = document.getElementById('badge-breadboard');
  if (bEl) bEl.style.display = 'flex';
  const mBb = document.getElementById('minimap-bb');
  if (mBb) mBb.style.display = 'block';
}

if (urlParams.get('schematic') === '1') {
  toggleSchematic(true);
}

animate();
