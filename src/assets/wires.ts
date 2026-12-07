import * as THREE from 'three';
import { buildWire as rawBuildWire, buildFlatWire as rawBuildFlatWire } from '../kit.js';

export interface WireOptions {
  /** Arch height above the highest pin endpoint. Default: 18 */
  arch?: number;
  /** Lean factor towards end point (0 to 1). Default: 0.18 */
  lean?: number;
  /** Lean factor towards start point (0 to 1). Default: 0.18 */
  leanB?: number;
  /** Whether to render terminal pin plug at start. Default: true */
  endA?: boolean;
  /** Whether to render terminal pin plug at end. Default: true */
  endB?: boolean;
}

export interface FlatWireOptions {
  /** Lift above breadboard surface. Default: 1.4 */
  lift?: number;
}

export const WireColors = {
  red: '#d64a3a',
  navy: '#2f3547',
  orange: '#f0a53a',
  yellow: '#f0b53a',
  green: '#3fae6a',
  blue: '#3d6fc4',
  coral: '#ee7f62',
  purple: '#8a63c9',
  brown: '#7a5034',
  black: '#222222',
  white: '#e8e8e8'
} as const;

/**
 * Builds a curved flexible arched Dupont jumper wire between two 3D positions
 * with realistic PVC wire sleeve, plastic terminal hoods, and metal contact pins.
 * 
 * @param startPos World or parent Vector3 position of start pin
 * @param endPos World or parent Vector3 position of end pin
 * @param color Wire sleeve hex color string
 * @param options Arch and lean shaping parameters
 */
export function buildWire(
  startPos: THREE.Vector3,
  endPos: THREE.Vector3,
  color: string = WireColors.orange,
  options: WireOptions = {}
): THREE.Group {
  return rawBuildWire(startPos, endPos, color, options);
}

export interface WireFlowController {
  texture: THREE.CanvasTexture;
  speed: number;
  setFlowing(active: boolean): void;
  update(timeSeconds: number): void;
  getPath(): THREE.Curve<THREE.Vector3> | null;
}

/**
 * Creates high-fidelity repeating electrical current pulse texture.
 * Exactly matches Dilum's alternating dashed current flow visualization.
 */
export function createWireFlowTexture(baseHex: string, pulseHex: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 32;
  const ctx = canvas.getContext('2d')!;

  // Base sleeve background
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 32);

  // Draw 2 sharp alternating current blocks in the 256px tile
  const seg = 128;
  const dash = 56;
  for (let i = 0; i < 2; i++) {
    const x0 = i * seg;
    ctx.fillStyle = pulseHex;
    ctx.fillRect(x0, 0, dash, 32);
    // Subtle luminous energy highlight along center of dash
    ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
    ctx.fillRect(x0 + 10, 0, dash - 20, 32);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(10, 1); // 20 repeating current dashes along the wire curve
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Attaches real-time pulsating electrical current flow to a jumper wire tube.
 * Current pulses travel smoothly along the curved 3D sleeve with glowing emissive energy.
 */
export function attachWireCurrentFlow(
  wireGroup: THREE.Group,
  options: {
    baseColor?: string;
    pulseColor?: string;
    speed?: number; // positive = forward (start to end), negative = reverse (end to start)
    repeat?: number; // number of pulses along wire
  } = {}
): WireFlowController {
  const tube = wireGroup.userData?.wire?.tube as THREE.Mesh;
  if (!tube) {
    throw new Error('Provided group does not contain wire tube mesh');
  }

  const baseColor = options.baseColor ?? '#f0a53a';
  const pulseColor = options.pulseColor ?? '#fed943';
  const speed = options.speed ?? 2.2;
  const repeat = options.repeat ?? 10;

  const flowTexture = createWireFlowTexture(baseColor, pulseColor);
  flowTexture.repeat.set(repeat, 1);

  const solidTexture = createWireFlowTexture(baseColor, baseColor);
  solidTexture.repeat.set(repeat, 1);

  const origMat = tube.material as THREE.MeshStandardMaterial;
  const mat = origMat && typeof origMat.clone === 'function'
    ? origMat.clone()
    : new THREE.MeshStandardMaterial({ roughness: 0.42, metalness: 0.08 });
  mat.color.setHex(0xffffff);
  mat.map = flowTexture;
  mat.needsUpdate = true;
  tube.material = mat;

  let isFlowing = true;
  let prevTime = performance.now() * 0.001;

  const controller: WireFlowController = {
    texture: flowTexture,
    speed,
    setFlowing(active: boolean) {
      isFlowing = active;
      mat.map = active ? flowTexture : solidTexture;
    },
    update(timeSeconds: number) {
      const dt = Math.min(0.1, Math.max(0, timeSeconds - prevTime));
      prevTime = timeSeconds;
      if (isFlowing) {
        flowTexture.offset.x -= dt * speed;
      }
    },
    getPath(): THREE.Curve<THREE.Vector3> | null {
      return (tube.geometry as THREE.TubeGeometry)?.parameters?.path || null;
    }
  };

  wireGroup.userData.flowController = controller;
  return controller;
}
