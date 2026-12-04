import * as THREE from 'three';
import { buildLED as rawBuildLED } from '../kit.js';

export interface LEDOptions {
  /** Lead leg height from insertion point. Default: 9 */
  height?: number;
}

export interface LEDUserData {
  light: {
    lens: THREE.MeshStandardMaterial;
    glow: THREE.Sprite;
  };
  part: {
    name: string;
    desc: string;
  };
}

export interface LEDGroup extends THREE.Group {
  userData: LEDUserData;
}

export const LEDColors = {
  red: '#e8392e',
  yellow: '#f4c542',
  green: '#3fae6a',
  blue: '#3d6fc4',
  white: '#ffffff',
  amber: '#ff8800'
} as const;

/**
 * Builds an authentic 5 mm diffused/clear through-hole LED with transparent epoxy dome,
 * cathode flat rim, internal anvil/post lead frame, and soft emissive glow.
 * 
 * Lead legs span standard 1-pitch (2.54 mm) at x = -1.27 (anode) and x = +1.27 (cathode).
 * 
 * @param color Hex color string (e.g. '#e8392e' for red)
 * @param options Height options
 */
export function buildLED(
  color: string = LEDColors.red,
  options: LEDOptions = {}
): THREE.Group {
  return rawBuildLED(color, options);
}

/**
 * Helper to update LED illumination state (on/off)
 */
export function setLEDState(ledGroup: THREE.Group, isOn: boolean, intensity = 2.2): void {
  const light = (ledGroup as any).userData?.light;
  if (!light) return;
  if (light.lens) {
    light.lens.emissiveIntensity = isOn ? intensity : 0.05;
  }
  if (light.glow) {
    light.glow.visible = isOn;
  }
}

/**
 * Helper to dynamically change the 5mm LED lens and glow color
 */
export function setLEDColor(ledGroup: THREE.Group, hexColor: string): void {
  const light = (ledGroup as any).userData?.light;
  if (!light) return;
  if (light.lens) {
    light.lens.color.set(hexColor);
    light.lens.emissive.set(hexColor);
    light.lens.needsUpdate = true;
  }
  if (light.glow && light.glow.material) {
    light.glow.material.color.set(hexColor);
    light.glow.material.needsUpdate = true;
  }
}
