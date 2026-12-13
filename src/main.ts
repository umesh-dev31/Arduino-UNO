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
  buildPushButton,
  buildPotentiometer,
  setPotentiometerAngle,
  buildRgbLed,
  setRgbLedColor,
  buildBuzzer,
  setBuzzerRinging,
  buildServo,
  setServoAngle,
  buildServoLead,
  buildServoJumper,
  buildUltrasonicSensor,
  buildTargetBox,
  setObstacleKind,
  type ObstacleKind,
  buildUltrasonicJumper,
  setUltrasonicWaves,
  setLEDState,
  setLEDBrightness,
  setLEDColor,
  attachWireCurrentFlow,
  OutlinePass
} from './assets';
import { sound } from './audio';
import {
  lesson1CalloutConfigs,
  buildLesson2CalloutCards,
  lesson3Sidebar,
  buildLesson3CalloutCards,
  lesson4Sidebar,
  buildLesson4CalloutCards,
  lesson5Sidebar,
  buildLesson5CalloutCards,
  lesson6Sidebar,
  buildLesson6CalloutCards,
  lesson7Sidebar,
  buildLesson7CalloutCards,
  lesson8Sidebar,
  buildLesson8CalloutCards,
  type BoardCallout,
  type CircuitCalloutConfig,
  type LessonId
} from './lessons';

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
    if (child.material) {
      child.material.side = THREE.DoubleSide;
      // Remove texture to match localhost
      if (child.material.map) {
        child.material.map = null;
        child.material.needsUpdate = true;
      }
    }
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
    if (c.material) {
      c.material.side = THREE.DoubleSide;
    }
  }
});
breadboardGroup.add(led5mm);

// Soft radial glow on breadboard surface under 5mm LED (white gradient tinted by ledGlowMat.color)
const ledGlowCanvas = document.createElement('canvas');
ledGlowCanvas.width = 128;
ledGlowCanvas.height = 128;
const gCtx = ledGlowCanvas.getContext('2d')!;
const grad = gCtx.createRadialGradient(64, 64, 2, 64, 64, 62);
grad.addColorStop(0, 'rgba(255, 255, 255, 0.72)');
grad.addColorStop(0.35, 'rgba(255, 255, 255, 0.36)');
grad.addColorStop(0.7, 'rgba(255, 255, 255, 0.08)');
grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
gCtx.fillStyle = grad;
gCtx.fillRect(0, 0, 128, 128);
const ledGlowTex = new THREE.CanvasTexture(ledGlowCanvas);
const ledGlowMat = new THREE.MeshBasicMaterial({
  color: new THREE.Color('#e8392e'),
  map: ledGlowTex,
  transparent: true,
  opacity: 0,
  depthWrite: false,
  blending: THREE.AdditiveBlending
});
const ledSurfaceGlow = new THREE.Mesh(new THREE.PlaneGeometry(32, 24), ledGlowMat);
ledSurfaceGlow.rotation.x = -Math.PI / 2;
ledSurfaceGlow.position.set(bbCol14_5c.x, -3.92, bbCol14_5c.z);
ledSurfaceGlow.visible = false;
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
unoBoard.updateMatrixWorld(true);
const lPartObj = keyToPartMap['L'];
if (lPartObj) {
  const lBox = new THREE.Box3().setFromObject(lPartObj);
  const lCenter = lBox.getCenter(new THREE.Vector3());
  unoBoard.worldToLocal(lCenter);
  anchorL2Builtin.position.copy(lCenter);
} else {
  anchorL2Builtin.position.set(-7.5, 0.9, -15.5);
}
unoBoard.add(anchorL2Builtin);

const anchorL2Resistor = new THREE.Object3D();
anchorL2Resistor.position.copy(bbCol12b);
breadboardGroup.add(anchorL2Resistor);

// Lesson 3 Hardware: 5V Red Wire + 10k Pull-Down Resistor + Tactile Push Button + Blue D2 Input Wire
const bbCol20a = breadboard.position.clone().add(getBreadboardPin(20, 'a', 30));
const bbCol21e = breadboard.position.clone().add(getBreadboardPin(21, 'e', 30));
const bbCol21f = breadboard.position.clone().add(getBreadboardPin(21, 'f', 30));
const bbCol21Center = bbCol21e.clone().lerp(bbCol21f, 0.5);
const bbCol22a = breadboard.position.clone().add(getBreadboardPin(22, 'a', 30));
const bbCol24b = breadboard.position.clone().add(getBreadboardPin(24, 'b', 30));

const [d2x, d2y, d2z] = getUnoPin('D2');
const unoD2 = unoBoard.position.clone().add(new THREE.Vector3(d2x, d2y, d2z));
const [v5x, v5y, v5z] = getUnoPin('5V');
const uno5V = unoBoard.position.clone().add(new THREE.Vector3(v5x, v5y, v5z));

const lesson3Group = new THREE.Group();
lesson3Group.visible = false;
breadboardGroup.add(lesson3Group);

const pushButton = buildPushButton();
pushButton.position.copy(bbCol21Center);
registerLiftablePart(pushButton, 'pushButton', 'PUSH BUTTON', 'Press and hold it: the two sides connect while it is down.', true, 0);
lesson3Group.add(pushButton);

const pullDownResistor = buildResistor(10000);
pullDownResistor.position.copy(bbCol24b);
const pullDownHitMesh = new THREE.Mesh(
  new THREE.BoxGeometry(10.5, 4.5, 4.5),
  new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })
);
pullDownHitMesh.position.y = 2.0;
pullDownHitMesh.visible = false;
pullDownResistor.add(pullDownHitMesh);
registerLiftablePart(pullDownResistor, 'pullDownResistor', '10 KΩ PULL-DOWN', 'Keeps pin 2 at 0 V (LOW) when the button is released.', true);
pullDownResistor.traverse((c: any) => {
  if (c.isMesh) {
    c.castShadow = true;
    c.receiveShadow = true;
  }
});
lesson3Group.add(pullDownResistor);

const wire5V = buildWire(uno5V, bbCol22a, '#d64a3a', { arch: 28 });
registerLiftablePart(wire5V, 'wire5V', 'JUMPER WIRE (5V)', 'Supplies 5 V to one side of the push button.', true);
wire5V.traverse((c: any) => {
  if (c.isMesh) {
    c.castShadow = true;
    c.receiveShadow = true;
  }
});
lesson3Group.add(wire5V);

const wire5VFlow = attachWireCurrentFlow(wire5V, {
  baseColor: '#d64a3a',
  pulseColor: '#ff9b8c',
  speed: 1.6,
  repeat: 10
});
wire5VFlow.setFlowing(false);

const wireD2 = buildWire(unoD2, bbCol20a, '#3d6fc4', { arch: 24 });
registerLiftablePart(wireD2, 'wireD2', 'JUMPER WIRE (D2)', 'Reads button state on digital pin 2 (HIGH when pressed).', true);
wireD2.traverse((c: any) => {
  if (c.isMesh) {
    c.castShadow = true;
    c.receiveShadow = true;
  }
});
lesson3Group.add(wireD2);

const wireD2Flow = attachWireCurrentFlow(wireD2, {
  baseColor: '#3d6fc4',
  pulseColor: '#93c5fd',
  speed: -1.8,
  repeat: 10
});
wireD2Flow.setFlowing(false);

let activeLesson: LessonId = 1;
let lessonAttachAnim: { lesson: 3 | 4 | 5 | 6; startTime: number } | null = null;
let isPushButtonDown = false;
let buttonLogicMode: 'hold' | 'toggle' = 'hold';
let toggleLedOn = false;

// Lesson 4 Hardware: 10 kΩ Potentiometer + 5V (Red) + A0 (Green) + GND (Black)
const lesson4Group = new THREE.Group();
lesson4Group.visible = false;
breadboardGroup.add(lesson4Group);

const bbCol21ePos = breadboard.position.clone().add(getBreadboardPin(21, 'e', 30));
const bbCol20cPos = breadboard.position.clone().add(getBreadboardPin(20, 'c', 30));
const bbCol21cPos = breadboard.position.clone().add(getBreadboardPin(21, 'c', 30));
const bbCol22cPos = breadboard.position.clone().add(getBreadboardPin(22, 'c', 30));

const [a0x, a0y, a0z] = getUnoPin('A0');
const unoA0 = unoBoard.position.clone().add(new THREE.Vector3(a0x, a0y, a0z));
const [gnd4x, gnd4y, gnd4z] = getUnoPin('GND1');
const unoGnd4 = unoBoard.position.clone().add(new THREE.Vector3(gnd4x, gnd4y, gnd4z));

const potentiometer = buildPotentiometer();
potentiometer.position.copy(bbCol21ePos);
potentiometer.traverse((child: any) => {
  if (child.isMesh && child.material) {
    child.material.side = THREE.DoubleSide;
  }
});
registerLiftablePart(potentiometer, 'potentiometer', '10 KΩ POTENTIOMETER', 'Drag the knob to turn it: the middle leg slides from 0 V to 5 V.', true, 0);
lesson4Group.add(potentiometer);

const wirePot5V = buildWire(uno5V, bbCol20cPos, '#d64a3a', { arch: 28 });
registerLiftablePart(wirePot5V, 'wirePot5V', 'JUMPER WIRE (5V)', 'Supplies 5 V to the left leg of the potentiometer.', true);
lesson4Group.add(wirePot5V);
const wirePot5VFlow = attachWireCurrentFlow(wirePot5V, {
  baseColor: '#d64a3a',
  pulseColor: '#ff9b8c',
  speed: 1.4,
  repeat: 10
});
wirePot5VFlow.setFlowing(false);

const wirePotA0 = buildWire(unoA0, bbCol21cPos, '#2d8a4e', { arch: 26 });
registerLiftablePart(wirePotA0, 'wirePotA0', 'JUMPER WIRE (A0)', 'Reads the analog wiper voltage (0–5 V) on pin A0.', true);
lesson4Group.add(wirePotA0);
const wirePotA0Flow = attachWireCurrentFlow(wirePotA0, {
  baseColor: '#2d8a4e',
  pulseColor: '#6ee7b7',
  speed: -1.4,
  repeat: 10
});
wirePotA0Flow.setFlowing(false);

const wirePotGnd = buildWire(unoGnd4, bbCol22cPos, '#262a33', { arch: 24 });
registerLiftablePart(wirePotGnd, 'wirePotGnd', 'JUMPER WIRE (GND)', 'Connects the right leg of the potentiometer to GND.', true);
lesson4Group.add(wirePotGnd);
const wirePotGndFlow = attachWireCurrentFlow(wirePotGnd, {
  baseColor: '#262a33',
  pulseColor: '#7dd3fc',
  speed: 1.4,
  repeat: 10
});
wirePotGndFlow.setFlowing(false);

const [d9x, d9y, d9z] = getUnoPin('D9');
const unoD9Pos = unoBoard.position.clone().add(new THREE.Vector3(d9x, d9y, d9z));
const wireD9 = buildWire(unoD9Pos, bbCol10a, '#f0a53a', { arch: 22 });
registerLiftablePart(wireD9, 'wireD9', 'JUMPER WIRE (~D9 PWM)', 'Sends 490 Hz PWM pulses from pin ~9 to dim the LED.', true);
lesson4Group.add(wireD9);
const wireD9Flow = attachWireCurrentFlow(wireD9, {
  baseColor: '#f0a53a',
  pulseColor: '#fbe044',
  speed: 1.8,
  repeat: 10
});
wireD9Flow.setFlowing(false);
const anchorWireD9 = new THREE.Object3D();
const pathD9 = wireD9Flow.getPath();
if (pathD9) {
  anchorWireD9.position.copy(pathD9.getPoint(0.38));
  wireD9.add(anchorWireD9);
}

let potValue = 768;

function setPotentiometerValue(val: number) {
  potValue = Math.max(0, Math.min(1023, Math.round(val)));
  setPotentiometerAngle(potentiometer, potValue);
  const ratio = potValue / 1023;
  const pct = Math.round(ratio * 100);
  const volts = (ratio * 5).toFixed(2);

  if (activeLesson === 4) {
    const activeGlow = isRunning && potValue > 10;
    setLEDBrightness(led5mm, isRunning ? ratio : 0, activeResistor.ledIntensity);
    ledSurfaceGlow.visible = activeGlow;
    ledSurfaceGlow.material.opacity = isRunning ? ratio * activeResistor.glowOpacity : 0;
    const a0El = document.getElementById('schematic-l4-a0-state');
    if (a0El) a0El.textContent = `${volts} V`;
    const d9El = document.getElementById('schematic-l4-d9-state');
    if (d9El) d9El.textContent = isRunning ? `PWM ${pct}%` : 'OFF';
    const l4Diode = document.getElementById('schematic-l4-led-diode');
    if (l4Diode) l4Diode.setAttribute('fill', activeGlow ? '#e03e36' : '#f1d4d2');
    const sliderEl = document.getElementById('pot-slider-input') as HTMLInputElement | null;
    if (sliderEl) {
      if (Number(sliderEl.value) !== potValue) sliderEl.value = String(potValue);
      syncSliderTrack(sliderEl);
    }
    const valEl = document.getElementById('pot-slider-val');
    if (valEl) valEl.textContent = String(potValue);
    const readoutSpan = document.querySelector('#tag-l4-readout span');
    if (readoutSpan) readoutSpan.textContent = `${potValue} → ${Math.floor(potValue / 4)}`;
    wireD13Flow.setFlowing(false);
    wireD9Flow.setFlowing(showCurrentFlow && activeGlow);
    wireGndFlow.setFlowing(showCurrentFlow && activeGlow);
  }
  wirePot5VFlow.setFlowing(showCurrentFlow && activeLesson === 4);
  wirePotGndFlow.setFlowing(showCurrentFlow && activeLesson === 4);
  wirePotA0Flow.setFlowing(showCurrentFlow && activeLesson === 4 && potValue > 10);
}

// Lesson 5 Hardware: Common-Cathode RGB LED + 3x 220 Ω Resistors + ~D9/~D10/~D11 + GND
const lesson5Group = new THREE.Group();
lesson5Group.visible = false;
breadboardGroup.add(lesson5Group);

const bbCol16_5d = breadboard.position.clone().add(getBreadboardPin(16.5, 'd', 30));
const bbCol11a = breadboard.position.clone().add(getBreadboardPin(11, 'a', 30));
const bbCol13b = breadboard.position.clone().add(getBreadboardPin(13, 'b', 30));
const bbCol16a = breadboard.position.clone().add(getBreadboardPin(16, 'a', 30));
const bbCol18_5b = breadboard.position.clone().add(getBreadboardPin(18.5, 'b', 30));
const bbCol19_5c = breadboard.position.clone().add(getBreadboardPin(19.5, 'c', 30));
const bbCol20a_rgb = breadboard.position.clone().add(getBreadboardPin(20, 'a', 30));
const bbCol21a_rgb = breadboard.position.clone().add(getBreadboardPin(21, 'a', 30));

const [d10x, d10y, d10z] = getUnoPin('D10');
const unoD10Pos = unoBoard.position.clone().add(new THREE.Vector3(d10x, d10y, d10z));
const [d11x, d11y, d11z] = getUnoPin('D11');
const unoD11Pos = unoBoard.position.clone().add(new THREE.Vector3(d11x, d11y, d11z));
const [gnd5x, gnd5y, gnd5z] = getUnoPin('GND');
const unoGnd5Pos = unoBoard.position.clone().add(new THREE.Vector3(gnd5x, gnd5y, gnd5z));

const rgbLed = buildRgbLed();
rgbLed.position.copy(bbCol16_5d);
registerLiftablePart(rgbLed, 'rgbLed', 'RGB LED', 'Three LEDs — red, green and blue — under one lens, sharing the long ground leg.', true);
lesson5Group.add(rgbLed);

const resRgbRed = buildResistor(220);
resRgbRed.position.copy(bbCol13b);
registerLiftablePart(resRgbRed, 'resRgbRed', '3 RESISTORS (220 Ω)', '220 Ω on each colour channel keeps the LED current safe.', true);
lesson5Group.add(resRgbRed);

const resRgbGreen = buildResistor(220);
resRgbGreen.position.copy(bbCol18_5b);
lesson5Group.add(resRgbGreen);

const resRgbBlue = buildResistor(220);
resRgbBlue.position.copy(bbCol19_5c);
lesson5Group.add(resRgbBlue);

const wireRgbRed = buildWire(unoD9Pos, bbCol11a, '#d64a3a', { arch: 24 });
registerLiftablePart(wireRgbRed, 'wireRgbRed', 'PIN ~9 (RED PWM)', 'Controls red channel brightness (0–255).', true);
lesson5Group.add(wireRgbRed);
const wireRgbRedFlow = attachWireCurrentFlow(wireRgbRed, { baseColor: '#d64a3a', pulseColor: '#ff9b8c', speed: 1.7, repeat: 10 });
wireRgbRedFlow.setFlowing(false);

const wireRgbGreen = buildWire(unoD10Pos, bbCol20a_rgb, '#2d8a4e', { arch: 26 });
registerLiftablePart(wireRgbGreen, 'wireRgbGreen', 'PIN ~10 (GREEN PWM)', 'Controls green channel brightness (0–255).', true);
lesson5Group.add(wireRgbGreen);
const wireRgbGreenFlow = attachWireCurrentFlow(wireRgbGreen, { baseColor: '#2d8a4e', pulseColor: '#6ee7b7', speed: 1.7, repeat: 10 });
wireRgbGreenFlow.setFlowing(false);

const wireRgbBlue = buildWire(unoD11Pos, bbCol21a_rgb, '#3d6fc4', { arch: 28 });
registerLiftablePart(wireRgbBlue, 'wireRgbBlue', 'PIN ~11 (BLUE PWM)', 'Controls blue channel brightness (0–255).', true);
lesson5Group.add(wireRgbBlue);
const wireRgbBlueFlow = attachWireCurrentFlow(wireRgbBlue, { baseColor: '#3d6fc4', pulseColor: '#93c5fd', speed: 1.7, repeat: 10 });
wireRgbBlueFlow.setFlowing(false);

const wireRgbGnd = buildWire(unoGnd5Pos, bbCol16a, '#262a33', { arch: 30 });
registerLiftablePart(wireRgbGnd, 'wireRgbGnd', 'COMMON CATHODE (GND)', 'Shared ground return for all three colours.', true);
lesson5Group.add(wireRgbGnd);
const wireRgbGndFlow = attachWireCurrentFlow(wireRgbGnd, { baseColor: '#262a33', pulseColor: '#7dd3fc', speed: -1.7, repeat: 10 });
wireRgbGndFlow.setFlowing(false);

let rgbColor = { r: 224, g: 94, b: 235 };

function setRgbMixedColor(r: number, g: number, b: number) {
  rgbColor = {
    r: Math.max(0, Math.min(255, Math.round(r))),
    g: Math.max(0, Math.min(255, Math.round(g))),
    b: Math.max(0, Math.min(255, Math.round(b)))
  };
  if (activeLesson === 5) {
    setRgbLedColor(rgbLed, rgbColor.r, rgbColor.g, rgbColor.b, isRunning);
    const rEl = document.getElementById('schematic-l5-r-state');
    const gEl = document.getElementById('schematic-l5-g-state');
    const bEl = document.getElementById('schematic-l5-b-state');
    if (rEl) rEl.textContent = `${Math.round((rgbColor.r / 255) * 100)}%`;
    if (gEl) gEl.textContent = `${Math.round((rgbColor.g / 255) * 100)}%`;
    if (bEl) bEl.textContent = `${Math.round((rgbColor.b / 255) * 100)}%`;
    const dot = document.getElementById('schematic-l5-rgb-dot');
    if (dot) dot.setAttribute('fill', isRunning ? `rgb(${rgbColor.r},${rgbColor.g},${rgbColor.b})` : '#d6d0c4');
    wireRgbRedFlow.setFlowing(showCurrentFlow && isRunning && rgbColor.r > 4);
    wireRgbGreenFlow.setFlowing(showCurrentFlow && isRunning && rgbColor.g > 4);
    wireRgbBlueFlow.setFlowing(showCurrentFlow && isRunning && rgbColor.b > 4);
    wireRgbGndFlow.setFlowing(showCurrentFlow && isRunning && (rgbColor.r > 4 || rgbColor.g > 4 || rgbColor.b > 4));
  }
}

// Lesson 6 Hardware: Passive Buzzer (16d/19d) + 100 Ω Resistor (12b–16b) + D8 (12a) + GND (19a)
const lesson6Group = new THREE.Group();
lesson6Group.visible = false;
breadboardGroup.add(lesson6Group);

const bbCol12a = breadboard.position.clone().add(getBreadboardPin(12, 'a', 30));
const bbCol14b = breadboard.position.clone().add(getBreadboardPin(14, 'b', 30));
const bbCol17_5d = breadboard.position.clone().add(getBreadboardPin(17.5, 'd', 30));
const bbCol19a = breadboard.position.clone().add(getBreadboardPin(19, 'a', 30));

const [d8x, d8y, d8z] = getUnoPin('D8');
const unoD8Pos = unoBoard.position.clone().add(new THREE.Vector3(d8x, d8y, d8z));
const [gnd6x, gnd6y, gnd6z] = getUnoPin('GND');
const unoGnd6Pos = unoBoard.position.clone().add(new THREE.Vector3(gnd6x, gnd6y, gnd6z));

const buzzer = buildBuzzer();
buzzer.position.copy(bbCol17_5d);
registerLiftablePart(buzzer, 'buzzer', 'PASSIVE BUZZER', '12 mm piezo buzzer: "+" in 16d, "−" in 19d. Click to change pitch or mute.', true);
lesson6Group.add(buzzer);

const resBuzzer = buildResistor(100);
resBuzzer.position.copy(bbCol14b);
registerLiftablePart(resBuzzer, 'resBuzzer', '100 Ω RESISTOR', 'Brown-Black-Brown-Gold (12b–16b): limits current from pin D8 safely.', true);
lesson6Group.add(resBuzzer);

const wireBuzzerD8 = buildWire(unoD8Pos, bbCol12a, '#f0a53a', { arch: 24 });
registerLiftablePart(wireBuzzerD8, 'wireBuzzerD8', 'JUMPER WIRE (D8)', 'Connects Arduino digital pin 8 to 12a (100 Ω resistor input).', true);
lesson6Group.add(wireBuzzerD8);
const wireBuzzerD8Flow = attachWireCurrentFlow(wireBuzzerD8, { baseColor: '#f0a53a', pulseColor: '#fbe044', speed: 1.8, repeat: 10 });
wireBuzzerD8Flow.setFlowing(false);
const anchorWireBuzzerD8 = new THREE.Object3D();
const pathBuzzerD8 = wireBuzzerD8Flow.getPath();
if (pathBuzzerD8) {
  anchorWireBuzzerD8.position.copy(pathBuzzerD8.getPoint(0.38));
  wireBuzzerD8.add(anchorWireBuzzerD8);
}

const wireBuzzerGnd = buildWire(unoGnd6Pos, bbCol19a, '#262a33', { arch: 28 });
registerLiftablePart(wireBuzzerGnd, 'wireBuzzerGnd', 'JUMPER WIRE (GND)', 'Connects buzzer (−) column 19a back to Arduino GND.', true);
lesson6Group.add(wireBuzzerGnd);
const wireBuzzerGndFlow = attachWireCurrentFlow(wireBuzzerGnd, { baseColor: '#262a33', pulseColor: '#7dd3fc', speed: -1.8, repeat: 10 });
wireBuzzerGndFlow.setFlowing(false);
const anchorWireBuzzerGnd = new THREE.Object3D();
const pathBuzzerGnd = wireBuzzerGndFlow.getPath();
if (pathBuzzerGnd) {
  anchorWireBuzzerGnd.position.copy(pathBuzzerGnd.getPoint(0.55));
  wireBuzzerGnd.add(anchorWireBuzzerGnd);
}

let buzzerFreqHz = 440;
let buzzerToneActive = false;
let buzzerTimer: number | null = null;

function applyBuzzerPhase(active: boolean, logSerial = false) {
  buzzerToneActive = active;
  if (active) {
    sound.startTone(buzzerFreqHz);
  } else {
    sound.stopTone();
    setBuzzerRinging(buzzer, false);
  }
  wireBuzzerD8Flow.setFlowing(showCurrentFlow && active);
  wireBuzzerGndFlow.setFlowing(showCurrentFlow && active);
  if (activeLesson === 6) {
    lineHigh?.classList.toggle('line-highlight', active);
    lineLow?.classList.toggle('line-highlight', !active);
    const d8El = document.getElementById('schematic-l6-d8-state');
    if (d8El) {
      d8El.textContent = active ? `TONE ${buzzerFreqHz} Hz` : 'OFF';
      d8El.setAttribute('fill', active ? '#d64527' : '#8c8577');
    }
    const buzzCirc = document.getElementById('schematic-l6-buzzer-circle');
    if (buzzCirc) buzzCirc.setAttribute('fill', active ? 'rgba(0, 168, 173, 0.22)' : '#f7f4ec');
    if (logSerial) {
      appendSerialLine(active ? `D8 -> tone ${buzzerFreqHz} Hz` : 'D8 -> noTone');
    }
  }
}

function startBuzzerCycle() {
  if (buzzerTimer !== null) {
    clearInterval(buzzerTimer);
    buzzerTimer = null;
  }
  applyBuzzerPhase(true, true);
  buzzerTimer = window.setInterval(() => {
    if (!isRunning || activeLesson !== 6) {
      stopBuzzerCycle();
      return;
    }
    applyBuzzerPhase(!buzzerToneActive, true);
  }, 500);
}

function stopBuzzerCycle() {
  if (buzzerTimer !== null) {
    clearInterval(buzzerTimer);
    buzzerTimer = null;
  }
  buzzerToneActive = false;
  sound.stopTone();
  setBuzzerRinging(buzzer, false);
  wireBuzzerD8Flow.setFlowing(false);
  wireBuzzerGndFlow.setFlowing(false);
  if (activeLesson === 6) {
    lineHigh?.classList.remove('line-highlight');
    lineLow?.classList.remove('line-highlight');
    const d8El = document.getElementById('schematic-l6-d8-state');
    if (d8El) {
      d8El.textContent = 'OFF';
      d8El.setAttribute('fill', '#8c8577');
    }
    const buzzCirc = document.getElementById('schematic-l6-buzzer-circle');
    if (buzzCirc) buzzCirc.setAttribute('fill', '#f7f4ec');
  }
}

function setBuzzerFrequency(hz: number, logChange = true) {
  buzzerFreqHz = Math.max(100, Math.min(2000, Math.round(hz)));
  sound.setToneFrequency(buzzerFreqHz);
  const codeFreqEl = document.getElementById('code-tone-freq');
  if (codeFreqEl) codeFreqEl.textContent = String(buzzerFreqHz);
  const sliderEl = document.getElementById('buzzer-freq-slider') as HTMLInputElement | null;
  if (sliderEl) {
    if (Number(sliderEl.value) !== buzzerFreqHz) sliderEl.value = String(buzzerFreqHz);
    syncSliderTrack(sliderEl);
  }
  const valEl = document.getElementById('buzzer-freq-val');
  if (valEl) valEl.textContent = `${buzzerFreqHz} Hz`;
  if (activeLesson === 6) {
    const d8El = document.getElementById('schematic-l6-d8-state');
    if (d8El && buzzerToneActive) d8El.textContent = `TONE ${buzzerFreqHz} Hz`;
    if (logChange && isRunning) {
      appendSerialLine(`D8 -> tone ${buzzerFreqHz} Hz`);
    }
  }
}

// Lesson 7 Hardware: SG90 Micro Servo on floor beside Arduino + flat 3-wire lead + single 3-pin connector + GND/5V/D9 jumpers (no breadboard)
const lesson7Group = new THREE.Group();
lesson7Group.visible = false;
breadboardGroup.add(lesson7Group);

const [gnd7x, gnd7y, gnd7z] = getUnoPin('GND1');
const unoGnd7Pos = unoBoard.position.clone().add(new THREE.Vector3(gnd7x, gnd7y, gnd7z));
const [v5_7x, v5_7y, v5_7z] = getUnoPin('5V');
const uno5V7Pos = unoBoard.position.clone().add(new THREE.Vector3(v5_7x, v5_7y, v5_7z));
const [d9_7x, d9_7y, d9_7z] = getUnoPin('D9');
const unoD9_7Pos = unoBoard.position.clone().add(new THREE.Vector3(d9_7x, d9_7y, d9_7z));

const servoRestPos = new THREE.Vector3(58, -4.0, -18);
const servoConnectorPos = new THREE.Vector3(44, -2.65, 0);
const servo = buildServo();
servo.position.copy(servoRestPos);
registerLiftablePart(servo, 'servo', 'SG90 MICRO SERVO', 'Turns its white horn 0°–180° from pin ~D9. Click to set angle or sweep speed.', true);
lesson7Group.add(servo);

const servoLeadRes = buildServoLead(servoRestPos, servoConnectorPos);
const servoLead = servoLeadRes.group;
registerLiftablePart(servoLead, 'servoLead', 'SERVO 3-WIRE LEAD', 'Flat brown (GND), red (5V), orange (D9) ribbon into one black 3-pin connector.', true, 0);
lesson7Group.add(servoLead);

const wireServoGnd = buildServoJumper(servoLeadRes.plugPins.brown, unoGnd7Pos, '#7a5034', 22.5);
registerLiftablePart(wireServoGnd, 'wireServoGnd', 'BROWN WIRE (GND)', 'Connects Arduino GND directly to the servo brown pin.', true);
lesson7Group.add(wireServoGnd);
const wireServoGndFlow = attachWireCurrentFlow(wireServoGnd, { baseColor: '#7a5034', pulseColor: '#7dd3fc', speed: -1.6, repeat: 10 });
wireServoGndFlow.setFlowing(false);
const anchorWireServoGnd = new THREE.Object3D();
const pathServoGnd = wireServoGndFlow.getPath();
if (pathServoGnd) {
  anchorWireServoGnd.position.copy(pathServoGnd.getPoint(0.55));
  wireServoGnd.add(anchorWireServoGnd);
}

const wireServo5V = buildServoJumper(servoLeadRes.plugPins.red, uno5V7Pos, '#d64a3a', 20.5);
registerLiftablePart(wireServo5V, 'wireServo5V', 'RED WIRE (5V)', 'Connects Arduino 5V directly to the servo red pin.', true);
lesson7Group.add(wireServo5V);
const wireServo5VFlow = attachWireCurrentFlow(wireServo5V, { baseColor: '#d64a3a', pulseColor: '#fde047', speed: 1.6, repeat: 10 });
wireServo5VFlow.setFlowing(false);
const anchorWireServo5V = new THREE.Object3D();
const pathServo5V = wireServo5VFlow.getPath();
if (pathServo5V) {
  anchorWireServo5V.position.copy(pathServo5V.getPoint(0.55));
  wireServo5V.add(anchorWireServo5V);
}

const wireServoD9 = buildServoJumper(servoLeadRes.plugPins.orange, unoD9_7Pos, '#f0a53a', 19.5);
registerLiftablePart(wireServoD9, 'wireServoD9', 'ORANGE WIRE (D9)', 'Connects Arduino PWM pin ~9 directly to the servo orange signal pin.', true);
lesson7Group.add(wireServoD9);

(window as any).__lesson7PinProof = {
  GND: { getUnoPin: getUnoPin('GND1'), jumperEnd: wireServoGnd.userData.wire.ends[0].position.toArray() },
  '5V': { getUnoPin: getUnoPin('5V'), jumperEnd: wireServo5V.userData.wire.ends[0].position.toArray() },
  D9: { getUnoPin: getUnoPin('D9'), jumperEnd: wireServoD9.userData.wire.ends[0].position.toArray() }
};

// Lesson 8 Hardware: HC-SR04 Upright on Floor + Draggable Target Box + 4 Female-to-Male Jumpers (no breadboard)
const lesson8Group = new THREE.Group();
lesson8Group.visible = false;
breadboardGroup.add(lesson8Group);

const [vcc8x, vcc8y, vcc8z] = getUnoPin('5V');
const uno5V8Pos = unoBoard.position.clone().add(new THREE.Vector3(vcc8x, vcc8y, vcc8z));
const [trig8x, trig8y, trig8z] = getUnoPin('D7');
const unoD7_8Pos = unoBoard.position.clone().add(new THREE.Vector3(trig8x, trig8y, trig8z));
const [echo8x, echo8y, echo8z] = getUnoPin('D6');
const unoD6_8Pos = unoBoard.position.clone().add(new THREE.Vector3(echo8x, echo8y, echo8z));
const [gnd8x, gnd8y, gnd8z] = getUnoPin('GND');
const unoGnd8Pos = unoBoard.position.clone().add(new THREE.Vector3(gnd8x, gnd8y, gnd8z));

const ultrasonicPos = new THREE.Vector3(50, -4.0, 0);
const ultrasonicRes = buildUltrasonicSensor();
const ultrasonicSensor = ultrasonicRes.group;
ultrasonicSensor.position.copy(ultrasonicPos);
registerLiftablePart(ultrasonicSensor, 'ultrasonic', 'HC-SR04 SENSOR', 'Ultrasonic distance sensor (2–400 cm). Click for slider, No object & Challenge.', true, 0);
lesson8Group.add(ultrasonicSensor);

const obstacleMeta: Record<ObstacleKind, { title: string; desc: string }> = {
  car: { title: 'TOY CAR', desc: 'Smooth curves and bumpers: great for motion tests.' },
  box: { title: 'CARDBOARD BOX', desc: 'Flat and hard: a strong, steady echo.' },
  ball: { title: 'RUBBER BALL', desc: 'Curved surface: scatters part of the echo.' },
  wall: { title: 'FLAT WALL', desc: 'Wide solid surface: maximum ultrasonic reflection.' }
};

const targetBox = buildTargetBox();
registerLiftablePart(targetBox, 'targetBox', 'TARGET BOX', 'Drag left/right along the floor (2–200 cm) to test echo distance.', true, 0);
lesson8Group.add(targetBox);

const usPinWorld = (local: THREE.Vector3) => ultrasonicPos.clone().add(local);
const wireUsVcc = buildUltrasonicJumper(
  usPinWorld(ultrasonicRes.pinAnchors.vcc),
  uno5V8Pos,
  '#d64a3a',
  16.5,
  [new THREE.Vector3(38, 13.5, 16), new THREE.Vector3(18, 16.0, 26)]
);
registerLiftablePart(wireUsVcc, 'wireUsVcc', 'VCC WIRE (5V)', 'Red female-to-male jumper from HC-SR04 VCC to Arduino 5V.', true);
lesson8Group.add(wireUsVcc);
const wireUsVccFlow = attachWireCurrentFlow(wireUsVcc, { baseColor: '#d64a3a', pulseColor: '#fde047', speed: 1.6, repeat: 10 });
wireUsVccFlow.setFlowing(false);

const wireUsTrig = buildUltrasonicJumper(
  usPinWorld(ultrasonicRes.pinAnchors.trig),
  unoD7_8Pos,
  '#eab308',
  16.5,
  [new THREE.Vector3(34, 15.5, -14)]
);
registerLiftablePart(wireUsTrig, 'wireUsTrig', 'TRIG WIRE (D7)', 'Yellow female-to-male jumper from HC-SR04 TRIG to Arduino D7.', true);
lesson8Group.add(wireUsTrig);
const wireUsTrigFlow = attachWireCurrentFlow(wireUsTrig, { baseColor: '#eab308', pulseColor: '#fef08a', speed: 2.0, repeat: 10 });
wireUsTrigFlow.setFlowing(false);
const anchorWireUsTrig = new THREE.Object3D();
const pathUsTrig = wireUsTrigFlow.getPath();
if (pathUsTrig) {
  anchorWireUsTrig.position.copy(pathUsTrig.getPoint(0.5));
  wireUsTrig.add(anchorWireUsTrig);
}

const wireUsEcho = buildUltrasonicJumper(
  usPinWorld(ultrasonicRes.pinAnchors.echo),
  unoD6_8Pos,
  '#22c55e',
  15.0,
  [new THREE.Vector3(37, 14.0, -12)]
);
registerLiftablePart(wireUsEcho, 'wireUsEcho', 'ECHO WIRE (D6)', 'Green female-to-male jumper from HC-SR04 ECHO to Arduino D6.', true);
lesson8Group.add(wireUsEcho);
const wireUsEchoFlow = attachWireCurrentFlow(wireUsEcho, { baseColor: '#22c55e', pulseColor: '#bbf7d0', speed: -2.0, repeat: 10 });
wireUsEchoFlow.setFlowing(false);
const anchorWireUsEcho = new THREE.Object3D();
const pathUsEcho = wireUsEchoFlow.getPath();
if (pathUsEcho) {
  anchorWireUsEcho.position.copy(pathUsEcho.getPoint(0.5));
  wireUsEcho.add(anchorWireUsEcho);
}

const wireUsGnd = buildUltrasonicJumper(
  usPinWorld(ultrasonicRes.pinAnchors.gnd),
  unoGnd8Pos,
  '#262a33',
  18.5,
  [new THREE.Vector3(38, 17.5, -26), new THREE.Vector3(8, 19.0, -28)]
);
registerLiftablePart(wireUsGnd, 'wireUsGnd', 'GND WIRE (GND)', 'Black female-to-male jumper from HC-SR04 GND to Arduino GND.', true);
lesson8Group.add(wireUsGnd);
const wireUsGndFlow = attachWireCurrentFlow(wireUsGnd, { baseColor: '#262a33', pulseColor: '#7dd3fc', speed: -1.6, repeat: 10 });
wireUsGndFlow.setFlowing(false);
const anchorWireUsGnd = new THREE.Object3D();
const pathUsGnd = wireUsGndFlow.getPath();
if (pathUsGnd) {
  anchorWireUsGnd.position.copy(pathUsGnd.getPoint(0.5));
  wireUsGnd.add(anchorWireUsGnd);
}

let usDistanceCm = 50;
let usNoObject = false;
let usChallengeMode = false;
let usAutoDrive = false;
let usAutoDriveDir: 1 | -1 = 1;
let usAutoDriveFloat = 50;
let usObstacleKind: ObstacleKind = 'box';
let usWavePhase = 0;
let usCycleTargetCm = 50;
let usCycleNoObject = false;
let usLastAnimTime: number | null = null;
let draggingTargetBox = false;

function cmToBoxX(cm: number): number {
  const clamped = Math.max(2, Math.min(200, cm));
  return 75.0 + ((clamped - 2) / 198) * 90.0;
}

function boxXToCm(x: number): number {
  return Math.max(2, Math.min(200, Math.round(2 + ((x - 75.0) / 90.0) * 198)));
}

function getUltrasonicReadings() {
  if (usNoObject) {
    return { us: 0, measuredCmText: 'Out of range', echoText: '0 µs' };
  }
  const us = Math.round((usDistanceCm * 2) / 0.0343);
  const measured = (us * 0.0343) / 2;
  return { us, measuredCmText: `${measured.toFixed(2)} cm`, echoText: `${us} µs` };
}

function syncUltrasonicWiresFlow() {
  const active = activeLesson === 8 && showCurrentFlow && isRunning;
  wireUsVccFlow.setFlowing(active);
  wireUsTrigFlow.setFlowing(active);
  wireUsEchoFlow.setFlowing(active && !usNoObject);
  wireUsGndFlow.setFlowing(active);
}

function syncUltrasonicChallengeUI() {
  const setupEl = document.getElementById('l8-challenge-setup');
  const loopEl = document.getElementById('l8-challenge-loop');
  if (setupEl) setupEl.style.display = usChallengeMode ? 'inline' : 'none';
  if (loopEl) loopEl.style.display = usChallengeMode ? 'inline' : 'none';
  if (activeLesson === 8 && leds && leds.L) {
    const lit = isRunning && usChallengeMode && !usNoObject && usDistanceCm < 10;
    leds.L.emissive.setHex(lit ? 0xff8800 : 0x000000);
    leds.L.emissiveIntensity = lit ? 2.5 : 0.0;
  }
}

function setUltrasonicDistance(cm: number) {
  usDistanceCm = Math.max(2, Math.min(200, Math.round(cm)));
  targetBox.position.set(cmToBoxX(usDistanceCm), -4.0, 0);
  targetBox.visible = !usNoObject;

  const { measuredCmText, echoText } = getUltrasonicReadings();
  const slider = document.getElementById('us-dist-slider') as HTMLInputElement | null;
  if (slider) {
    if (Number(slider.value) !== usDistanceCm) slider.value = String(usDistanceCm);
    syncSliderTrack(slider);
  }
  const distValEl = document.getElementById('us-dist-val');
  if (distValEl) distValEl.textContent = usNoObject ? 'Out of range' : `${usDistanceCm} cm`;
  const measEl = document.getElementById('us-measured-val');
  if (measEl) measEl.textContent = measuredCmText;
  const echoEl = document.getElementById('us-echo-val');
  if (echoEl) echoEl.textContent = echoText;

  if (activeLesson === 8) {
    const tagReadout = document.getElementById('tag-l8-readout')?.querySelector('span');
    if (tagReadout) tagReadout.textContent = usNoObject ? 'Out of range' : `${measuredCmText} · ${echoText}`;
    const schemDist = document.getElementById('schematic-l8-dist');
    if (schemDist) schemDist.textContent = measuredCmText;
    const schemEcho = document.getElementById('schematic-l8-echo');
    if (schemEcho) schemEcho.textContent = `ECHO ${echoText}`;
  }
  syncUltrasonicChallengeUI();
  syncUltrasonicWiresFlow();
}

function startUltrasonicLoop() {
  usWavePhase = 0;
  usCycleTargetCm = usDistanceCm;
  usCycleNoObject = usNoObject;
  usLastAnimTime = performance.now();
  syncUltrasonicWiresFlow();
  syncUltrasonicChallengeUI();
  const { measuredCmText } = getUltrasonicReadings();
  appendSerialLine(measuredCmText);
}

function stopUltrasonicLoop() {
  usLastAnimTime = null;
  setUltrasonicWaves(ultrasonicSensor, false, 0, 50, false);
  syncUltrasonicWiresFlow();
  if (activeLesson === 8) {
    document.getElementById('line-l8-trig')?.classList.remove('line-highlight');
    document.getElementById('line-l8-echo')?.classList.remove('line-highlight');
    document.getElementById('line-l8-print')?.classList.remove('line-highlight');
    if (leds && leds.L) {
      leds.L.emissive.setHex(0x000000);
      leds.L.emissiveIntensity = 0.0;
    }
  }
}

setUltrasonicDistance(50);
const wireServoD9Flow = attachWireCurrentFlow(wireServoD9, { baseColor: '#f0a53a', pulseColor: '#fbe044', speed: 2.0, repeat: 10 });
wireServoD9Flow.setFlowing(false);
const anchorWireServoD9 = new THREE.Object3D();
const pathServoD9 = wireServoD9Flow.getPath();
if (pathServoD9) {
  anchorWireServoD9.position.copy(pathServoD9.getPoint(0.42));
  wireServoD9.add(anchorWireServoD9);
}

let servoAngle = 0;
let servoDirection: 1 | -1 = 1;
let servoStepDelayMs = 15;
let servoSweeping = false;
let lastServoAnimTime: number | null = null;
let servoLastLoggedStep = -1;

function syncServoWiresFlow() {
  const active = activeLesson === 7 && showCurrentFlow && (servoSweeping || isRunning);
  wireServoGndFlow.setFlowing(active);
  wireServo5VFlow.setFlowing(active);
  wireServoD9Flow.setFlowing(active);
}

function applyServoAngle(angleDeg: number, logEvery30 = false) {
  servoAngle = Math.max(0, Math.min(180, angleDeg));
  const rounded = Math.round(servoAngle);
  setServoAngle(servo, servoAngle);

  const angleSlider = document.getElementById('servo-angle-slider') as HTMLInputElement | null;
  if (angleSlider) {
    if (Number(angleSlider.value) !== rounded) angleSlider.value = String(rounded);
    syncSliderTrack(angleSlider);
  }
  const angleValEl = document.getElementById('servo-angle-val');
  if (angleValEl) angleValEl.textContent = `${rounded}°`;
  document.querySelectorAll('.insp-servo-preset').forEach(btn => {
    btn.classList.toggle('is-active', Number((btn as HTMLElement).dataset.angle) === rounded);
  });

  if (activeLesson === 7) {
    const tagAngle = document.getElementById('tag-l7-angle');
    const tagSpan = tagAngle?.querySelector('span');
    if (tagSpan) tagSpan.textContent = `${rounded}°`;

    const schemAngle = document.getElementById('schematic-l7-angle');
    if (schemAngle) schemAngle.textContent = `${rounded}°`;

    const schemHorn = document.getElementById('schematic-l7-horn');
    if (schemHorn) {
      const rad = THREE.MathUtils.degToRad(rounded);
      const x2 = 226 + Math.cos(rad) * 9;
      const y2 = 84 - Math.sin(rad) * 9;
      schemHorn.setAttribute('x2', x2.toFixed(1));
      schemHorn.setAttribute('y2', y2.toFixed(1));
    }

    if (servoSweeping) {
      lineHigh?.classList.toggle('line-highlight', servoDirection === 1);
      lineLow?.classList.toggle('line-highlight', servoDirection === -1);
    }

    if (logEvery30) {
      const step30 = Math.floor(rounded / 30);
      if (rounded % 30 === 0 && step30 !== servoLastLoggedStep) {
        servoLastLoggedStep = step30;
        appendSerialLine(`[SIM] Servo angle: ${rounded}°`);
      }
    }
  }
}

function startServoSweep(fromReset = false) {
  if (fromReset) {
    servoAngle = 0;
    servoDirection = 1;
    servoLastLoggedStep = -1;
  }
  servoSweeping = true;
  lastServoAnimTime = performance.now();
  syncServoWiresFlow();
  applyServoAngle(servoAngle, true);
}

function stopServoSweep() {
  servoSweeping = false;
  lastServoAnimTime = null;
  syncServoWiresFlow();
  if (activeLesson === 7) {
    lineHigh?.classList.remove('line-highlight');
    lineLow?.classList.remove('line-highlight');
  }
}

function resetServoToZero() {
  servoAngle = 0;
  servoDirection = 1;
  servoLastLoggedStep = -1;
  applyServoAngle(0, false);
}
setPotentiometerAngle(potentiometer, potValue);

function setPushButtonPressed(pressed: boolean) {
  isPushButtonDown = pressed;
  const cap = pushButton.userData.cap as THREE.Mesh | undefined;
  if (cap) {
    cap.position.y = pressed ? pushButton.userData.capPressedY : pushButton.userData.capRestY;
  }
  const blade = document.getElementById('schematic-btn-blade');
  if (blade) {
    blade.setAttribute('x2', pressed ? '155' : '147');
    blade.setAttribute('y2', pressed ? '46' : '44');
  }
  wire5VFlow.setFlowing(showCurrentFlow && activeLesson === 3 && pressed);
  wireD2Flow.setFlowing(showCurrentFlow && activeLesson === 3 && pressed);
  if (activeLesson === 3 && isRunning) {
    if (buttonLogicMode === 'toggle') {
      if (pressed) {
        toggleLedOn = !toggleLedOn;
        setLedState(toggleLedOn);
        appendSerialLine(toggleLedOn ? 'D2 -> HIGH (toggled ON)' : 'D2 -> HIGH (toggled OFF)');
      }
    } else {
      setLedState(pressed);
      appendSerialLine(pressed ? 'D2 -> HIGH (pressed)' : 'D2 -> LOW');
    }
  }
}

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
  },
  servo: {
    target: new THREE.Vector3(18, 2, -6),
    zoom: 7.2,
    azimuth: 36 * DEG2RAD,
    elevation: 43 * DEG2RAD
  },
  ultrasonic: {
    target: new THREE.Vector3(56, 2, 0),
    zoom: 4.8,
    azimuth: 36 * DEG2RAD,
    elevation: 43 * DEG2RAD
  }
};

function getLayoutScale(): number {
  const w = container.clientWidth || window.innerWidth;
  const h = container.clientHeight || window.innerHeight;
  return Math.min(1.0, Math.max(0.62, Math.min(w / 1160, h / 720)));
}

function getPresetZoom(presetName: 'uno' | 'workbench' | 'servo' | 'ultrasonic'): number {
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
const inspRows = document.getElementById('insp-rows') as HTMLElement;
const inspClose = document.getElementById('insp-close') as HTMLElement;
const inspFocus = document.getElementById('insp-focus') as HTMLElement;
const inspRun = document.getElementById('insp-run') as HTMLButtonElement | null;
const inspRunLabel = document.getElementById('insp-run-label') as HTMLElement | null;

// Interactive 5mm LED state (Color + ON/OFF durations synced to code editor)
const ledColorPresets = [
  { id: 'red', name: 'Red', hex: '#e8392e', dimHex: '#b8322a' },
  { id: 'yellow', name: 'Yellow', hex: '#f4c542', dimHex: '#b89124' },
  { id: 'green', name: 'Green', hex: '#22c55e', dimHex: '#198f45' },
  { id: 'blue', name: 'Blue', hex: '#3b82f6', dimHex: '#255bb5' },
  { id: 'white', name: 'White', hex: '#f8fafc', dimHex: '#b8c0cc' }
];
let activeLedColor = ledColorPresets[0];
let onDurationMs = 1000;
let offDurationMs = 1000;

const resistorPresets = [
  { ohms: 220, label: '220 Ω', title: '220 Ω RESISTOR', bandsLabel: '220 Ω (red-red-brown)', currentLabel: '≈ (5 − 2) ÷ 220 ≈ 14 mA', note: 'About 14 mA: bright and safe.', ledIntensity: 2.4, glowOpacity: 0.68 },
  { ohms: 1000, label: '1 kΩ', title: '1 KΩ RESISTOR', bandsLabel: '1 kΩ (brown-black-red)', currentLabel: '≈ (5 − 2) ÷ 1000 ≈ 3 mA', note: 'About 3 mA: noticeably dimmer.', ledIntensity: 0.85, glowOpacity: 0.28 },
  { ohms: 10000, label: '10 kΩ', title: '10 KΩ RESISTOR', bandsLabel: '10 kΩ (brown-black-orange)', currentLabel: '≈ (5 − 2) ÷ 10000 ≈ 0.3 mA', note: 'About 0.3 mA: barely glowing.', ledIntensity: 0.22, glowOpacity: 0.06 }
];
let activeResistor = resistorPresets[0];

// Lesson 1 vs Lesson 2 Sidebar Content Synchronization (matching reference site)
const overviewInfoCard = document.getElementById('overview-info-card');
const pinoutInfoCard = document.getElementById('pinout-info-card');
const exampleInfoCard = document.getElementById('example-info-card');
const specsInfoCard = document.getElementById('specs-info-card');
const basicsRatioEl = document.getElementById('basics-ratio');
const basicsFillEl = document.getElementById('basics-fill');
const editorPreCode = document.querySelector('.editor-pre code');

const l1OverviewHtml = overviewInfoCard?.innerHTML || '';
const l1PinoutHtml = pinoutInfoCard?.innerHTML || '';
const l1ExampleHtml = exampleInfoCard?.innerHTML || '';
const l1SpecsHtml = specsInfoCard?.innerHTML || '';
const l1EditorHtml = editorPreCode?.innerHTML || '';

function syncSpecsForLesson2() {
  if (!specsInfoCard || !breadboardGroup.visible) return;
  specsInfoCard.innerHTML = `
    <h2 class="card-main-title">SPECIFICATIONS</h2>
    <div class="spec-cards-grid">
      <div class="spec-box">
        <span class="spec-box-label">LED</span>
        <span class="spec-box-val">5 mm, 1.8–3.2 V forward</span>
      </div>
      <div class="spec-box">
        <span class="spec-box-label">MAX CURRENT</span>
        <span class="spec-box-val">20 mA</span>
      </div>
      <div class="spec-box">
        <span class="spec-box-label">RESISTOR</span>
        <span class="spec-box-val">${activeResistor.bandsLabel}</span>
      </div>
      <div class="spec-box">
        <span class="spec-box-label">LED CURRENT</span>
        <span class="spec-box-val">${activeResistor.currentLabel}</span>
      </div>
      <div class="spec-box">
        <span class="spec-box-label">PIN 13 LIMIT</span>
        <span class="spec-box-val">40 mA absolute max</span>
      </div>
    </div>
  `;
}

function syncSidebarForLesson(lesson: LessonId) {
  if (basicsRatioEl) basicsRatioEl.textContent = `${lesson}/8`;
  if (basicsFillEl) basicsFillEl.style.width = `${(lesson / 8) * 100}%`;
  const activeCard = document.getElementById(`lesson-btn-${lesson}`);
  if (activeCard) {
    activeCard.classList.add('is-completed');
    activeCard.scrollIntoView({ behavior: 'smooth', inline: 'nearest', block: 'nearest' });
  }

  if (lesson === 1) {
    if (overviewInfoCard) overviewInfoCard.innerHTML = l1OverviewHtml;
    if (pinoutInfoCard) pinoutInfoCard.innerHTML = l1PinoutHtml;
    if (exampleInfoCard) exampleInfoCard.innerHTML = l1ExampleHtml;
    if (specsInfoCard) specsInfoCard.innerHTML = l1SpecsHtml;
    if (editorPreCode) editorPreCode.innerHTML = l1EditorHtml;
  } else if (lesson === 2) {
    if (overviewInfoCard) {
      overviewInfoCard.innerHTML = `
        <div class="card-top-row">
          <h2 class="card-main-title">BLINK AN LED</h2>
        </div>
        <p class="card-desc">
          Your first circuit: an LED and a resistor on a breadboard, driven by pin 13. Switching the pin on and off with a pause in between makes it blink.
        </p>
        <div class="features-list">
          <div class="feature-item">
            <div class="feature-icon">
              <svg viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" stroke-width="2" fill="none">
                <rect x="7" y="3" width="10" height="11" rx="2"></rect>
                <line x1="12" y1="14" x2="12" y2="21"></line>
                <circle cx="12" cy="8" r="1.5" fill="currentColor"></circle>
              </svg>
            </div>
            <span>Digital output with <code>digitalWrite()</code></span>
          </div>
          <div class="feature-item">
            <div class="feature-icon">
              <svg viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" stroke-width="2" fill="none">
                <line x1="2" y1="12" x2="6" y2="12"></line>
                <polyline points="6,12 8,7 11,17 14,7 17,17 19,12"></polyline>
                <line x1="19" y1="12" x2="22" y2="12"></line>
              </svg>
            </div>
            <span>Click the resistor to try other values</span>
          </div>
          <div class="feature-item">
            <div class="feature-icon">
              <svg viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" stroke-width="2" fill="none">
                <circle cx="12" cy="12" r="9"></circle>
                <polyline points="12 7 12 12 15 14"></polyline>
              </svg>
            </div>
            <span>Click the LED to change its colour and timing</span>
          </div>
        </div>
      `;
    }
    if (pinoutInfoCard) {
      pinoutInfoCard.innerHTML = `
        <h2 class="card-main-title">PINOUT</h2>
        <p class="card-desc">How this circuit is wired.</p>
        <table class="pinout-wire-table">
          <thead>
            <tr><th>PIN</th><th>CONNECTS TO</th><th>WHAT IT DOES</th></tr>
          </thead>
          <tbody>
            <tr>
              <td><span class="pin-cell"><span class="pin-dot orange"></span>D13</span></td>
              <td class="pin-connects">Resistor → LED (+)</td>
              <td>The sketch switches this pin HIGH and LOW.</td>
            </tr>
            <tr>
              <td><span class="pin-cell"><span class="pin-dot navy"></span>GND</span></td>
              <td class="pin-connects">LED (–)</td>
              <td>The short leg returns current to the board.</td>
            </tr>
          </tbody>
        </table>
      `;
    }
    if (exampleInfoCard) {
      exampleInfoCard.innerHTML = `
        <h2 class="card-main-title">HOW THE CODE WORKS</h2>
        <div class="example-steps">
          <div class="example-step"><span class="step-num">1</span><span><code>const int LED_PIN = 13;</code> gives the pin a readable name.</span></div>
          <div class="example-step"><span class="step-num">2</span><span>In <code>setup()</code>, <code>pinMode(LED_PIN, OUTPUT)</code> lets the pin drive current.</span></div>
          <div class="example-step"><span class="step-num">3</span><span><code>loop()</code> writes HIGH, waits, writes LOW, waits again. The two delays set the rhythm.</span></div>
          <div class="example-step"><span class="step-num">4</span><span>A bigger resistor lets less current through: try 10 kΩ and watch the LED dim.</span></div>
        </div>
      `;
    }
    syncSpecsForLesson2();
    if (editorPreCode) {
      editorPreCode.innerHTML = `<span class="ln">1</span>  <span class="kw">const int</span> <span class="cn">LED_PIN</span> = <span class="num">13</span>;
<span class="ln">2</span>  
<span class="ln">3</span>  <span class="kw">void</span> <span class="fn">setup</span>() {
<span class="ln">4</span>    <span class="fn">pinMode</span>(<span class="cn">LED_PIN</span>, <span class="cn">OUTPUT</span>);
<span class="ln">5</span>  }
<span class="ln">6</span>  
<span class="ln">7</span>  <span class="kw">void</span> <span class="fn">loop</span>() {
<span class="code-line" id="line-high"><span class="ln">8</span>    <span class="fn">digitalWrite</span>(<span class="cn">LED_PIN</span>, <span class="cn">HIGH</span>);</span>
<span class="ln">9</span>    <span class="fn">delay</span>(<span class="num code-delay-val${onDurationMs !== 1000 ? ' is-edited' : ''}" id="code-on-ms">${onDurationMs}</span>);
<span class="code-line" id="line-low"><span class="ln">10</span>   <span class="fn">digitalWrite</span>(<span class="cn">LED_PIN</span>, <span class="cn">LOW</span>);</span>
<span class="ln">11</span>   <span class="fn">delay</span>(<span class="num code-delay-val${offDurationMs !== 1000 ? ' is-edited' : ''}" id="code-off-ms">${offDurationMs}</span>);
<span class="ln">12</span> }`;
    }
  } else if (lesson === 3 || lesson === 4 || lesson === 5 || lesson === 6 || lesson === 7 || lesson === 8) {
    const content =
      lesson === 8
        ? lesson8Sidebar
        : lesson === 7
          ? lesson7Sidebar
          : lesson === 6
            ? lesson6Sidebar
            : lesson === 5
              ? lesson5Sidebar
              : lesson === 3
                ? lesson3Sidebar
                : lesson4Sidebar;
    if (overviewInfoCard) overviewInfoCard.innerHTML = content.overviewHtml;
    if (pinoutInfoCard) pinoutInfoCard.innerHTML = content.pinoutHtml;
    if (exampleInfoCard) exampleInfoCard.innerHTML = content.exampleHtml;
    if (specsInfoCard && content.specsHtml) specsInfoCard.innerHTML = content.specsHtml;
    if (editorPreCode) editorPreCode.innerHTML = content.editorHtml;
    if (lesson === 6) {
      const codeFreq = document.getElementById('code-tone-freq');
      if (codeFreq) codeFreq.textContent = String(buzzerFreqHz);
      document.querySelectorAll('.l6-guide-step').forEach(el => {
        el.addEventListener('click', () => {
          const partKey = (el as HTMLElement).dataset.highlightPart;
          if (partKey === 'buzzer') selectPart(buzzer, 'buzzer');
          else if (partKey === 'resBuzzer') selectPart(resBuzzer, 'resBuzzer');
          else if (partKey === 'wireBuzzerD8') selectPart(wireBuzzerD8, 'wireBuzzerD8');
          else if (partKey === 'wireBuzzerGnd') selectPart(wireBuzzerGnd, 'wireBuzzerGnd');
        });
      });
    } else if (lesson === 7) {
      const dUp = document.getElementById('code-servo-delay-up');
      const dDn = document.getElementById('code-servo-delay-down');
      if (dUp) dUp.textContent = String(servoStepDelayMs);
      if (dDn) dDn.textContent = String(servoStepDelayMs);
      document.querySelectorAll('.l7-guide-step').forEach(el => {
        el.addEventListener('click', () => {
          const partKey = (el as HTMLElement).dataset.highlightPart;
          if (partKey === 'servo') selectPart(servo, 'servo');
          else if (partKey === 'servoLead') selectPart(servoLead, 'servoLead');
          else if (partKey === 'wireServo5V') selectPart(wireServo5V, 'wireServo5V');
          else if (partKey === 'wireServoGnd') selectPart(wireServoGnd, 'wireServoGnd');
          else if (partKey === 'wireServoD9') selectPart(wireServoD9, 'wireServoD9');
        });
      });
    } else if (lesson === 8) {
      syncUltrasonicChallengeUI();
      document.querySelectorAll('.l8-guide-step').forEach(el => {
        el.addEventListener('click', () => {
          const partKey = (el as HTMLElement).dataset.highlightPart;
          if (partKey === 'ultrasonic') selectPart(ultrasonicSensor, 'ultrasonic');
          else if (partKey === 'targetBox') selectPart(targetBox, 'targetBox');
          else if (partKey === 'wireUsVcc') selectPart(wireUsVcc, 'wireUsVcc');
          else if (partKey === 'wireUsTrig') selectPart(wireUsTrig, 'wireUsTrig');
          else if (partKey === 'wireUsEcho') selectPart(wireUsEcho, 'wireUsEcho');
          else if (partKey === 'wireUsGnd') selectPart(wireUsGnd, 'wireUsGnd');
        });
      });
    }
  }
  lineHigh = document.getElementById('line-high');
  lineLow = document.getElementById('line-low');
}

interface ResistorSwapAnimState {
  startTime: number;
  targetOhms: number;
  swapped: boolean;
}
let resistorSwapAnim: ResistorSwapAnimState | null = null;

function swapResistorMesh(ohms: number) {
  const preset = resistorPresets.find(r => r.ohms === ohms);
  if (!preset) return;
  const fresh = buildResistor(preset.ohms);
  resistor.clear();
  fresh.children.slice().forEach(child => {
    child.traverse((c: any) => {
      if (c.isMesh) {
        c.castShadow = true;
        c.receiveShadow = true;
      }
    });
    resistor.add(child);
  });
}

function applyResistorValue(ohms: number) {
  if (ohms === activeResistor.ohms && !resistorSwapAnim) return;
  const preset = resistorPresets.find(r => r.ohms === ohms);
  if (!preset) return;
  activeResistor = preset;

  if (resistor.userData?.part) {
    resistor.userData.part.name = preset.title;
    resistor.userData.part.desc = 'Limits the current flowing through the circuit.';
  }
  if (selectedKey === 'resistor' && inspTitle) {
    inspTitle.textContent = preset.title;
  }

  const schemResEl = document.getElementById('schematic-resistor-val');
  if (schemResEl) schemResEl.textContent = preset.label;
  syncSpecsForLesson2();

  // Trigger pop-out -> swap -> insert-in animation
  resistorSwapAnim = {
    startTime: performance.now(),
    targetOhms: preset.ohms,
    swapped: false
  };

  // Immediately update LED brightness if currently lit
  setLedState(ledState);
}

function syncInspRunButton() {
  if (!inspRun || !inspRunLabel) return;
  inspRun.classList.toggle('is-running', isRunning);
  inspRunLabel.textContent = isRunning ? 'Stop' : 'Run to see it';
  const svg = inspRun.querySelector('svg');
  if (svg) {
    svg.innerHTML = isRunning
      ? '<rect x="5" y="5" width="14" height="14" rx="2"></rect>'
      : '<polygon points="5 3 19 12 5 21 5 3"></polygon>';
  }
}

inspRun?.addEventListener('click', () => {
  btnRunSketch.click();
  syncInspRunButton();
});

function syncSliderTrack(el: HTMLInputElement | null, color = '#00a8ad') {
  if (!el) return;
  const min = Number(el.min || 0);
  const max = Number(el.max || 100);
  const val = Number(el.value || 0);
  const pct = max > min ? ((val - min) / (max - min)) * 100 : 0;
  el.style.background = `linear-gradient(to right, ${color} 0%, ${color} ${pct}%, #e2dac9 ${pct}%, #e2dac9 100%)`;
}

function renderInspectorRowsForKey(key: string | null) {
  if (!inspRows) return;
  inspRows.innerHTML = '';

  if (key === 'resBuzzer') {
    if (inspDesc) inspDesc.textContent = 'Brown-Black-Brown-Gold (12b–16b): limits current from pin D8 safely.';
    syncInspRunButton();
    const infoBlock = document.createElement('div');
    infoBlock.className = 'insp-control-block';
    infoBlock.innerHTML = `
      <div class="insp-control-head">
        <span class="insp-control-label">VALUE</span>
        <span class="insp-control-val">100 Ω (±5%)</span>
      </div>
      <div class="insp-res-note">Limits current through the passive piezo buzzer from Arduino pin D8.</div>
    `;
    inspRows.appendChild(infoBlock);
    return;
  }

  if (key === 'buzzer') {
    if (inspDesc) inspDesc.textContent = '12 mm piezo buzzer: "+" in 16d, "−" in 19d. Adjust pitch, play notes, or mute.';
    syncInspRunButton();

    const freqBlock = document.createElement('div');
    freqBlock.className = 'insp-control-block';
    freqBlock.innerHTML = `
      <div class="insp-control-head">
        <span class="insp-control-label">FREQUENCY</span>
        <span class="insp-control-val" id="buzzer-freq-val">${buzzerFreqHz} Hz</span>
      </div>
      <input type="range" id="buzzer-freq-slider" class="insp-slider" min="100" max="2000" step="1" value="${buzzerFreqHz}" />
    `;
    inspRows.appendChild(freqBlock);

    const notes = [
      { label: 'C4', hz: 262 },
      { label: 'D4', hz: 294 },
      { label: 'E4', hz: 330 },
      { label: 'F4', hz: 349 },
      { label: 'G4', hz: 392 },
      { label: 'A4', hz: 440 },
      { label: 'B4', hz: 494 },
      { label: 'C5', hz: 523 }
    ];
    const notesBlock = document.createElement('div');
    notesBlock.className = 'insp-control-block';
    notesBlock.innerHTML = `
      <div class="insp-control-head">
        <span class="insp-control-label">NOTES (C4 – C5)</span>
        <button type="button" id="buzzer-mute-btn" class="insp-res-pill ${sound.isToneMuted() ? 'is-active' : ''}">${sound.isToneMuted() ? 'Unmute' : 'Mute'}</button>
      </div>
      <div class="insp-notes-grid">
        ${notes.map(n => `<button type="button" class="insp-note-btn ${buzzerFreqHz === n.hz ? 'is-active' : ''}" data-note-hz="${n.hz}">${n.label}</button>`).join('')}
      </div>
    `;
    inspRows.appendChild(notesBlock);

    const slider = freqBlock.querySelector('#buzzer-freq-slider') as HTMLInputElement | null;
    syncSliderTrack(slider);
    const syncNoteActive = (hz: number) => {
      notesBlock.querySelectorAll('.insp-note-btn').forEach(b => {
        b.classList.toggle('is-active', Number((b as HTMLElement).dataset.noteHz) === hz);
      });
    };
    slider?.addEventListener('input', () => {
      sound.unlockFromUserClick();
      const hz = Number(slider.value);
      setBuzzerFrequency(hz, true);
      syncNoteActive(hz);
    });
    notesBlock.querySelectorAll('.insp-note-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        sound.unlockFromUserClick();
        const hz = Number((btn as HTMLElement).dataset.noteHz);
        setBuzzerFrequency(hz, true);
        syncNoteActive(hz);
        if (!isRunning) btnRunSketch.click();
      });
    });
    const muteBtn = notesBlock.querySelector('#buzzer-mute-btn') as HTMLButtonElement | null;
    muteBtn?.addEventListener('click', () => {
      sound.unlockFromUserClick();
      const nextMuted = !sound.isToneMuted();
      sound.setToneMuted(nextMuted);
      muteBtn.classList.toggle('is-active', nextMuted);
      muteBtn.textContent = nextMuted ? 'Unmute' : 'Mute';
    });
    return;
  }

  if (key === 'targetBox') {
    const meta = obstacleMeta[usObstacleKind];
    if (inspTitle) inspTitle.textContent = meta.title;
    if (inspDesc) inspDesc.textContent = meta.desc;
    syncInspRunButton();

    const obsBlock = document.createElement('div');
    obsBlock.className = 'insp-control-block';
    obsBlock.innerHTML = `
      <div class="insp-control-head">
        <span class="insp-control-label">OBSTACLE</span>
      </div>
      <div class="insp-res-pills" style="grid-template-columns:repeat(4,1fr);display:grid;gap:6px;">
        <button type="button" class="insp-res-pill insp-obs-btn ${usObstacleKind === 'car' ? 'is-active' : ''}" data-obs="car">Car</button>
        <button type="button" class="insp-res-pill insp-obs-btn ${usObstacleKind === 'box' ? 'is-active' : ''}" data-obs="box">Box</button>
        <button type="button" class="insp-res-pill insp-obs-btn ${usObstacleKind === 'ball' ? 'is-active' : ''}" data-obs="ball">Ball</button>
        <button type="button" class="insp-res-pill insp-obs-btn ${usObstacleKind === 'wall' ? 'is-active' : ''}" data-obs="wall">Wall</button>
      </div>
      <div class="insp-control-head" style="margin-top:12px;">
        <span class="insp-control-label">DISTANCE</span>
        <span class="insp-control-val" id="us-dist-val">${usNoObject ? 'Out of range' : `${usDistanceCm} cm`}</span>
      </div>
      <input type="range" id="us-dist-slider" class="insp-slider" min="2" max="200" step="1" value="${usDistanceCm}" ${usNoObject ? 'disabled' : ''} />
      <label class="insp-toggle-row" id="us-autodrive-row">
        <span class="insp-switch ${usAutoDrive ? 'is-on' : ''}" id="us-autodrive-switch"></span>
        <span>Drive back and forth while running</span>
      </label>
      <div class="insp-drag-hint" style="margin-top:6px;">or drag it in the scene</div>
    `;
    inspRows.appendChild(obsBlock);

    obsBlock.querySelectorAll('.insp-obs-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const nextKind = (btn as HTMLElement).dataset.obs as ObstacleKind;
        usObstacleKind = nextKind;
        setObstacleKind(targetBox, nextKind);
        const m = obstacleMeta[nextKind];
        if (inspTitle) inspTitle.textContent = m.title;
        if (inspDesc) inspDesc.textContent = m.desc;
        obsBlock.querySelectorAll('.insp-obs-btn').forEach(b => {
          b.classList.toggle('is-active', (b as HTMLElement).dataset.obs === nextKind);
        });
      });
    });

    const distSlider = obsBlock.querySelector('#us-dist-slider') as HTMLInputElement | null;
    syncSliderTrack(distSlider);
    distSlider?.addEventListener('input', () => {
      if (usNoObject) usNoObject = false;
      usAutoDrive = false;
      document.getElementById('us-autodrive-switch')?.classList.remove('is-on');
      usAutoDriveFloat = Number(distSlider.value);
      setUltrasonicDistance(Number(distSlider.value));
    });

    obsBlock.querySelector('#us-autodrive-row')?.addEventListener('click', () => {
      usAutoDrive = !usAutoDrive;
      usAutoDriveFloat = usDistanceCm;
      document.getElementById('us-autodrive-switch')?.classList.toggle('is-on', usAutoDrive);
      if (usAutoDrive && !isRunning) btnRunSketch.click();
    });
    return;
  }

  if (key === 'ultrasonic') {
    if (inspDesc) inspDesc.textContent = 'Move the obstacle (2–200 cm) or toggle No object & Challenge.';
    syncInspRunButton();

    const { measuredCmText, echoText } = getUltrasonicReadings();
    const distBlock = document.createElement('div');
    distBlock.className = 'insp-control-block';
    distBlock.innerHTML = `
      <div class="insp-control-head">
        <span class="insp-control-label">TARGET DISTANCE</span>
        <span class="insp-control-val" id="us-dist-val">${usNoObject ? 'Out of range' : `${usDistanceCm} cm`}</span>
      </div>
      <input type="range" id="us-dist-slider" class="insp-slider" min="2" max="200" step="1" value="${usDistanceCm}" ${usNoObject ? 'disabled' : ''} />
      <div style="display:flex;justify-content:space-between;margin-top:8px;font-family:'JetBrains Mono',monospace;font-size:11px;color:#5c6066;">
        <span>ECHO: <strong id="us-echo-val">${echoText}</strong></span>
        <span>CALC: <strong id="us-measured-val">${measuredCmText}</strong></span>
      </div>
      <div class="insp-res-pills" style="margin-top:8px;">
        <button type="button" id="us-no-obj-btn" class="insp-res-pill ${usNoObject ? 'is-active' : ''}">No object</button>
        <button type="button" id="us-reset-btn" class="insp-res-pill">50 cm</button>
        <button type="button" id="us-challenge-btn" class="insp-res-pill ${usChallengeMode ? 'is-active' : ''}">Challenge</button>
      </div>
      <div class="insp-res-note" style="margin-top:6px;">Sensor range: 2–400 cm (scene: 2–200 cm). Wave arcs are slowed down so you can see them travel.</div>
    `;
    inspRows.appendChild(distBlock);

    const distSlider = distBlock.querySelector('#us-dist-slider') as HTMLInputElement | null;
    syncSliderTrack(distSlider);
    distSlider?.addEventListener('input', () => {
      if (usNoObject) {
        usNoObject = false;
        const noBtn = document.getElementById('us-no-obj-btn');
        noBtn?.classList.remove('is-active');
      }
      usAutoDrive = false;
      usAutoDriveFloat = Number(distSlider.value);
      setUltrasonicDistance(Number(distSlider.value));
    });

    distBlock.querySelector('#us-no-obj-btn')?.addEventListener('click', (e) => {
      usNoObject = !usNoObject;
      (e.currentTarget as HTMLElement).classList.toggle('is-active', usNoObject);
      if (distSlider) distSlider.disabled = usNoObject;
      setUltrasonicDistance(usDistanceCm);
    });

    distBlock.querySelector('#us-reset-btn')?.addEventListener('click', () => {
      usNoObject = false;
      usAutoDrive = false;
      usAutoDriveFloat = 50;
      const noBtn = document.getElementById('us-no-obj-btn');
      noBtn?.classList.remove('is-active');
      if (distSlider) distSlider.disabled = false;
      setUltrasonicDistance(50);
    });

    distBlock.querySelector('#us-challenge-btn')?.addEventListener('click', (e) => {
      usChallengeMode = !usChallengeMode;
      (e.currentTarget as HTMLElement).classList.toggle('is-active', usChallengeMode);
      syncUltrasonicChallengeUI();
    });
    return;
  }

  if (key === 'servo') {
    if (inspDesc) inspDesc.textContent = 'SG90 9g micro servo: drag Angle for manual control, or press Run to sweep.';
    syncInspRunButton();

    const angleBlock = document.createElement('div');
    angleBlock.className = 'insp-control-block';
    angleBlock.innerHTML = `
      <div class="insp-control-head">
        <span class="insp-control-label">ANGLE (MANUAL)</span>
        <span class="insp-control-val" id="servo-angle-val">${Math.round(servoAngle)}°</span>
      </div>
      <input type="range" id="servo-angle-slider" class="insp-slider" min="0" max="180" step="1" value="${Math.round(servoAngle)}" />
      <div class="insp-res-pills" style="margin-top:8px;">
        <button type="button" class="insp-res-pill insp-servo-preset ${Math.round(servoAngle) === 0 ? 'is-active' : ''}" data-angle="0">0°</button>
        <button type="button" class="insp-res-pill insp-servo-preset ${Math.round(servoAngle) === 90 ? 'is-active' : ''}" data-angle="90">90°</button>
        <button type="button" class="insp-res-pill insp-servo-preset ${Math.round(servoAngle) === 180 ? 'is-active' : ''}" data-angle="180">180°</button>
      </div>
    `;
    inspRows.appendChild(angleBlock);

    const speedBlock = document.createElement('div');
    speedBlock.className = 'insp-control-block';
    speedBlock.innerHTML = `
      <div class="insp-control-head">
        <span class="insp-control-label">SWEEP DELAY</span>
        <span class="insp-control-val" id="servo-speed-val">${servoStepDelayMs} ms/°</span>
      </div>
      <input type="range" id="servo-speed-slider" class="insp-slider" min="5" max="50" step="1" value="${servoStepDelayMs}" />
    `;
    inspRows.appendChild(speedBlock);

    const angleSlider = angleBlock.querySelector('#servo-angle-slider') as HTMLInputElement | null;
    syncSliderTrack(angleSlider);
    angleSlider?.addEventListener('input', () => {
      if (isRunning) stopSketch();
      const deg = Number(angleSlider.value);
      applyServoAngle(deg, false);
      syncSliderTrack(angleSlider);
    });

    angleBlock.querySelectorAll('.insp-servo-preset').forEach(btn => {
      btn.addEventListener('click', () => {
        if (isRunning) stopSketch();
        const deg = Number((btn as HTMLElement).dataset.angle);
        applyServoAngle(deg, false);
      });
    });

    const speedSlider = speedBlock.querySelector('#servo-speed-slider') as HTMLInputElement | null;
    syncSliderTrack(speedSlider);
    speedSlider?.addEventListener('input', () => {
      servoStepDelayMs = Number(speedSlider.value);
      syncSliderTrack(speedSlider);
      const valEl = document.getElementById('servo-speed-val');
      if (valEl) valEl.textContent = `${servoStepDelayMs} ms/°`;
      const dUp = document.getElementById('code-servo-delay-up');
      const dDn = document.getElementById('code-servo-delay-down');
      if (dUp) {
        dUp.textContent = String(servoStepDelayMs);
        dUp.classList.toggle('is-edited', servoStepDelayMs !== 15);
      }
      if (dDn) {
        dDn.textContent = String(servoStepDelayMs);
        dDn.classList.toggle('is-edited', servoStepDelayMs !== 15);
      }
    });
    return;
  }

  if (key === 'rgbLed') {
    if (inspDesc) inspDesc.textContent = 'Three LEDs — red, green and blue — under one lens, sharing the long ground leg.';
    syncInspRunButton();

    const rgbPresets = [
      { name: 'Violet', r: 224, g: 94, b: 235 },
      { name: 'Pink', r: 244, g: 63, b: 138 },
      { name: 'Orange', r: 249, g: 115, b: 22 },
      { name: 'Yellow', r: 250, g: 204, b: 21 },
      { name: 'Mint', r: 16, g: 185, b: 129 },
      { name: 'White', r: 255, g: 255, b: 255 }
    ];
    const presetBlock = document.createElement('div');
    presetBlock.className = 'insp-control-block';
    presetBlock.innerHTML = `
      <div class="insp-control-head">
        <span class="insp-control-label">PRESETS</span>
        <span class="insp-control-val" id="rgb-preset-name">Custom</span>
      </div>
      <div class="insp-swatches">
        ${rgbPresets.map((p, i) => `<button type="button" class="insp-swatch" data-rgb-idx="${i}" title="${p.name}" style="background:rgb(${p.r},${p.g},${p.b});--swatch:rgb(${p.r},${p.g},${p.b});"></button>`).join('')}
      </div>
    `;
    inspRows.appendChild(presetBlock);

    const channels = [
      { id: 'r', label: 'RED', color: '#d64a3a', val: rgbColor.r },
      { id: 'g', label: 'GREEN', color: '#22c55e', val: rgbColor.g },
      { id: 'b', label: 'BLUE', color: '#3b82f6', val: rgbColor.b }
    ];
    const sliderEls: Record<string, { input: HTMLInputElement; valSpan: HTMLElement; color: string }> = {};
    const updateTrack = (el: HTMLInputElement, val: number, color: string) => {
      const pct = (val / 255) * 100;
      el.style.background = `linear-gradient(to right, ${color} 0%, ${color} ${pct}%, #e2dac9 ${pct}%, #e2dac9 100%)`;
    };
    for (const ch of channels) {
      const blk = document.createElement('div');
      blk.className = 'insp-control-block';
      blk.innerHTML = `
        <div class="insp-control-head">
          <span class="insp-control-label">${ch.label}</span>
          <span class="insp-control-val" id="rgb-val-${ch.id}">${ch.val}</span>
        </div>
        <input type="range" id="rgb-slider-${ch.id}" class="insp-slider insp-slider-${ch.id}" min="0" max="255" step="1" value="${ch.val}" />
      `;
      inspRows.appendChild(blk);
      const inputEl = blk.querySelector(`#rgb-slider-${ch.id}`) as HTMLInputElement;
      const valSpanEl = blk.querySelector(`#rgb-val-${ch.id}`) as HTMLElement;
      updateTrack(inputEl, ch.val, ch.color);
      sliderEls[ch.id] = { input: inputEl, valSpan: valSpanEl, color: ch.color };
      inputEl.addEventListener('input', () => {
        const next = {
          r: Number(sliderEls.r.input.value),
          g: Number(sliderEls.g.input.value),
          b: Number(sliderEls.b.input.value)
        };
        const curVal = (next as any)[ch.id];
        valSpanEl.textContent = String(curVal);
        updateTrack(inputEl, curVal, ch.color);
        if (!isRunning) btnRunSketch.click();
        setRgbMixedColor(next.r, next.g, next.b);
      });
    }

    presetBlock.querySelectorAll('.insp-swatch').forEach(btn => {
      btn.addEventListener('click', () => {
        const idx = Number((btn as HTMLElement).dataset.rgbIdx);
        const p = rgbPresets[idx];
        if (!p) return;
        sliderEls.r.input.value = String(p.r);
        sliderEls.g.input.value = String(p.g);
        sliderEls.b.input.value = String(p.b);
        sliderEls.r.valSpan.textContent = String(p.r);
        sliderEls.g.valSpan.textContent = String(p.g);
        sliderEls.b.valSpan.textContent = String(p.b);
        updateTrack(sliderEls.r.input, p.r, sliderEls.r.color);
        updateTrack(sliderEls.g.input, p.g, sliderEls.g.color);
        updateTrack(sliderEls.b.input, p.b, sliderEls.b.color);
        const nameEl = presetBlock.querySelector('#rgb-preset-name');
        if (nameEl) nameEl.textContent = p.name;
        if (!isRunning) btnRunSketch.click();
        setRgbMixedColor(p.r, p.g, p.b);
      });
    });
    return;
  }

  if (key === 'potentiometer') {
    if (inspDesc) inspDesc.textContent = 'Drag the knob to turn it: the middle leg slides from 0 V to 5 V.';
    if (inspRun) inspRun.style.display = 'none';

    const potBlock = document.createElement('div');
    potBlock.className = 'insp-control-block';
    potBlock.innerHTML = `
      <div class="insp-control-head">
        <span class="insp-control-label">KNOB POSITION</span>
        <span class="insp-control-val" id="pot-slider-val">${potValue}</span>
      </div>
      <input type="range" id="pot-slider-input" class="insp-slider" min="0" max="1023" step="1" value="${potValue}" />
    `;
    inspRows.appendChild(potBlock);
    const slider = potBlock.querySelector('#pot-slider-input') as HTMLInputElement | null;
    syncSliderTrack(slider);
    slider?.addEventListener('input', () => {
      syncSliderTrack(slider);
      setPotentiometerValue(Number(slider.value));
    });
    return;
  }

  if (key === 'pushButton') {
    if (inspDesc) inspDesc.textContent = 'Press and hold it: the two sides connect while it is down.';
    if (inspRun) inspRun.style.display = 'none';

    const logicBlock = document.createElement('div');
    logicBlock.className = 'insp-control-block';
    logicBlock.innerHTML = `
      <div class="insp-control-head"><span class="insp-control-label">LOGIC</span></div>
      <div class="insp-res-pills">
        <button type="button" class="insp-res-pill ${buttonLogicMode === 'hold' ? 'is-active' : ''}" data-logic="hold">Hold</button>
        <button type="button" class="insp-res-pill ${buttonLogicMode === 'toggle' ? 'is-active' : ''}" data-logic="toggle">Toggle</button>
      </div>
      <div class="insp-res-note" id="insp-logic-note">${buttonLogicMode === 'hold' ? 'The LED is on only while you hold the button.' : 'Each press flips the LED on or off.'}</div>
    `;
    inspRows.appendChild(logicBlock);
    logicBlock.querySelectorAll('.insp-res-pill').forEach(btn => {
      btn.addEventListener('click', () => {
        buttonLogicMode = ((btn as HTMLElement).dataset.logic as 'hold' | 'toggle') || 'hold';
        toggleLedOn = false;
        if (activeLesson === 3 && isRunning) setLedState(false);
        logicBlock.querySelectorAll('.insp-res-pill').forEach(p => {
          p.classList.toggle('is-active', (p as HTMLElement).dataset.logic === buttonLogicMode);
        });
        const note = document.getElementById('insp-logic-note');
        if (note) note.textContent = buttonLogicMode === 'hold' ? 'The LED is on only while you hold the button.' : 'Each press flips the LED on or off.';
      });
    });
    return;
  }

  if (key === 'resistor') {
    if (inspDesc) inspDesc.textContent = 'Limits the current flowing through the circuit.';
    if (inspRun) {
      inspRun.style.display = 'inline-flex';
      syncInspRunButton();
    }

    const resBlock = document.createElement('div');
    resBlock.className = 'insp-control-block';
    resBlock.innerHTML = `
      <div class="insp-control-head">
        <span class="insp-control-label">RESISTANCE</span>
      </div>
      <div class="insp-res-pills">
        ${resistorPresets.map(r => `
          <button type="button" class="insp-res-pill ${r.ohms === activeResistor.ohms ? 'is-active' : ''}" data-ohms="${r.ohms}">${r.label}</button>
        `).join('')}
      </div>
      <div class="insp-res-note" id="insp-res-note">${activeResistor.note}</div>
    `;
    inspRows.appendChild(resBlock);

    resBlock.querySelectorAll('.insp-res-pill').forEach(btn => {
      btn.addEventListener('click', () => {
        const ohms = parseInt((btn as HTMLElement).dataset.ohms || '220', 10);
        applyResistorValue(ohms);
        resBlock.querySelectorAll('.insp-res-pill').forEach(p => {
          p.classList.toggle('is-active', parseInt((p as HTMLElement).dataset.ohms || '0', 10) === ohms);
        });
        const noteEl = document.getElementById('insp-res-note');
        if (noteEl) noteEl.textContent = activeResistor.note;
      });
    });
    return;
  }

  if (key !== 'led5mm') {
    if (inspRun) inspRun.style.display = 'none';
    return;
  }

  if (inspRun) {
    inspRun.style.display = 'inline-flex';
    syncInspRunButton();
  }

  // 1. COLOUR Swatches
  const colorBlock = document.createElement('div');
  colorBlock.className = 'insp-control-block';
  colorBlock.innerHTML = `
    <div class="insp-control-head">
      <span class="insp-control-label">COLOUR</span>
      <span class="insp-control-val" id="insp-led-color-name">${activeLedColor.name}</span>
    </div>
    <div class="insp-swatches">
      ${ledColorPresets.map(c => `
        <button type="button" class="insp-swatch ${c.id === activeLedColor.id ? 'is-active' : ''}" data-color-id="${c.id}" title="${c.name}" style="background:${c.hex};"></button>
      `).join('')}
    </div>
  `;
  inspRows.appendChild(colorBlock);

  // 2. ON FOR Slider
  const onBlock = document.createElement('div');
  onBlock.className = 'insp-control-block';
  onBlock.innerHTML = `
    <div class="insp-control-head">
      <span class="insp-control-label">ON FOR</span>
      <span class="insp-control-val" id="insp-on-ms">${onDurationMs} ms</span>
    </div>
    <input type="range" class="insp-slider" id="slider-on-ms" min="100" max="2000" step="100" value="${onDurationMs}" />
  `;
  inspRows.appendChild(onBlock);

  // 3. OFF FOR Slider
  const offBlock = document.createElement('div');
  offBlock.className = 'insp-control-block';
  offBlock.innerHTML = `
    <div class="insp-control-head">
      <span class="insp-control-label">OFF FOR</span>
      <span class="insp-control-val" id="insp-off-ms">${offDurationMs} ms</span>
    </div>
    <input type="range" class="insp-slider" id="slider-off-ms" min="100" max="2000" step="100" value="${offDurationMs}" />
  `;
  inspRows.appendChild(offBlock);

  // Wire up color swatch clicks
  colorBlock.querySelectorAll('.insp-swatch').forEach(btn => {
    btn.addEventListener('click', () => {
      const cid = (btn as HTMLElement).dataset.colorId;
      const preset = ledColorPresets.find(p => p.id === cid);
      if (!preset) return;
      activeLedColor = preset;
      setLEDColor(led5mm, preset.hex);
      ledGlowMat.color.set(preset.hex);
      if (schematicLedDiode) {
        schematicLedDiode.setAttribute('fill', ledState ? preset.hex : preset.dimHex);
      }
      const nameEl = document.getElementById('insp-led-color-name');
      if (nameEl) nameEl.textContent = preset.name;
      colorBlock.querySelectorAll('.insp-swatch').forEach(s => {
        s.classList.toggle('is-active', (s as HTMLElement).dataset.colorId === preset.id);
      });
    });
  });

  // Wire up ON FOR slider
  const sliderOn = document.getElementById('slider-on-ms') as HTMLInputElement | null;
  syncSliderTrack(sliderOn);
  sliderOn?.addEventListener('input', () => {
    syncSliderTrack(sliderOn);
    onDurationMs = parseInt(sliderOn.value, 10);
    const valEl = document.getElementById('insp-on-ms');
    if (valEl) valEl.textContent = `${onDurationMs} ms`;
    const codeOnEl = document.getElementById('code-on-ms');
    if (codeOnEl) {
      codeOnEl.textContent = String(onDurationMs);
      codeOnEl.classList.add('is-edited');
    }
    if (isRunning && ledState) startSketchLoop();
  });

  // Wire up OFF FOR slider
  const sliderOff = document.getElementById('slider-off-ms') as HTMLInputElement | null;
  syncSliderTrack(sliderOff);
  sliderOff?.addEventListener('input', () => {
    syncSliderTrack(sliderOff);
    offDurationMs = parseInt(sliderOff.value, 10);
    const valEl = document.getElementById('insp-off-ms');
    if (valEl) valEl.textContent = `${offDurationMs} ms`;
    const codeOffEl = document.getElementById('code-off-ms');
    if (codeOffEl) {
      codeOffEl.textContent = String(offDurationMs);
      codeOffEl.classList.add('is-edited');
    }
    if (isRunning && !ledState) startSketchLoop();
  });
}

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
  renderInspectorRowsForKey(selectedKey);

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
  hoverPartCard?.classList.add('hidden');
  updateCallouts();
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

let activePreset: 'uno' | 'workbench' | 'servo' = 'uno';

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
const calloutConfigs: BoardCallout[] = lesson1CalloutConfigs;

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

function renderAnchorDotSvg(x: number, y: number): string {
  return `<g transform="translate(${x}, ${y})">
    <circle r="10" fill="transparent" />
    <circle r="5.6" fill="rgba(26, 163, 161, 0.2)" />
    <circle r="4.0" fill="#e9fbfa" stroke="#00a8ad" stroke-width="2.2" />
  </g>`;
}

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
const lesson2Cards: CircuitCalloutConfig[] = buildLesson2CalloutCards({
  gnd: anchorL2GND,
  pin13: anchorL2Pin13,
  led: anchorL2LED,
  builtin: anchorL2Builtin,
  resistor: anchorL2Resistor
});

const anchorL3D2 = new THREE.Object3D();
anchorL3D2.position.copy(unoD2);
scene.add(anchorL3D2);

const anchorL4A0 = new THREE.Object3D();
anchorL4A0.position.copy(unoA0);
scene.add(anchorL4A0);

const anchorL4D9 = new THREE.Object3D();
anchorL4D9.position.copy(unoD9Pos);
scene.add(anchorL4D9);

const lesson3Cards: CircuitCalloutConfig[] = buildLesson3CalloutCards({
  d2: anchorL3D2,
  led: anchorL2LED,
  btn: pushButton,
  pulldown: pullDownResistor
});

const lesson4Cards: CircuitCalloutConfig[] = buildLesson4CalloutCards({
  d9: anchorL4D9,
  led: anchorL2LED,
  pot: potentiometer,
  a0: anchorL4A0
});

const anchorL5Pins = new THREE.Object3D();
anchorL5Pins.position.copy(unoD10Pos);
scene.add(anchorL5Pins);

const lesson5Cards: CircuitCalloutConfig[] = buildLesson5CalloutCards({
  gnd: anchorL2GND,
  pins: anchorL5Pins,
  rgb: rgbLed,
  resistors: resRgbRed
});

const anchorL6D8 = new THREE.Object3D();
anchorL6D8.position.copy(unoD8Pos);
scene.add(anchorL6D8);

const lesson6Cards: CircuitCalloutConfig[] = buildLesson6CalloutCards({
  gnd: anchorL2GND,
  d8: anchorL6D8,
  buzzer,
  resistor: resBuzzer
});

const anchorL7Gnd = new THREE.Object3D();
anchorL7Gnd.position.copy(unoGnd7Pos);
scene.add(anchorL7Gnd);

const anchorL7_5V = new THREE.Object3D();
anchorL7_5V.position.copy(uno5V7Pos);
scene.add(anchorL7_5V);

const anchorL7D9 = new THREE.Object3D();
anchorL7D9.position.copy(unoD9_7Pos);
scene.add(anchorL7D9);

const lesson7Cards: CircuitCalloutConfig[] = buildLesson7CalloutCards({
  gnd: anchorL7Gnd,
  v5: anchorL7_5V,
  d9: anchorL7D9,
  servo
});

const anchorL8Gnd = new THREE.Object3D();
anchorL8Gnd.position.copy(unoGnd8Pos);
scene.add(anchorL8Gnd);

const anchorL8Trig = new THREE.Object3D();
anchorL8Trig.position.copy(unoD7_8Pos);
scene.add(anchorL8Trig);

const anchorL8Echo = new THREE.Object3D();
anchorL8Echo.position.copy(unoD6_8Pos);
scene.add(anchorL8Echo);

const lesson8Cards: CircuitCalloutConfig[] = buildLesson8CalloutCards({
  vcc: anchorL8Gnd,
  trig: anchorL8Trig,
  echo: anchorL8Echo,
  gnd: anchorL8Gnd,
  sensor: ultrasonicSensor,
  box: targetBox
});

function updateCallouts() {
  let svgContent = '';
  const w = container.clientWidth;
  const h = container.clientHeight;

  if (!breadboardGroup.visible) {
    // ==========================================
    // LESSON 1: MEET THE BOARD (Uno Callout Badges)
    // ==========================================
    // Hide Lesson 2/3/4 elements
    for (const card of [...lesson2Cards, ...lesson3Cards, ...lesson4Cards, ...lesson5Cards, ...lesson6Cards, ...lesson7Cards, ...lesson8Cards]) {
      const el = document.getElementById(card.badgeId);
      if (el) el.style.display = 'none';
    }
    const l3Tags = document.getElementById('l3-tags-layer');
    const l4Tags = document.getElementById('l4-tags-layer');
    const l5Tags = document.getElementById('l5-tags-layer');
    const l6Tags = document.getElementById('l6-tags-layer');
    const l7Tags = document.getElementById('l7-tags-layer');
    const l8Tags = document.getElementById('l8-tags-layer');
    if (l3Tags) l3Tags.style.display = 'none';
    if (l4Tags) l4Tags.style.display = 'none';
    if (l5Tags) l5Tags.style.display = 'none';
    if (l6Tags) l6Tags.style.display = 'none';
    if (l7Tags) l7Tags.style.display = 'none';
    if (l8Tags) l8Tags.style.display = 'none';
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
    const l2TagsLayer = document.getElementById('l2-tags-layer');

    if (calloutsLayer) calloutsLayer.classList.toggle('is-free', !shouldShowLargeCards);
    if (l2TagsLayer) l2TagsLayer.style.display = 'none';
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
            ${renderAnchorDotSvg(pt.x, pt.y)}
          </g>
        `;
      } else {
        if (badgeEl) badgeEl.style.display = 'none';
        // When rotated/zoomed: render clean anchor dot on the board
        svgContent += `
          <g class="leader ${isHot ? 'is-hot' : ''}">
            ${renderAnchorDotSvg(pt.x, pt.y)}
          </g>
        `;
      }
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
    const isInspectorOpen = !!(selectedPart && inspectorCard && inspectorCard.classList.contains('is-on'));
    const isSchematicOpen = !!(schematicCard && schematicCard.classList.contains('is-on'));
    const showL2Cards = isAtHome && !isSchematicOpen && !isInspectorOpen;
    const calloutsLayer = document.getElementById('callouts-layer');
    const tagsLayer = document.getElementById('tags-layer');
    const l2TagsLayer = document.getElementById('l2-tags-layer');
    const l3TagsLayer = document.getElementById('l3-tags-layer');
    const l4TagsLayer = document.getElementById('l4-tags-layer');
    const l5TagsLayer = document.getElementById('l5-tags-layer');
    const l6TagsLayer = document.getElementById('l6-tags-layer');
    const l7TagsLayer = document.getElementById('l7-tags-layer');
    const l8TagsLayer = document.getElementById('l8-tags-layer');
    if (tagsLayer) tagsLayer.style.display = 'none';
    if (l2TagsLayer) {
      l2TagsLayer.style.display = activeLesson === 2 ? 'block' : 'none';
      l2TagsLayer.classList.toggle('is-free', activeLesson === 2 && !showL2Cards);
    }
    if (l3TagsLayer) {
      l3TagsLayer.style.display = activeLesson === 3 ? 'block' : 'none';
      l3TagsLayer.classList.toggle('is-free', activeLesson === 3 && !showL2Cards);
    }
    if (l4TagsLayer) {
      l4TagsLayer.style.display = activeLesson === 4 ? 'block' : 'none';
      l4TagsLayer.classList.toggle('is-free', activeLesson === 4 && !showL2Cards);
    }
    if (l5TagsLayer) {
      l5TagsLayer.style.display = activeLesson === 5 ? 'block' : 'none';
      l5TagsLayer.classList.toggle('is-free', activeLesson === 5 && !showL2Cards);
    }
    if (l6TagsLayer) {
      l6TagsLayer.style.display = activeLesson === 6 ? 'block' : 'none';
      l6TagsLayer.classList.toggle('is-free', activeLesson === 6 && !showL2Cards);
    }
    if (l7TagsLayer) {
      l7TagsLayer.style.display = activeLesson === 7 ? 'block' : 'none';
      l7TagsLayer.classList.toggle('is-free', activeLesson === 7 && !showL2Cards);
    }
    if (l8TagsLayer) {
      l8TagsLayer.style.display = activeLesson === 8 ? 'block' : 'none';
      l8TagsLayer.classList.toggle('is-free', activeLesson === 8 && !showL2Cards);
    }
    if (calloutsLayer) calloutsLayer.classList.toggle('is-free', !showL2Cards);
    calloutsSvg.classList.toggle('is-free', !showL2Cards);

    // Hide cards belonging to inactive lessons
    for (const c of [...lesson2Cards, ...lesson3Cards, ...lesson4Cards, ...lesson5Cards, ...lesson6Cards, ...lesson7Cards, ...lesson8Cards]) {
      const el = document.getElementById(c.badgeId);
      if (el) el.style.display = 'none';
    }

    const activeCards =
      activeLesson === 8
        ? lesson8Cards
        : activeLesson === 7
          ? lesson7Cards
          : activeLesson === 6
            ? lesson6Cards
            : activeLesson === 5
              ? lesson5Cards
              : activeLesson === 4
                ? lesson4Cards
                : activeLesson === 3
                  ? lesson3Cards
                  : lesson2Cards;

    // Position and show active lesson cards with editorial leader lines
    for (const card of activeCards) {
      const cardEl = document.getElementById(card.badgeId);
      const tagEl = document.getElementById(`tag-${card.anchor}`);
      if (!cardEl || !card.anchorObj) continue;

      const pt = projectPoint(card.anchorObj);

      if (tagEl) {
        const isLeftTag = card.anchor === 'l2-gnd' || card.anchor === 'l3-d2' || card.anchor === 'l4-a0' || card.anchor === 'l5-gnd' || card.anchor === 'l6-gnd' || card.anchor === 'l7-gnd';
        const tagOffsetX = card.anchor === 'l4-led'
          ? -12
          : card.anchor === 'l5-resistors'
            ? -26
            : card.anchor === 'l6-resistor'
              ? -36
              : card.anchor === 'l6-buzzer' || card.anchor === 'l7-servo'
                ? 24
                : card.anchor === 'l7-5v'
                  ? -34
                  : (isLeftTag ? -76 : 20);
        const tagOffsetY = card.anchor === 'l4-led'
          ? -44
          : card.anchor === 'l5-resistors' || card.anchor === 'l6-resistor'
            ? 20
            : card.anchor === 'l6-buzzer' || card.anchor === 'l7-servo'
              ? -32
              : card.anchor === 'l7-5v'
                ? 18
                : (card.anchor.includes('led') || card.anchor.includes('pot') || card.anchor.includes('btn') || card.anchor === 'l5-rgb' ? -28 : -16);
        tagEl.style.transform = `translate(${Math.round(pt.x + tagOffsetX)}px, ${Math.round(pt.y + tagOffsetY)}px)`;
      }

      if (card.anchor === 'l4-pot') {
        const readoutEl = document.getElementById('tag-l4-readout');
        if (readoutEl) {
          readoutEl.style.transform = `translate(${Math.round(pt.x - 36)}px, ${Math.round(pt.y - 74)}px)`;
          const span = readoutEl.querySelector('span');
          if (span) span.textContent = `${potValue} → ${Math.floor(potValue / 4)}`;
        }
      }

      if (card.anchor === 'l7-servo') {
        const angleTagEl = document.getElementById('tag-l7-angle');
        if (angleTagEl) {
          angleTagEl.style.transform = `translate(${Math.round(pt.x - 14)}px, ${Math.round(pt.y - 68)}px)`;
          const span = angleTagEl.querySelector('span');
          if (span) span.textContent = `${Math.round(servoAngle)}°`;
        }
      }

      if (card.anchor === 'l8-box') {
        const readoutEl = document.getElementById('tag-l8-readout');
        if (readoutEl) {
          readoutEl.style.transform = `translate(${Math.round(pt.x - 36)}px, ${Math.round(pt.y - 72)}px)`;
        }
      }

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
              ${renderAnchorDotSvg(pt.x, pt.y)}
            </g>
          `;
        }
      } else {
        cardEl.style.display = 'none';
        svgContent += `
          <g class="leader">
            ${renderAnchorDotSvg(pt.x, pt.y)}
          </g>
        `;
      }
    }

    // Position and show floating wire pills riding on the curved jumper wires (only when Current Flow is enabled)
    const pD13 = document.getElementById('pill-wire-d13');
    if (pD13) {
      const wireAnchor =
        activeLesson === 8
          ? anchorWireUsTrig
          : activeLesson === 7
            ? anchorWireServoD9
            : activeLesson === 6
              ? anchorWireBuzzerD8
              : activeLesson === 4
                ? anchorWireD9
                : anchorWireD13;
      if (showCurrentFlow && activeLesson !== 5 && wireAnchor) {
        pD13.style.display = 'flex';
        const ptD13 = projectPoint(wireAnchor);
        pD13.style.left = `${ptD13.x}px`;
        pD13.style.top = `${ptD13.y}px`;
        const txt = pD13.querySelector('.pill-text') || pD13.querySelector('span:last-child');
        if (txt) {
          txt.textContent =
            activeLesson === 8
              ? (usNoObject ? 'TRIG · OOR' : `TRIG · ${usDistanceCm} cm`)
              : activeLesson === 7
                ? `D9 · ${Math.round(servoAngle)}°`
                : activeLesson === 6
                  ? (buzzerToneActive ? `TONE ${buzzerFreqHz} Hz` : 'OFF')
                  : activeLesson === 4
                    ? `PWM ${Math.round((potValue / 1023) * 100)}%`
                    : ledState
                      ? 'HIGH'
                      : 'LOW';
        }
      } else {
        pD13.style.display = 'none';
      }
    }

    const pGnd = document.getElementById('pill-wire-gnd');
    if (pGnd) {
      const gndAnchor =
        activeLesson === 8
          ? anchorWireUsGnd
          : activeLesson === 7
            ? anchorWireServoGnd
            : activeLesson === 6
              ? anchorWireBuzzerGnd
              : anchorWireGnd;
      if (showCurrentFlow && activeLesson !== 5 && gndAnchor) {
        pGnd.style.display = 'flex';
        const ptGnd = projectPoint(gndAnchor);
        pGnd.style.left = `${ptGnd.x}px`;
        pGnd.style.top = `${ptGnd.y}px`;
      } else {
        pGnd.style.display = 'none';
      }
    }
  }

  // Dynamic Inspector Leader Line to Selected Part (shared across all lessons)
  if (selectedPart && inspectorCard && inspectorCard.classList.contains('is-on')) {
    const pt = projectPoint(selectedPart);
    const schematicIsOpen = !!(schematicCard && schematicCard.classList.contains('is-on'));
    if (schematicIsOpen) {
      inspectorCard.style.left = 'auto';
      inspectorCard.style.right = '16px';
      inspectorCard.style.top = '16px';
    } else {
      inspectorCard.style.left = '16px';
      inspectorCard.style.right = 'auto';
      inspectorCard.style.top = '16px';
    }

    const cardRect = inspectorCard.getBoundingClientRect();
    const containerRect = container.getBoundingClientRect();
    const cardLeft = cardRect.left - containerRect.left;
    const cardRight = cardRect.right - containerRect.left;
    const cardY = cardRect.top - containerRect.top + cardRect.height / 2;
    const exitX = schematicIsOpen ? cardRight - 50 : cardLeft + 50;
    const exitY = cardRect.bottom - containerRect.top;

    const pathD = schematicIsOpen
      ? ((pt.y > exitY + 8 && pt.x > cardLeft - 30)
        ? `M ${exitX} ${exitY} L ${exitX} ${Math.min(pt.y - 4, exitY + 22)} L ${pt.x} ${pt.y}`
        : `M ${cardLeft} ${cardY} L ${cardLeft - 22} ${cardY} L ${pt.x} ${pt.y}`)
      : ((pt.y > exitY + 8 && pt.x < cardRight + 30)
        ? `M ${exitX} ${exitY} L ${exitX} ${Math.min(pt.y - 4, exitY + 22)} L ${pt.x} ${pt.y}`
        : `M ${cardRight} ${cardY} L ${cardRight + 22} ${cardY} L ${pt.x} ${pt.y}`);

    svgContent += `
      <g class="insp-leader is-on">
        <path d="${pathD}" />
        <circle cx="${pt.x}" cy="${pt.y}" r="4.6" class="dot-end" />
      </g>
    `;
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
let isDraggingPot = false;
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
    // Generous screen-space proximity hit check for small breadboard parts (LED & Resistor)
    // so clicking slightly near them never accidentally selects the underlying breadboard
    const smallParts = lesson8Group.visible
      ? [{ obj: ultrasonicSensor, radius: 34 }, { obj: targetBox, radius: 34 }]
      : lesson7Group.visible
        ? [{ obj: servo, radius: 34 }]
      : lesson6Group.visible
        ? [
          { obj: buzzer, radius: 24 },
          { obj: resBuzzer, radius: 24 }
        ]
        : lesson5Group.visible
          ? [
            { obj: rgbLed, radius: 24 },
            { obj: resRgbRed, radius: 22 }
          ]
          : lesson3Group.visible
            ? [
              { obj: led5mm, radius: 22 },
              { obj: resistor, radius: 20 },
              { obj: pullDownResistor, radius: 24 }
            ]
            : [
              { obj: led5mm, radius: 22 },
              { obj: resistor, radius: 20 }
            ];
    let closestSmall: THREE.Object3D | null = null;
    let closestDist = Infinity;
    for (const sp of smallParts) {
      const pt = projectPoint(sp.obj);
      const d = Math.hypot(lastPointerStagePos.x - pt.x, lastPointerStagePos.y - pt.y);
      if (d <= sp.radius && d < closestDist) {
        closestDist = d;
        closestSmall = sp.obj;
      }
    }

    const interactiveTargets = lesson8Group.visible
      ? [ultrasonicSensor, targetBox, wireUsVcc, wireUsTrig, wireUsEcho, wireUsGnd]
      : lesson7Group.visible
        ? [servo, servoLead, wireServoGnd, wireServo5V, wireServoD9]
      : lesson6Group.visible
        ? [buzzer, resBuzzer, wireBuzzerD8, wireBuzzerGnd, breadboard]
        : lesson5Group.visible
          ? [rgbLed, resRgbRed, resRgbGreen, resRgbBlue, wireRgbRed, wireRgbGreen, wireRgbBlue, wireRgbGnd, breadboard]
          : lesson4Group.visible
            ? [potentiometer, wirePot5V, wirePotA0, wirePotGnd, wireD9, led5mm, resistor, wireGnd, breadboard]
            : lesson3Group.visible
              ? [pushButton, pullDownResistor, wire5V, wireD2, led5mm, resistor, wireD13, wireGnd, breadboard]
              : [led5mm, resistor, wireD13, wireGnd, breadboard];
    let matchedObj: THREE.Object3D | null = null;

    for (const obj of interactiveTargets) {
      if (obj === breadboard && closestSmall) {
        matchedObj = closestSmall;
        break;
      }
      if (raycaster.intersectObject(obj, true).length > 0) {
        matchedObj = obj;
        break;
      }
    }

    if (!matchedObj && closestSmall) {
      matchedObj = closestSmall;
    }

    if (matchedObj) {
      currentlyHoveredPart = matchedObj;
      matchedObj.userData.targetLift = matchedObj.userData.liftAmount ?? 4.5;
      if (!isDragging) container.style.cursor = 'pointer';
      const info = matchedObj.userData.part || { name: 'COMPONENT', desc: '' };
      if (hoverPartTitle) hoverPartTitle.textContent = info.name;
      if (hoverPartDesc) hoverPartDesc.textContent = info.desc;
      if (hoverPartCard) {
        if (matchedObj === selectedPart) {
          hoverPartCard.classList.add('hidden');
        } else {
          hoverPartCard.classList.remove('hidden');
          positionHoverCard(matchedObj);
        }
      }
      partTooltip.classList.add('hidden');
      return false;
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
  stopBuzzerCycle();
  stopServoSweep();
  stopUltrasonicLoop();
  stopUltrasonicLoop();
  if (activeLesson === 7) {
    resetServoToZero();
  }
  if (activeLesson === 8) {
    usNoObject = false;
    setUltrasonicDistance(50);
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
      if (activeLesson === 7) {
        startServoSweep(true);
      } else if (activeLesson === 8) {
        startUltrasonicLoop();
      } else {
        startSketchLoop();
      }
    } else {
      setLedState(false);
      wireD9Flow.setFlowing(false);
      stopBuzzerCycle();
      stopServoSweep();
      stopUltrasonicLoop();
      if (activeLesson === 4) setPotentiometerValue(potValue);
      if (activeLesson === 5) setRgbMixedColor(rgbColor.r, rgbColor.g, rgbColor.b);
    }
  }, 750);
}

// Pointer Events for Interaction, Orbiting & Panning
let pointerDownPos = { x: 0, y: 0 };
let pointerDownTime = 0;

container.addEventListener('contextmenu', (e) => e.preventDefault());

container.addEventListener('pointerdown', (e) => {
  const targetEl = e.target as HTMLElement | null;
  if (targetEl && targetEl.closest('#inspector-card, #schematic-card, .camera-toolbar, .callout-card, .tag, .minimap-card')) {
    return;
  }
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

  if (lesson3Group.visible && raycaster.intersectObject(pushButton, true).length > 0) {
    setPushButtonPressed(true);
    sound.playButtonPress();
    isDragging = false;
    return;
  }

  if (lesson4Group.visible && raycaster.intersectObject(potentiometer, true).length > 0) {
    isDraggingPot = true;
    isDragging = false;
    container.style.cursor = 'ew-resize';
    prevPointer = { x: e.clientX, y: e.clientY };
    return;
  }

  if (lesson8Group.visible && targetBox.visible && raycaster.intersectObject(targetBox, true).length > 0) {
    draggingTargetBox = true;
    isDragging = false;
    isPanning = false;
    container.style.cursor = 'grabbing';
    prevPointer = { x: e.clientX, y: e.clientY };
    return;
  }

  if (e.button === 2 || e.button === 1 || e.altKey || e.shiftKey) {
    isPanning = true;
    container.style.cursor = 'grabbing';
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

  if (isDraggingPot) {
    setPotentiometerValue(potValue + dx * 4);
    return;
  }

  if (draggingTargetBox) {
    const floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 4.0);
    const hitPoint = new THREE.Vector3();
    if (raycaster.ray.intersectPlane(floorPlane, hitPoint)) {
      setUltrasonicDistance(boxXToCm(hitPoint.x));
    }
    return;
  }

  if (isPanning) {
    const panFactor = 0.16 / cameraView.zoom;
    const forward = new THREE.Vector3();
    camera.getWorldDirection(forward);
    forward.y = 0;
    if (forward.lengthSq() > 1e-6) forward.normalize();
    const right = new THREE.Vector3().crossVectors(forward, new THREE.Vector3(0, 1, 0)).normalize();
    cameraView.target.addScaledVector(right, -dx * panFactor);
    cameraView.target.addScaledVector(forward, dy * panFactor);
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
  if (isPushButtonDown) {
    setPushButtonPressed(false);
  }
  isDragging = false;
  isPanning = false;
  isDraggingPot = false;
  draggingTargetBox = false;
  container.style.cursor = '';
});

window.addEventListener('pointercancel', () => {
  if (isPushButtonDown) setPushButtonPressed(false);
  if (isResetPressed && resetCapMesh) {
    resetCapMesh.position.y = 2.75;
  }
  isResetPressed = false;
  isDragging = false;
  isPanning = false;
  isDraggingPot = false;
  draggingTargetBox = false;
  container.style.cursor = '';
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
const schematicSvgL3 = document.getElementById('schematic-svg-l3');
const schematicL3LedDiode = document.getElementById('schematic-l3-led-diode');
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
  if (schematicSub) {
    schematicSub.textContent =
      activeLesson === 8
        ? 'MEASURE DISTANCE'
        : activeLesson === 7
          ? 'SWEEP A SERVO'
          : activeLesson === 6
            ? 'MAKE A SOUND'
            : activeLesson === 5
              ? 'MIX COLOURS'
              : activeLesson === 4
                ? 'TURN A KNOB'
                : activeLesson === 3
                  ? 'PUSH A BUTTON'
                  : activeLesson === 2
                    ? 'BLINK AN LED'
                    : 'MEET THE BOARD';
  }
  if (schematicSvgL1) schematicSvgL1.style.display = activeLesson === 1 ? 'block' : 'none';
  if (schematicSvgL2) schematicSvgL2.style.display = activeLesson === 2 ? 'block' : 'none';
  if (schematicSvgL3) schematicSvgL3.style.display = activeLesson === 3 ? 'block' : 'none';
  const schematicSvgL4 = document.getElementById('schematic-svg-l4');
  if (schematicSvgL4) schematicSvgL4.style.display = activeLesson === 4 ? 'block' : 'none';
  const schematicSvgL5 = document.getElementById('schematic-svg-l5');
  if (schematicSvgL5) schematicSvgL5.style.display = activeLesson === 5 ? 'block' : 'none';
  const schematicSvgL6 = document.getElementById('schematic-svg-l6');
  if (schematicSvgL6) schematicSvgL6.style.display = activeLesson === 6 ? 'block' : 'none';
  const schematicSvgL7 = document.getElementById('schematic-svg-l7');
  if (schematicSvgL7) schematicSvgL7.style.display = activeLesson === 7 ? 'block' : 'none';
  const schematicSvgL8 = document.getElementById('schematic-svg-l8');
  if (schematicSvgL8) schematicSvgL8.style.display = activeLesson === 8 ? 'block' : 'none';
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
  if (activeLesson === 8) {
    syncUltrasonicWiresFlow();
  } else if (activeLesson === 7) {
    syncServoWiresFlow();
  } else if (activeLesson === 6) {
    wireBuzzerD8Flow.setFlowing(showCurrentFlow && buzzerToneActive);
    wireBuzzerGndFlow.setFlowing(showCurrentFlow && buzzerToneActive);
  } else if (activeLesson === 5) {
    setRgbMixedColor(rgbColor.r, rgbColor.g, rgbColor.b);
  } else if (activeLesson === 4) {
    setPotentiometerValue(potValue);
  } else {
    wireD13Flow.setFlowing(showCurrentFlow && ledState);
    wireGndFlow.setFlowing(showCurrentFlow && ledState);
    wire5VFlow.setFlowing(showCurrentFlow && activeLesson === 3 && isPushButtonDown);
    wireD2Flow.setFlowing(showCurrentFlow && activeLesson === 3 && isPushButtonDown);
    wirePot5VFlow.setFlowing(false);
    wirePotGndFlow.setFlowing(false);
    wirePotA0Flow.setFlowing(false);
    wireD9Flow.setFlowing(false);
    wireRgbRedFlow.setFlowing(false);
    wireRgbGreenFlow.setFlowing(false);
    wireRgbBlueFlow.setFlowing(false);
    wireRgbGndFlow.setFlowing(false);
    wireBuzzerD8Flow.setFlowing(false);
    wireBuzzerGndFlow.setFlowing(false);
    wireServoGndFlow.setFlowing(false);
    wireServo5VFlow.setFlowing(false);
    wireServoD9Flow.setFlowing(false);
    wireUsVccFlow.setFlowing(false);
    wireUsTrigFlow.setFlowing(false);
    wireUsEchoFlow.setFlowing(false);
    wireUsGndFlow.setFlowing(false);
  }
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
  activePreset = activeLesson === 1 ? 'uno' : 'workbench';
  const preset = cameraPresets[activePreset];
  animateCameraTo({
    target: preset.target,
    zoom: getPresetZoom(activePreset),
    azimuth: preset.azimuth,
    elevation: preset.elevation
  }, 700);
});

// Wire up Lesson 2 compact tag badges for component selection
document.querySelectorAll('#l2-tags-layer .tag').forEach(tag => {
  const l2Key = tag.getAttribute('data-l2-key');
  if (!l2Key) return;
  tag.addEventListener('click', (e) => {
    e.stopPropagation();
    if (l2Key === 'l2-led') selectPart(led5mm, 'led5mm');
    else if (l2Key === 'l2-resistor') selectPart(resistor, 'resistor');
    else if (l2Key === 'l2-builtin') selectPart(anchorL2Builtin, 'L');
    else if (l2Key === 'l2-pin13') selectPart(anchorL2Pin13, 'digital');
    else if (l2Key === 'l2-gnd') selectPart(anchorL2GND, 'power');
  });
});

document.querySelectorAll('#l3-tags-layer .tag').forEach(tag => {
  tag.addEventListener('click', (e) => {
    e.stopPropagation();
    const k = (tag as HTMLElement).dataset.l3Key;
    if (k === 'l3-btn') selectPart(pushButton, 'pushButton');
    else if (k === 'l3-pulldown') selectPart(pullDownResistor, 'pullDownResistor');
    else if (k === 'l3-d2') selectPart(wireD2, 'wireD2');
    else if (k === 'l3-led') selectPart(led5mm, 'led5mm');
  });
});

document.querySelectorAll('#l4-tags-layer .tag').forEach(tag => {
  tag.addEventListener('click', (e) => {
    e.stopPropagation();
    const k = (tag as HTMLElement).dataset.l4Key;
    if (k === 'l4-pot') selectPart(potentiometer, 'potentiometer');
    else if (k === 'l4-led') selectPart(led5mm, 'led5mm');
    else if (k === 'l4-a0') selectPart(wirePotA0, 'wirePotA0');
    else if (k === 'l4-d9') selectPart(wireD13, 'wireD13');
  });
});

document.querySelectorAll('#l5-tags-layer .tag').forEach(tag => {
  tag.addEventListener('click', (e) => {
    e.stopPropagation();
    const k = (tag as HTMLElement).dataset.l5Key;
    if (k === 'l5-rgb') selectPart(rgbLed, 'rgbLed');
    else if (k === 'l5-resistors') selectPart(resRgbRed, 'resRgbRed');
    else if (k === 'l5-pins') selectPart(wireRgbGreen, 'wireRgbGreen');
    else if (k === 'l5-gnd') selectPart(wireRgbGnd, 'wireRgbGnd');
  });
});

document.querySelectorAll('#l6-tags-layer .tag').forEach(tag => {
  tag.addEventListener('click', (e) => {
    e.stopPropagation();
    const k = (tag as HTMLElement).dataset.l6Key;
    if (k === 'l6-buzzer') selectPart(buzzer, 'buzzer');
    else if (k === 'l6-resistor') selectPart(resBuzzer, 'resBuzzer');
    else if (k === 'l6-d8') selectPart(wireBuzzerD8, 'wireBuzzerD8');
    else if (k === 'l6-gnd') selectPart(wireBuzzerGnd, 'wireBuzzerGnd');
  });
});

document.querySelectorAll('#l7-tags-layer .tag').forEach(tag => {
  tag.addEventListener('click', (e) => {
    e.stopPropagation();
    const k = (tag as HTMLElement).dataset.l7Key;
    if (k === 'l7-servo') selectPart(servo, 'servo');
    else if (k === 'l7-gnd') selectPart(wireServoGnd, 'wireServoGnd');
    else if (k === 'l7-5v') selectPart(wireServo5V, 'wireServo5V');
    else if (k === 'l7-d9') selectPart(wireServoD9, 'wireServoD9');
  });
});

document.querySelectorAll('#l8-tags-layer .tag').forEach(tag => {
  tag.addEventListener('click', (e) => {
    e.stopPropagation();
    const k = (tag as HTMLElement).dataset.l8Key;
    if (k === 'l8-sensor') selectPart(ultrasonicSensor, 'ultrasonic');
    else if (k === 'l8-box') selectPart(targetBox, 'targetBox');
    else if (k === 'l8-gnd') selectPart(wireUsVcc, 'wireUsVcc');
    else if (k === 'l8-trig') selectPart(wireUsTrig, 'wireUsTrig');
    else if (k === 'l8-echo') selectPart(wireUsEcho, 'wireUsEcho');
  });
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
let lineHigh = document.getElementById('line-high');
let lineLow = document.getElementById('line-low');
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
  // 2. External 5mm Breadboard LED & Surface Glow (brightness scaled by active resistor)
  setLEDState(led5mm, state, activeResistor.ledIntensity);
  ledSurfaceGlow.visible = state;
  ledSurfaceGlow.material.opacity = state ? activeResistor.glowOpacity : 0.0;

  // 3. Electrical Current Flow in Wires (respecting Current Flow toggle)
  wireD13Flow.setFlowing(showCurrentFlow && state);
  wireGndFlow.setFlowing(showCurrentFlow && state);

  // Sync Schematic LED Diode, Pin State Label, and Animated Wire Current (Lesson 1 & 2)
  if (schematicLedDiode) {
    schematicLedDiode.setAttribute('fill', state ? activeLedColor.hex : activeLedColor.dimHex);
  }
  if (schematicLedRays) {
    schematicLedRays.setAttribute('opacity', state ? '1' : '0.28');
  }
  if (schematicL3LedDiode) {
    schematicL3LedDiode.setAttribute('fill', state ? activeLedColor.hex : activeLedColor.dimHex);
  }
  const l3D2 = document.getElementById('schematic-l3-d2-state');
  const l3D13 = document.getElementById('schematic-l3-d13-state');
  if (l3D2) {
    l3D2.textContent = state ? 'HIGH' : 'LOW';
    l3D2.setAttribute('fill', state ? '#d64527' : '#8c8577');
  }
  if (l3D13) {
    l3D13.textContent = state ? 'HIGH' : 'LOW';
    l3D13.setAttribute('fill', state ? '#d64527' : '#8c8577');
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
  if (blinkInterval) clearTimeout(blinkInterval);
  if (activeLesson === 3 || activeLesson === 4 || activeLesson === 5 || activeLesson === 6 || activeLesson === 7 || activeLesson === 8) return;
  const waitMs = ledState ? onDurationMs : offDurationMs;
  blinkInterval = window.setTimeout(() => {
    if (!isRunning || activeLesson === 3 || activeLesson === 4 || activeLesson === 5 || activeLesson === 6 || activeLesson === 7 || activeLesson === 8) return;
    setLedState(!ledState);
    startSketchLoop();
  }, waitMs);
}

function stopSketch() {
  isRunning = false;
  btnRunSketch.classList.remove('running');
  btnRunSketch.innerHTML = '<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><polygon points="5 3 19 12 5 21 5 3"></polygon></svg>';
  btnRunSketch.title = 'Run Sketch';
  if (blinkInterval) clearTimeout(blinkInterval);
  blinkInterval = null;
  if (serialMonitor) serialMonitor.style.display = 'none';
  setLedState(false);
  wireD9Flow.setFlowing(false);
  stopBuzzerCycle();
  stopServoSweep();
  stopUltrasonicLoop();
  if (activeLesson === 4) setPotentiometerValue(potValue);
  if (activeLesson === 5) setRgbMixedColor(rgbColor.r, rgbColor.g, rgbColor.b);
  lineHigh?.classList.remove('line-highlight');
  lineLow?.classList.remove('line-highlight');
  syncInspRunButton();
}

btnRunSketch.addEventListener('click', () => {
  sound.unlockFromUserClick();
  if (!isRunning) {
    isRunning = true;
    btnRunSketch.classList.add('running');
    btnRunSketch.innerHTML = '<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><rect x="6" y="6" width="12" height="12" rx="1.5"></rect></svg>';
    btnRunSketch.title = 'Stop Sketch';
    serialHiddenByUser = false;
    if (serialMonitor) serialMonitor.style.display = 'block';
    if (serialLog) serialLog.innerHTML = '';
    if (activeLesson === 3) {
      setLedState(isPushButtonDown);
      appendSerialLine('READY: Click & hold the red 3D push button');
    } else if (activeLesson === 4) {
      setPotentiometerValue(potValue);
      appendSerialLine(`POT = ${potValue} (PWM ${Math.floor(potValue / 4)})`);
    } else if (activeLesson === 5) {
      setRgbMixedColor(rgbColor.r, rgbColor.g, rgbColor.b);
      appendSerialLine(`RGB = (${rgbColor.r}, ${rgbColor.g}, ${rgbColor.b})`);
    } else if (activeLesson === 6) {
      startBuzzerCycle();
    } else if (activeLesson === 7) {
      startServoSweep(false);
    } else if (activeLesson === 8) {
      startUltrasonicLoop();
    } else {
      setLedState(true);
      startSketchLoop();
    }
    syncInspRunButton();
  } else {
    stopSketch();
  }
});

// 12. Lesson Carousel Interaction & Choreographed Transition
const lessonBtn1 = document.getElementById('lesson-btn-1');
const lessonBtn2 = document.getElementById('lesson-btn-2');
const lessonBtn3 = document.getElementById('lesson-btn-3');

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
  resistorSwapAnim = null;
  resistor.position.copy(bbCol12b);
  resistor.scale.setScalar(1.0);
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
  selectPart(null);
  currentlyHoveredPart = null;
  hoverPartCard?.classList.add('hidden');
  activeLesson = 1;
  document.querySelectorAll('.lesson-card').forEach(c => c.classList.remove('active'));
  lessonBtn1.classList.add('active');
  wireD13.visible = true;
  lesson2Anim = null;
  lessonAttachAnim = null;
  activePreset = 'uno';
  resetLesson2RestState();
  lesson3Group.visible = false;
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
  const mL3 = document.getElementById('minimap-l3');
  if (mL3) mL3.style.display = 'none';
  const mL4 = document.getElementById('minimap-l4');
  if (mL4) mL4.style.display = 'none';
  const mL5 = document.getElementById('minimap-l5');
  if (mL5) mL5.style.display = 'none';
  const mL6 = document.getElementById('minimap-l6');
  if (mL6) mL6.style.display = 'none';
  const mL7 = document.getElementById('minimap-l7');
  if (mL7) mL7.style.display = 'none';
  lesson4Group.visible = false;
  lesson5Group.visible = false;
  lesson6Group.visible = false;
  lesson7Group.visible = false;
  stopBuzzerCycle();
  stopServoSweep();
  stopUltrasonicLoop();
  syncSchematicContent();
  syncSidebarForLesson(1);
});

lessonBtn2?.addEventListener('click', () => {
  if (isRunning) stopSketch();
  selectPart(null);
  currentlyHoveredPart = null;
  hoverPartCard?.classList.add('hidden');
  activeLesson = 2;
  document.querySelectorAll('.lesson-card').forEach(c => c.classList.remove('active'));
  lessonBtn2.classList.add('active');
  wireD13.visible = true;
  activePreset = 'workbench';
  lesson3Group.visible = false;
  breadboardGroup.visible = true;

  // Prepare choreographed Lesson 2 build-in sequence
  breadboard.position.set(88, 14, -50);
  breadboard.scale.setScalar(0.86);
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
  lessonAttachAnim = null;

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
  const mL3 = document.getElementById('minimap-l3');
  if (mL3) mL3.style.display = 'none';
  const mL4 = document.getElementById('minimap-l4');
  if (mL4) mL4.style.display = 'none';
  const mL5 = document.getElementById('minimap-l5');
  if (mL5) mL5.style.display = 'none';
  const mL6 = document.getElementById('minimap-l6');
  if (mL6) mL6.style.display = 'none';
  const mL7 = document.getElementById('minimap-l7');
  if (mL7) mL7.style.display = 'none';
  lesson4Group.visible = false;
  lesson5Group.visible = false;
  lesson6Group.visible = false;
  lesson7Group.visible = false;
  stopBuzzerCycle();
  stopServoSweep();
  stopUltrasonicLoop();
  syncSchematicContent();
  syncSidebarForLesson(2);
});

lessonBtn3?.addEventListener('click', () => {
  if (isRunning) stopSketch();
  selectPart(null);
  currentlyHoveredPart = null;
  hoverPartCard?.classList.add('hidden');
  activeLesson = 3;
  document.querySelectorAll('.lesson-card').forEach(c => c.classList.remove('active'));
  lessonBtn3.classList.add('active');
  wireD13.visible = true;
  lesson2Anim = null;
  lessonAttachAnim = { lesson: 3, startTime: performance.now() };
  breadboard.position.set(88, 14, -50);
  breadboard.scale.setScalar(0.86);
  resistor.visible = false;
  led5mm.visible = false;
  wireD13.visible = false;
  wireGnd.visible = false;
  pushButton.visible = false;
  pullDownResistor.visible = false;
  wire5V.visible = false;
  wireD2.visible = false;
  setWireDrawProgress(wireD13, 0);
  setWireDrawProgress(wireGnd, 0);
  setWireDrawProgress(wire5V, 0);
  setWireDrawProgress(wireD2, 0);
  document.querySelectorAll('.l3-card').forEach(c => c.classList.add('l2-hidden'));
  activePreset = 'workbench';
  resetLesson2RestState();
  breadboardGroup.visible = true;
  lesson3Group.visible = true;
  setPushButtonPressed(false);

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
  }, 750);
  const bEl = document.getElementById('badge-breadboard');
  if (bEl) bEl.style.display = 'flex';
  const mBb = document.getElementById('minimap-bb');
  if (mBb) mBb.style.display = 'block';
  const mL3 = document.getElementById('minimap-l3');
  if (mL3) mL3.style.display = 'block';
  const mL4 = document.getElementById('minimap-l4');
  if (mL4) mL4.style.display = 'none';
  const mL5 = document.getElementById('minimap-l5');
  if (mL5) mL5.style.display = 'none';
  const mL6 = document.getElementById('minimap-l6');
  if (mL6) mL6.style.display = 'none';
  const mL7 = document.getElementById('minimap-l7');
  if (mL7) mL7.style.display = 'none';
  lesson4Group.visible = false;
  lesson5Group.visible = false;
  lesson6Group.visible = false;
  lesson7Group.visible = false;
  stopBuzzerCycle();
  stopServoSweep();
  stopUltrasonicLoop();
  syncSchematicContent();
  syncSidebarForLesson(3);
});

document.getElementById('lesson-btn-4')?.addEventListener('click', () => {
  if (activeLesson === 4) return;
  if (isRunning) stopSketch();
  activeLesson = 4;
  activePreset = 'workbench';
  document.querySelectorAll('.lesson-card').forEach(c => c.classList.remove('active'));
  document.getElementById('lesson-btn-4')?.classList.add('active');
  selectPart(null);
  breadboardGroup.visible = true;
  breadboard.visible = true;
  lesson3Group.visible = false;
  lesson4Group.visible = true;
  wireD13.visible = false;
  lesson2Anim = null;
  lessonAttachAnim = { lesson: 4, startTime: performance.now() };
  breadboard.position.set(88, 14, -50);
  breadboard.scale.setScalar(0.86);
  resistor.visible = false;
  led5mm.visible = false;
  wireGnd.visible = false;
  potentiometer.visible = false;
  wirePot5V.visible = false;
  wirePotA0.visible = false;
  wirePotGnd.visible = false;
  wireD9.visible = false;
  setWireDrawProgress(wireGnd, 0);
  setWireDrawProgress(wirePot5V, 0);
  setWireDrawProgress(wirePotA0, 0);
  setWireDrawProgress(wirePotGnd, 0);
  setWireDrawProgress(wireD9, 0);
  document.querySelectorAll('.l4-card').forEach(c => c.classList.add('l2-hidden'));
  isPushButtonDown = false;
  if (blinkInterval) { clearTimeout(blinkInterval); blinkInterval = null; }
  if (wirePotA0Flow) wirePotA0Flow.setFlowing(showCurrentFlow && potValue > 10);
  setPotentiometerValue(potValue);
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
  }, 750);
  const bEl = document.getElementById('badge-breadboard');
  if (bEl) bEl.style.display = 'flex';
  const mBb = document.getElementById('minimap-bb');
  if (mBb) mBb.style.display = 'block';
  const mL3 = document.getElementById('minimap-l3');
  if (mL3) mL3.style.display = 'none';
  const mL4 = document.getElementById('minimap-l4');
  if (mL4) mL4.style.display = 'block';
  const mL5 = document.getElementById('minimap-l5');
  if (mL5) mL5.style.display = 'none';
  const mL6 = document.getElementById('minimap-l6');
  if (mL6) mL6.style.display = 'none';
  const mL7 = document.getElementById('minimap-l7');
  if (mL7) mL7.style.display = 'none';
  lesson5Group.visible = false;
  lesson6Group.visible = false;
  lesson7Group.visible = false;
  stopBuzzerCycle();
  stopServoSweep();
  stopUltrasonicLoop();
  syncSchematicContent();
  syncSidebarForLesson(4);
});

document.getElementById('lesson-btn-5')?.addEventListener('click', () => {
  if (activeLesson === 5) return;
  if (isRunning) stopSketch();
  activeLesson = 5;
  activePreset = 'workbench';
  document.querySelectorAll('.lesson-card').forEach(c => c.classList.remove('active'));
  document.getElementById('lesson-btn-5')?.classList.add('active');
  selectPart(null);
  breadboardGroup.visible = true;
  breadboard.visible = true;
  lesson3Group.visible = false;
  lesson4Group.visible = false;
  lesson5Group.visible = true;
  resistor.visible = false;
  led5mm.visible = false;
  wireD13.visible = false;
  wireGnd.visible = false;
  isPushButtonDown = false;
  if (blinkInterval) { clearTimeout(blinkInterval); blinkInterval = null; }
  lesson2Anim = null;
  lessonAttachAnim = { lesson: 5, startTime: performance.now() };
  breadboard.position.set(88, 14, -50);
  breadboard.scale.setScalar(0.86);
  rgbLed.visible = false;
  resRgbRed.visible = false;
  resRgbGreen.visible = false;
  resRgbBlue.visible = false;
  wireRgbRed.visible = false;
  wireRgbGreen.visible = false;
  wireRgbBlue.visible = false;
  wireRgbGnd.visible = false;
  setWireDrawProgress(wireRgbRed, 0);
  setWireDrawProgress(wireRgbGreen, 0);
  setWireDrawProgress(wireRgbBlue, 0);
  setWireDrawProgress(wireRgbGnd, 0);
  document.querySelectorAll('.l5-card').forEach(c => c.classList.add('l2-hidden'));
  setRgbMixedColor(rgbColor.r, rgbColor.g, rgbColor.b);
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
  }, 750);
  const bEl = document.getElementById('badge-breadboard');
  if (bEl) bEl.style.display = 'flex';
  const mBb = document.getElementById('minimap-bb');
  if (mBb) mBb.style.display = 'block';
  const mL3 = document.getElementById('minimap-l3');
  if (mL3) mL3.style.display = 'none';
  const mL4 = document.getElementById('minimap-l4');
  if (mL4) mL4.style.display = 'none';
  const mL5 = document.getElementById('minimap-l5');
  if (mL5) mL5.style.display = 'block';
  const mL6 = document.getElementById('minimap-l6');
  if (mL6) mL6.style.display = 'none';
  const mL7 = document.getElementById('minimap-l7');
  if (mL7) mL7.style.display = 'none';
  lesson6Group.visible = false;
  lesson7Group.visible = false;
  stopBuzzerCycle();
  stopServoSweep();
  stopUltrasonicLoop();
  syncSchematicContent();
  syncSidebarForLesson(5);
});

document.getElementById('lesson-btn-6')?.addEventListener('click', () => {
  if (activeLesson === 6) return;
  if (isRunning) stopSketch();
  stopBuzzerCycle();
  activeLesson = 6;
  activePreset = 'workbench';
  document.querySelectorAll('.lesson-card').forEach(c => c.classList.remove('active'));
  document.getElementById('lesson-btn-6')?.classList.add('active');
  selectPart(null);
  breadboardGroup.visible = true;
  breadboard.visible = true;
  lesson3Group.visible = false;
  lesson4Group.visible = false;
  lesson5Group.visible = false;
  lesson6Group.visible = true;
  resistor.visible = false;
  led5mm.visible = false;
  wireD13.visible = false;
  wireGnd.visible = false;
  isPushButtonDown = false;
  if (blinkInterval) { clearTimeout(blinkInterval); blinkInterval = null; }
  lesson2Anim = null;
  lessonAttachAnim = { lesson: 6, startTime: performance.now() };
  breadboard.position.set(88, 14, -50);
  breadboard.scale.setScalar(0.86);
  buzzer.visible = false;
  resBuzzer.visible = false;
  wireBuzzerD8.visible = false;
  wireBuzzerGnd.visible = false;
  setWireDrawProgress(wireBuzzerD8, 0);
  setWireDrawProgress(wireBuzzerGnd, 0);
  document.querySelectorAll('.l6-card').forEach(c => c.classList.add('l2-hidden'));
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
  }, 750);
  const bEl = document.getElementById('badge-breadboard');
  if (bEl) bEl.style.display = 'flex';
  const mBb = document.getElementById('minimap-bb');
  if (mBb) mBb.style.display = 'block';
  const mL3 = document.getElementById('minimap-l3');
  if (mL3) mL3.style.display = 'none';
  const mL4 = document.getElementById('minimap-l4');
  if (mL4) mL4.style.display = 'none';
  const mL5 = document.getElementById('minimap-l5');
  if (mL5) mL5.style.display = 'none';
  const mL6 = document.getElementById('minimap-l6');
  if (mL6) mL6.style.display = 'block';
  const mL7 = document.getElementById('minimap-l7');
  if (mL7) mL7.style.display = 'none';
  lesson7Group.visible = false;
  const mL8 = document.getElementById('minimap-l8');
  if (mL8) mL8.style.display = 'none';
  lesson8Group.visible = false;
  stopServoSweep();
  stopUltrasonicLoop();
  syncSchematicContent();
  syncSidebarForLesson(6);
});

document.getElementById('lesson-btn-7')?.addEventListener('click', () => {
  if (activeLesson === 7) return;
  if (isRunning) stopSketch();
  stopBuzzerCycle();
  stopServoSweep();
  stopUltrasonicLoop();
  activeLesson = 7;
  activePreset = 'servo';
  document.querySelectorAll('.lesson-card').forEach(c => c.classList.remove('active'));
  document.getElementById('lesson-btn-7')?.classList.add('active');
  selectPart(null);
  breadboardGroup.visible = true;
  breadboard.visible = false;
  lesson3Group.visible = false;
  lesson4Group.visible = false;
  lesson5Group.visible = false;
  lesson6Group.visible = false;
  lesson7Group.visible = true;
  resistor.visible = false;
  led5mm.visible = false;
  wireD13.visible = false;
  wireGnd.visible = false;
  isPushButtonDown = false;
  if (blinkInterval) { clearTimeout(blinkInterval); blinkInterval = null; }
  lesson2Anim = null;
  lessonAttachAnim = { lesson: 7, startTime: performance.now() };
  servo.visible = false;
  servoLead.visible = false;
  wireServoGnd.visible = false;
  wireServo5V.visible = false;
  wireServoD9.visible = false;
  setWireDrawProgress(wireServoGnd, 0);
  setWireDrawProgress(wireServo5V, 0);
  setWireDrawProgress(wireServoD9, 0);
  applyServoAngle(servoAngle, false);
  document.querySelectorAll('.l7-card').forEach(c => c.classList.add('l2-hidden'));
  gridMat.uniforms.center.value.set(18, -6);
  gridMat.uniforms.inner.value = 55.0;
  gridMat.uniforms.outer.value = 155.0;
  shadowLight.target.position.set(18, 0, -6);
  const p = cameraPresets.servo;
  animateCameraTo({
    target: p.target,
    zoom: getPresetZoom('servo'),
    azimuth: p.azimuth,
    elevation: p.elevation
  }, 750);
  const bEl = document.getElementById('badge-breadboard');
  if (bEl) bEl.style.display = 'none';
  const mBb = document.getElementById('minimap-bb');
  if (mBb) mBb.style.display = 'none';
  const mL3 = document.getElementById('minimap-l3');
  if (mL3) mL3.style.display = 'none';
  const mL4 = document.getElementById('minimap-l4');
  if (mL4) mL4.style.display = 'none';
  const mL5 = document.getElementById('minimap-l5');
  if (mL5) mL5.style.display = 'none';
  const mL6 = document.getElementById('minimap-l6');
  if (mL6) mL6.style.display = 'none';
  const mL7 = document.getElementById('minimap-l7');
  if (mL7) mL7.style.display = 'block';
  const mL8 = document.getElementById('minimap-l8');
  if (mL8) mL8.style.display = 'none';
  lesson8Group.visible = false;
  stopUltrasonicLoop();
  syncSchematicContent();
  syncSidebarForLesson(7);
});

document.getElementById('lesson-btn-8')?.addEventListener('click', () => {
  if (activeLesson === 8) return;
  if (isRunning) stopSketch();
  stopBuzzerCycle();
  stopServoSweep();
  stopUltrasonicLoop();
  activeLesson = 8;
  activePreset = 'ultrasonic';
  document.querySelectorAll('.lesson-card').forEach(c => c.classList.remove('active'));
  document.getElementById('lesson-btn-8')?.classList.add('active');
  selectPart(null);
  breadboardGroup.visible = true;
  breadboard.visible = false;
  lesson3Group.visible = false;
  lesson4Group.visible = false;
  lesson5Group.visible = false;
  lesson6Group.visible = false;
  lesson7Group.visible = false;
  lesson8Group.visible = true;
  resistor.visible = false;
  led5mm.visible = false;
  wireD13.visible = false;
  wireGnd.visible = false;
  isPushButtonDown = false;
  if (blinkInterval) { clearTimeout(blinkInterval); blinkInterval = null; }
  lesson2Anim = null;
  lessonAttachAnim = { lesson: 8, startTime: performance.now() };
  ultrasonicSensor.visible = false;
  targetBox.visible = false;
  wireUsVcc.visible = false;
  wireUsTrig.visible = false;
  wireUsEcho.visible = false;
  wireUsGnd.visible = false;
  setWireDrawProgress(wireUsVcc, 0);
  setWireDrawProgress(wireUsTrig, 0);
  setWireDrawProgress(wireUsEcho, 0);
  setWireDrawProgress(wireUsGnd, 0);
  setUltrasonicDistance(usDistanceCm);
  document.querySelectorAll('.l8-card').forEach(c => c.classList.add('l2-hidden'));
  gridMat.uniforms.center.value.set(56, 0);
  gridMat.uniforms.inner.value = 80.0;
  gridMat.uniforms.outer.value = 230.0;
  shadowLight.target.position.set(56, 0, 0);
  const p = cameraPresets.ultrasonic;
  animateCameraTo({
    target: p.target,
    zoom: getPresetZoom('ultrasonic'),
    azimuth: p.azimuth,
    elevation: urlParams.get('view') === 'top' ? 88 * DEG2RAD : p.elevation
  }, 750);
  const bEl = document.getElementById('badge-breadboard');
  if (bEl) bEl.style.display = 'none';
  const mBb = document.getElementById('minimap-bb');
  if (mBb) mBb.style.display = 'none';
  const mL3 = document.getElementById('minimap-l3');
  if (mL3) mL3.style.display = 'none';
  const mL4 = document.getElementById('minimap-l4');
  if (mL4) mL4.style.display = 'none';
  const mL5 = document.getElementById('minimap-l5');
  if (mL5) mL5.style.display = 'none';
  const mL6 = document.getElementById('minimap-l6');
  if (mL6) mL6.style.display = 'none';
  const mL7 = document.getElementById('minimap-l7');
  if (mL7) mL7.style.display = 'none';
  const mL8 = document.getElementById('minimap-l8');
  if (mL8) mL8.style.display = 'block';
  syncSchematicContent();
  syncSidebarForLesson(8);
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
    breadboard.position.y = THREE.MathUtils.lerp(14, -4.0, bbT);
    breadboard.scale.setScalar(THREE.MathUtils.lerp(0.86, 1.0, bbT));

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

  // Subtle drop-in & wire-draw animation for all components when entering Lesson 3 or Lesson 4
  if (lessonAttachAnim) {
    const elapsed = performance.now() - lessonAttachAnim.startTime;
    const easeOut = (t: number) => 1 - Math.pow(1 - Math.max(0, Math.min(1, t)), 3);

    if (lessonAttachAnim.lesson !== 7 && lessonAttachAnim.lesson !== 8) {
      const bbT = easeOut(elapsed / 420);
      breadboard.position.y = THREE.MathUtils.lerp(14, -4.0, bbT);
      breadboard.scale.setScalar(THREE.MathUtils.lerp(0.86, 1.0, bbT));
    }

    if (lessonAttachAnim.lesson === 3) {
      if (elapsed >= 220) {
        resistor.visible = true;
        pullDownResistor.visible = true;
        const t = easeOut((elapsed - 220) / 280);
        resistor.position.y = bbCol12b.y + THREE.MathUtils.lerp(16, 0, t);
        pullDownResistor.position.y = bbCol24b.y + THREE.MathUtils.lerp(16, 0, t);
      }
      if (elapsed >= 340) {
        led5mm.visible = true;
        pushButton.visible = true;
        const t = easeOut((elapsed - 340) / 280);
        led5mm.position.y = bbCol14_5c.y + THREE.MathUtils.lerp(20, 0, t);
        pushButton.position.y = bbCol21Center.y + THREE.MathUtils.lerp(18, 0, t);
      }
      if (elapsed >= 500) {
        wireD13.visible = true;
        wire5V.visible = true;
        const wT = easeOut((elapsed - 500) / 340);
        setWireDrawProgress(wireD13, wT);
        setWireDrawProgress(wire5V, wT);
      }
      if (elapsed >= 640) {
        wireGnd.visible = true;
        wireD2.visible = true;
        const wT = easeOut((elapsed - 640) / 340);
        setWireDrawProgress(wireGnd, wT);
        setWireDrawProgress(wireD2, wT);
      }
      if (elapsed >= 720) {
        document.querySelectorAll('.l3-card').forEach(c => c.classList.remove('l2-hidden'));
      }
      if (elapsed >= 990) {
        resetLesson2RestState();
        pushButton.position.y = bbCol21Center.y;
        pullDownResistor.position.y = bbCol24b.y;
        setWireDrawProgress(wire5V, 1);
        setWireDrawProgress(wireD2, 1);
        lessonAttachAnim = null;
      }
    } else if (lessonAttachAnim.lesson === 8) {
      if (elapsed >= 160) {
        ultrasonicSensor.visible = true;
        const t = easeOut((elapsed - 160) / 260);
        ultrasonicSensor.position.y = ultrasonicPos.y + THREE.MathUtils.lerp(18, 0, t);
      }
      if (elapsed >= 280) {
        targetBox.visible = !usNoObject;
      }
      if (elapsed >= 380) {
        wireUsVcc.visible = true;
        setWireDrawProgress(wireUsVcc, easeOut((elapsed - 380) / 300));
      }
      if (elapsed >= 480) {
        wireUsTrig.visible = true;
        setWireDrawProgress(wireUsTrig, easeOut((elapsed - 480) / 300));
      }
      if (elapsed >= 580) {
        wireUsEcho.visible = true;
        setWireDrawProgress(wireUsEcho, easeOut((elapsed - 580) / 300));
      }
      if (elapsed >= 680) {
        wireUsGnd.visible = true;
        setWireDrawProgress(wireUsGnd, easeOut((elapsed - 680) / 300));
      }
      if (elapsed >= 760) {
        document.querySelectorAll('.l8-card').forEach(c => c.classList.remove('l2-hidden'));
      }
      if (elapsed >= 1020) {
        ultrasonicSensor.position.y = ultrasonicPos.y;
        setWireDrawProgress(wireUsVcc, 1);
        setWireDrawProgress(wireUsTrig, 1);
        setWireDrawProgress(wireUsEcho, 1);
        setWireDrawProgress(wireUsGnd, 1);
        lessonAttachAnim = null;
      }
    } else if (lessonAttachAnim.lesson === 4) {
      if (elapsed >= 220) {
        resistor.visible = true;
        const t = easeOut((elapsed - 220) / 280);
        resistor.position.y = bbCol12b.y + THREE.MathUtils.lerp(16, 0, t);
      }
      if (elapsed >= 340) {
        led5mm.visible = true;
        potentiometer.visible = true;
        const t = easeOut((elapsed - 340) / 280);
        led5mm.position.y = bbCol14_5c.y + THREE.MathUtils.lerp(20, 0, t);
        potentiometer.position.y = bbCol21ePos.y + THREE.MathUtils.lerp(18, 0, t);
      }
      if (elapsed >= 500) {
        wirePot5V.visible = true;
        wirePotGnd.visible = true;
        wireD9.visible = true;
        const wT = easeOut((elapsed - 500) / 340);
        setWireDrawProgress(wirePot5V, wT);
        setWireDrawProgress(wirePotGnd, wT);
        setWireDrawProgress(wireD9, wT);
      }
      if (elapsed >= 640) {
        wirePotA0.visible = true;
        wireGnd.visible = true;
        const wT = easeOut((elapsed - 640) / 340);
        setWireDrawProgress(wirePotA0, wT);
        setWireDrawProgress(wireGnd, wT);
      }
      if (elapsed >= 720) {
        document.querySelectorAll('.l4-card').forEach(c => c.classList.remove('l2-hidden'));
      }
      if (elapsed >= 990) {
        resetLesson2RestState();
        wireD13.visible = false;
        potentiometer.position.y = bbCol21ePos.y;
        setWireDrawProgress(wirePot5V, 1);
        setWireDrawProgress(wirePotGnd, 1);
        setWireDrawProgress(wirePotA0, 1);
        setWireDrawProgress(wireD9, 1);
        lessonAttachAnim = null;
      }
    } else if (lessonAttachAnim.lesson === 8) {
      if (elapsed >= 160) {
        ultrasonicSensor.visible = true;
        const t = easeOut((elapsed - 160) / 260);
        ultrasonicSensor.position.y = ultrasonicPos.y + THREE.MathUtils.lerp(18, 0, t);
      }
      if (elapsed >= 280) {
        targetBox.visible = !usNoObject;
      }
      if (elapsed >= 380) {
        wireUsVcc.visible = true;
        setWireDrawProgress(wireUsVcc, easeOut((elapsed - 380) / 300));
      }
      if (elapsed >= 480) {
        wireUsTrig.visible = true;
        setWireDrawProgress(wireUsTrig, easeOut((elapsed - 480) / 300));
      }
      if (elapsed >= 580) {
        wireUsEcho.visible = true;
        setWireDrawProgress(wireUsEcho, easeOut((elapsed - 580) / 300));
      }
      if (elapsed >= 680) {
        wireUsGnd.visible = true;
        setWireDrawProgress(wireUsGnd, easeOut((elapsed - 680) / 300));
      }
      if (elapsed >= 760) {
        document.querySelectorAll('.l8-card').forEach(c => c.classList.remove('l2-hidden'));
      }
      if (elapsed >= 1020) {
        ultrasonicSensor.position.y = ultrasonicPos.y;
        setWireDrawProgress(wireUsVcc, 1);
        setWireDrawProgress(wireUsTrig, 1);
        setWireDrawProgress(wireUsEcho, 1);
        setWireDrawProgress(wireUsGnd, 1);
        lessonAttachAnim = null;
      }
    } else if (lessonAttachAnim.lesson === 5) {
      if (elapsed >= 220) {
        resRgbRed.visible = true;
        resRgbGreen.visible = true;
        resRgbBlue.visible = true;
        const t = easeOut((elapsed - 220) / 280);
        const dy = THREE.MathUtils.lerp(16, 0, t);
        resRgbRed.position.y = bbCol13b.y + dy;
        resRgbGreen.position.y = bbCol18_5b.y + dy;
        resRgbBlue.position.y = bbCol19_5c.y + dy;
      }
      if (elapsed >= 340) {
        rgbLed.visible = true;
        const t = easeOut((elapsed - 340) / 280);
        rgbLed.position.y = bbCol16_5d.y + THREE.MathUtils.lerp(20, 0, t);
      }
      if (elapsed >= 500) {
        wireRgbRed.visible = true;
        wireRgbGreen.visible = true;
        wireRgbBlue.visible = true;
        const wT = easeOut((elapsed - 500) / 340);
        setWireDrawProgress(wireRgbRed, wT);
        setWireDrawProgress(wireRgbGreen, wT);
        setWireDrawProgress(wireRgbBlue, wT);
      }
      if (elapsed >= 640) {
        wireRgbGnd.visible = true;
        setWireDrawProgress(wireRgbGnd, easeOut((elapsed - 640) / 340));
      }
      if (elapsed >= 720) {
        document.querySelectorAll('.l5-card').forEach(c => c.classList.remove('l2-hidden'));
      }
      if (elapsed >= 990) {
        breadboard.position.set(88, -4.0, -50);
        breadboard.scale.setScalar(1.0);
        resRgbRed.position.y = bbCol13b.y;
        resRgbGreen.position.y = bbCol18_5b.y;
        resRgbBlue.position.y = bbCol19_5c.y;
        rgbLed.position.y = bbCol16_5d.y;
        setWireDrawProgress(wireRgbRed, 1);
        setWireDrawProgress(wireRgbGreen, 1);
        setWireDrawProgress(wireRgbBlue, 1);
        setWireDrawProgress(wireRgbGnd, 1);
        lessonAttachAnim = null;
      }
    } else if (lessonAttachAnim.lesson === 8) {
      if (elapsed >= 160) {
        ultrasonicSensor.visible = true;
        const t = easeOut((elapsed - 160) / 260);
        ultrasonicSensor.position.y = ultrasonicPos.y + THREE.MathUtils.lerp(18, 0, t);
      }
      if (elapsed >= 280) {
        targetBox.visible = !usNoObject;
      }
      if (elapsed >= 380) {
        wireUsVcc.visible = true;
        setWireDrawProgress(wireUsVcc, easeOut((elapsed - 380) / 300));
      }
      if (elapsed >= 480) {
        wireUsTrig.visible = true;
        setWireDrawProgress(wireUsTrig, easeOut((elapsed - 480) / 300));
      }
      if (elapsed >= 580) {
        wireUsEcho.visible = true;
        setWireDrawProgress(wireUsEcho, easeOut((elapsed - 580) / 300));
      }
      if (elapsed >= 680) {
        wireUsGnd.visible = true;
        setWireDrawProgress(wireUsGnd, easeOut((elapsed - 680) / 300));
      }
      if (elapsed >= 760) {
        document.querySelectorAll('.l8-card').forEach(c => c.classList.remove('l2-hidden'));
      }
      if (elapsed >= 1020) {
        ultrasonicSensor.position.y = ultrasonicPos.y;
        setWireDrawProgress(wireUsVcc, 1);
        setWireDrawProgress(wireUsTrig, 1);
        setWireDrawProgress(wireUsEcho, 1);
        setWireDrawProgress(wireUsGnd, 1);
        lessonAttachAnim = null;
      }
    } else if (lessonAttachAnim.lesson === 6) {
      if (elapsed >= 220) {
        resBuzzer.visible = true;
        const t = easeOut((elapsed - 220) / 280);
        resBuzzer.position.y = bbCol14b.y + THREE.MathUtils.lerp(16, 0, t);
      }
      if (elapsed >= 340) {
        buzzer.visible = true;
        const t = easeOut((elapsed - 340) / 280);
        buzzer.position.y = bbCol17_5d.y + THREE.MathUtils.lerp(20, 0, t);
      }
      if (elapsed >= 500) {
        wireBuzzerD8.visible = true;
        setWireDrawProgress(wireBuzzerD8, easeOut((elapsed - 500) / 340));
      }
      if (elapsed >= 640) {
        wireBuzzerGnd.visible = true;
        setWireDrawProgress(wireBuzzerGnd, easeOut((elapsed - 640) / 340));
      }
      if (elapsed >= 720) {
        document.querySelectorAll('.l6-card').forEach(c => c.classList.remove('l2-hidden'));
      }
      if (elapsed >= 990) {
        breadboard.position.set(88, -4.0, -50);
        breadboard.scale.setScalar(1.0);
        resBuzzer.position.y = bbCol14b.y;
        buzzer.position.y = bbCol17_5d.y;
        setWireDrawProgress(wireBuzzerD8, 1);
        setWireDrawProgress(wireBuzzerGnd, 1);
        lessonAttachAnim = null;
      }
    } else if (lessonAttachAnim.lesson === 8) {
      if (elapsed >= 160) {
        ultrasonicSensor.visible = true;
        const t = easeOut((elapsed - 160) / 260);
        ultrasonicSensor.position.y = ultrasonicPos.y + THREE.MathUtils.lerp(18, 0, t);
      }
      if (elapsed >= 280) {
        targetBox.visible = !usNoObject;
      }
      if (elapsed >= 380) {
        wireUsVcc.visible = true;
        setWireDrawProgress(wireUsVcc, easeOut((elapsed - 380) / 300));
      }
      if (elapsed >= 480) {
        wireUsTrig.visible = true;
        setWireDrawProgress(wireUsTrig, easeOut((elapsed - 480) / 300));
      }
      if (elapsed >= 580) {
        wireUsEcho.visible = true;
        setWireDrawProgress(wireUsEcho, easeOut((elapsed - 580) / 300));
      }
      if (elapsed >= 680) {
        wireUsGnd.visible = true;
        setWireDrawProgress(wireUsGnd, easeOut((elapsed - 680) / 300));
      }
      if (elapsed >= 760) {
        document.querySelectorAll('.l8-card').forEach(c => c.classList.remove('l2-hidden'));
      }
      if (elapsed >= 1020) {
        ultrasonicSensor.position.y = ultrasonicPos.y;
        setWireDrawProgress(wireUsVcc, 1);
        setWireDrawProgress(wireUsTrig, 1);
        setWireDrawProgress(wireUsEcho, 1);
        setWireDrawProgress(wireUsGnd, 1);
        lessonAttachAnim = null;
      }
    } else if (lessonAttachAnim.lesson === 7) {
      if (elapsed >= 200) {
        servo.visible = true;
        const t = easeOut((elapsed - 200) / 280);
        servo.position.y = servoRestPos.y + THREE.MathUtils.lerp(20, 0, t);
      }
      if (elapsed >= 380) {
        servoLead.visible = true;
      }
      if (elapsed >= 500) {
        wireServoGnd.visible = true;
        setWireDrawProgress(wireServoGnd, easeOut((elapsed - 500) / 320));
      }
      if (elapsed >= 620) {
        wireServo5V.visible = true;
        setWireDrawProgress(wireServo5V, easeOut((elapsed - 620) / 320));
      }
      if (elapsed >= 740) {
        wireServoD9.visible = true;
        setWireDrawProgress(wireServoD9, easeOut((elapsed - 740) / 320));
      }
      if (elapsed >= 820) {
        document.querySelectorAll('.l7-card').forEach(c => c.classList.remove('l2-hidden'));
      }
      if (elapsed >= 1100) {
        servo.position.y = servoRestPos.y;
        setWireDrawProgress(wireServoGnd, 1);
        setWireDrawProgress(wireServo5V, 1);
        setWireDrawProgress(wireServoD9, 1);
        lessonAttachAnim = null;
      }
    } else if (lessonAttachAnim.lesson === 8) {
      if (elapsed >= 160) {
        ultrasonicSensor.visible = true;
        const t = easeOut((elapsed - 160) / 260);
        ultrasonicSensor.position.y = ultrasonicPos.y + THREE.MathUtils.lerp(18, 0, t);
      }
      if (elapsed >= 280) {
        targetBox.visible = !usNoObject;
      }
      if (elapsed >= 380) {
        wireUsVcc.visible = true;
        setWireDrawProgress(wireUsVcc, easeOut((elapsed - 380) / 300));
      }
      if (elapsed >= 480) {
        wireUsTrig.visible = true;
        setWireDrawProgress(wireUsTrig, easeOut((elapsed - 480) / 300));
      }
      if (elapsed >= 580) {
        wireUsEcho.visible = true;
        setWireDrawProgress(wireUsEcho, easeOut((elapsed - 580) / 300));
      }
      if (elapsed >= 680) {
        wireUsGnd.visible = true;
        setWireDrawProgress(wireUsGnd, easeOut((elapsed - 680) / 300));
      }
      if (elapsed >= 760) {
        document.querySelectorAll('.l8-card').forEach(c => c.classList.remove('l2-hidden'));
      }
      if (elapsed >= 1020) {
        ultrasonicSensor.position.y = ultrasonicPos.y;
        setWireDrawProgress(wireUsVcc, 1);
        setWireDrawProgress(wireUsTrig, 1);
        setWireDrawProgress(wireUsEcho, 1);
        setWireDrawProgress(wireUsGnd, 1);
        lessonAttachAnim = null;
      }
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

  // Resistor pop-out -> swap -> insert-in animation
  if (resistorSwapAnim) {
    const elapsed = performance.now() - resistorSwapAnim.startTime;
    const baseLift = (resistor === selectedPart) ? (resistor.userData.liftAmount ?? 4.5) : (resistor.userData.targetLift || 0);
    const restY = resistor.userData.restY ?? bbCol12b.y;

    if (elapsed < 180) {
      // Phase 1: Old resistor pops upward out of breadboard
      const t = elapsed / 180;
      const easeOut = 1 - Math.pow(1 - t, 2);
      resistor.position.y = restY + baseLift + THREE.MathUtils.lerp(0, 18, easeOut);
      resistor.scale.setScalar(THREE.MathUtils.lerp(1.0, 0.72, easeOut));
    } else if (elapsed < 420) {
      // Phase 2: Swap to new value and insert smoothly into breadboard
      if (!resistorSwapAnim.swapped) {
        resistorSwapAnim.swapped = true;
        swapResistorMesh(resistorSwapAnim.targetOhms);
      }
      const t = (elapsed - 180) / 240;
      const easeOut = 1 - Math.pow(1 - t, 3);
      resistor.position.y = restY + baseLift + THREE.MathUtils.lerp(18, 0, easeOut);
      resistor.scale.setScalar(THREE.MathUtils.lerp(0.84, 1.0, easeOut));
    } else {
      if (!resistorSwapAnim.swapped) {
        swapResistorMesh(resistorSwapAnim.targetOhms);
      }
      resistor.position.y = restY + baseLift;
      resistor.scale.setScalar(1.0);
      resistor.userData.currentLift = baseLift;
      resistorSwapAnim = null;
    }
  }

  // Smooth mechanical spring lift for hovered/selected Uno & breadboard components (+4.5 mm)
  liftableParts.forEach(part => {
    if ((lesson2Anim || lessonAttachAnim) && workbenchLiftables.has(part)) return;
    if (lessonAttachAnim && (part === pushButton || part === pullDownResistor || part === potentiometer || part === rgbLed || part === resRgbRed || part === buzzer || part === resBuzzer || part === servo || part === servoLead || part === ultrasonicSensor || part === targetBox || part === wire5V || part === wireD2 || part === wirePot5V || part === wirePotA0 || part === wirePotGnd || part === wireD9 || part === wireRgbRed || part === wireRgbGreen || part === wireRgbBlue || part === wireRgbGnd || part === wireBuzzerD8 || part === wireBuzzerGnd || part === wireServoGnd || part === wireServo5V || part === wireServoD9 || part === wireUsVcc || part === wireUsTrig || part === wireUsEcho || part === wireUsGnd)) return;
    if (resistorSwapAnim && part === resistor) return;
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
  if (showCurrentFlow) {
    if (isRunning && ledState) {
      wireD13Flow.update(time);
      wireGndFlow.update(time);
    }
    if (lesson3Group.visible) {
      wire5VFlow.update(time);
      wireD2Flow.update(time);
    }
    if (lesson4Group.visible) {
      wirePot5VFlow.update(time);
      wirePotGndFlow.update(time);
      wirePotA0Flow.update(time);
      wireD9Flow.update(time);
      if (isRunning && potValue > 10) {
        wireGndFlow.update(time);
      }
    }
    if (lesson5Group.visible) {
      wireRgbRedFlow.update(time);
      wireRgbGreenFlow.update(time);
      wireRgbBlueFlow.update(time);
      wireRgbGndFlow.update(time);
    }
    if (lesson6Group.visible) {
      wireBuzzerD8Flow.update(time);
      wireBuzzerGndFlow.update(time);
    }
    if (lesson7Group.visible) {
      wireServoGndFlow.update(time);
      wireServo5VFlow.update(time);
      wireServoD9Flow.update(time);
    }
    if (lesson8Group.visible) {
      wireUsVccFlow.update(time);
      wireUsTrigFlow.update(time);
      wireUsEchoFlow.update(time);
      wireUsGndFlow.update(time);
    }
  }
  if (lesson8Group.visible && isRunning) {
    const nowMs = performance.now();
    const dt = Math.min(0.05, Math.max(0, (nowMs - (usLastAnimTime ?? nowMs)) / 1000));
    usLastAnimTime = nowMs;
    if (usAutoDrive && !usNoObject && !draggingTargetBox) {
      usAutoDriveFloat += usAutoDriveDir * 32 * dt;
      if (usAutoDriveFloat >= 180) {
        usAutoDriveFloat = 180;
        usAutoDriveDir = -1;
      } else if (usAutoDriveFloat <= 8) {
        usAutoDriveFloat = 8;
        usAutoDriveDir = 1;
      }
      setUltrasonicDistance(usAutoDriveFloat);
    }
    const cycleDurationSec = 1.6;
    usWavePhase += dt / cycleDurationSec;
    if (usWavePhase >= 1) {
      usWavePhase = usWavePhase % 1;
      usCycleTargetCm = usDistanceCm;
      usCycleNoObject = usNoObject;
      const { measuredCmText } = getUltrasonicReadings();
      appendSerialLine(measuredCmText);
    }
    const boxFrontLocalX = cmToBoxX(usCycleTargetCm) - 6.0 - ultrasonicPos.x;
    setUltrasonicWaves(ultrasonicSensor, true, usWavePhase, boxFrontLocalX, !usCycleNoObject);
    document.getElementById('line-l8-trig')?.classList.toggle('line-highlight', usWavePhase < 0.16);
    document.getElementById('line-l8-echo')?.classList.toggle('line-highlight', usWavePhase >= 0.16 && usWavePhase < 0.84);
    document.getElementById('line-l8-print')?.classList.toggle('line-highlight', usWavePhase >= 0.84);
    syncUltrasonicChallengeUI();
  } else {
    setUltrasonicWaves(ultrasonicSensor, false, 0, 50, false);
  }
  if (lesson7Group.visible && isRunning && servoSweeping) {
    const nowMs = performance.now();
    const dt = Math.min(0.05, Math.max(0, (nowMs - (lastServoAnimTime ?? nowMs)) / 1000));
    lastServoAnimTime = nowMs;
    const degPerSec = 1000 / Math.max(5, servoStepDelayMs);
    let nextAngle = servoAngle + servoDirection * degPerSec * dt;
    if (nextAngle >= 180) {
      nextAngle = 180 - (nextAngle - 180);
      servoDirection = -1;
    } else if (nextAngle <= 0) {
      nextAngle = -nextAngle;
      servoDirection = 1;
    }
    applyServoAngle(nextAngle, true);
  }
  if (lesson6Group.visible) {
    setBuzzerRinging(buzzer, isRunning && buzzerToneActive, time);
  } else {
    setBuzzerRinging(buzzer, false);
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
if (urlParams.get('view') === 'top') {
  cameraView.elevation = 88 * DEG2RAD;
  updateCamera();
}
if (urlParams.get('preview') === 'hcsr04') {
  unoBoard.visible = false;
  breadboardGroup.visible = false;
  document.querySelectorAll('.callout-card, .tag, .minimap-card, .camera-toolbar, .side-rail, .bottom-carousel-bar, .right-panel').forEach(el => {
    (el as HTMLElement).style.display = 'none';
  });
  const soloSensor = buildUltrasonicSensor().group;
  soloSensor.position.set(0, -12, 0);
  scene.add(soloSensor);

  const angle = urlParams.get('angle') || 'iso';
  cameraView.target.set(0, 0, 0);
  cameraView.zoom = 13.5;
  if (angle === 'front') {
    cameraView.azimuth = 90 * DEG2RAD;
    cameraView.elevation = 8 * DEG2RAD;
  } else if (angle === 'back') {
    cameraView.azimuth = -90 * DEG2RAD;
    cameraView.elevation = 8 * DEG2RAD;
  } else if (angle === 'side') {
    cameraView.azimuth = 0 * DEG2RAD;
    cameraView.elevation = 10 * DEG2RAD;
  } else {
    cameraView.azimuth = 45 * DEG2RAD;
    cameraView.elevation = 28 * DEG2RAD;
  }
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
  const mL3 = document.getElementById('minimap-l3');
  if (mL3) mL3.style.display = 'none';
  const mL4 = document.getElementById('minimap-l4');
  if (mL4) mL4.style.display = 'none';
  const mL5 = document.getElementById('minimap-l5');
  if (mL5) mL5.style.display = 'none';
  const mL6 = document.getElementById('minimap-l6');
  if (mL6) mL6.style.display = 'none';
  const mL7 = document.getElementById('minimap-l7');
  if (mL7) mL7.style.display = 'none';
  lesson4Group.visible = false;
  lesson5Group.visible = false;
  lesson6Group.visible = false;
  lesson7Group.visible = false;
  stopBuzzerCycle();
  stopServoSweep();
  stopUltrasonicLoop();
  syncSchematicContent();
  syncSidebarForLesson(2);
}

const carouselTrackEl = document.getElementById('carousel-track');
const carouselPrevBtn = document.getElementById('carousel-prev-btn') as HTMLButtonElement | null;
const carouselNextBtn = document.getElementById('carousel-next-btn') as HTMLButtonElement | null;

function syncCarouselNavButtons() {
  if (!carouselTrackEl) return;
  const maxScroll = Math.max(0, carouselTrackEl.scrollWidth - carouselTrackEl.clientWidth);
  if (carouselPrevBtn) {
    carouselPrevBtn.style.display = carouselTrackEl.scrollLeft > 12 ? 'flex' : 'none';
  }
  if (carouselNextBtn) {
    carouselNextBtn.style.display = carouselTrackEl.scrollLeft < maxScroll - 12 ? 'flex' : 'none';
  }
}

carouselPrevBtn?.addEventListener('click', () => {
  carouselTrackEl?.scrollBy({ left: -396, behavior: 'smooth' });
});
carouselNextBtn?.addEventListener('click', () => {
  carouselTrackEl?.scrollBy({ left: 396, behavior: 'smooth' });
});
carouselTrackEl?.addEventListener('scroll', syncCarouselNavButtons);
window.addEventListener('resize', syncCarouselNavButtons);
syncCarouselNavButtons();

if (urlParams.get('schematic') === '1') {
  toggleSchematic(true);
}

animate();
