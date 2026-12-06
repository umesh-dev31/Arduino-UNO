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
    if (light.glow.material && light.glow.userData?.baseOpacity !== undefined) {
      light.glow.material.opacity = light.glow.userData.baseOpacity;
    }
    light.glow.scale.setScalar(1);
  }
}

/**
 * Smoothly dims an LED from 0.0 (off) to 1.0 (full brightness) for PWM output.
 */
export function setLEDBrightness(ledGroup: THREE.Group, level01: number, maxIntensity = 2.2): void {
  const level = Math.max(0, Math.min(1, level01));
  const light = (ledGroup as any).userData?.light;
  if (!light) return;
  if (light.lens) {
    light.lens.emissiveIntensity = 0.05 + level * (maxIntensity - 0.05);
  }
  if (light.glow) {
    light.glow.visible = level > 0.015;
    if (light.glow.material) {
      if (light.glow.userData.baseOpacity === undefined) {
        light.glow.userData.baseOpacity = light.glow.material.opacity ?? 0.65;
      }
      light.glow.material.opacity = light.glow.userData.baseOpacity * level;
    }
    light.glow.scale.setScalar(0.55 + 0.45 * level);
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
