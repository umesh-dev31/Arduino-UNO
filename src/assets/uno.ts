import * as THREE from 'three';
import { buildUno as rawBuildUno, getUnoPin as rawGetUnoPin, OutlinePass as rawOutlinePass } from '../kit.js';

export interface UnoAnchors {
  usb: THREE.Object3D;
  jack: THREE.Object3D;
  mcu: THREE.Object3D;
  digital: THREE.Object3D;
  power: THREE.Object3D;
  analog: THREE.Object3D;
  [key: string]: THREE.Object3D;
}

export interface UnoLeds {
  ON: THREE.MeshStandardMaterial;
  L: THREE.MeshStandardMaterial;
  TX: THREE.MeshStandardMaterial;
  RX: THREE.MeshStandardMaterial;
}

export interface UnoBoardResult {
  root: THREE.Group;
  anchors: UnoAnchors;
  leds: UnoLeds;
}

/**
 * Builds the authentic procedural Arduino Uno board in Three.js
 * with exact copper traces, silkscreen, IC packages, components, and pin headers.
 * 
 * Dimensions: 68.58 mm (X) x 53.34 mm (Z) x 1.6 mm PCB thickness.
 * PCB Top is at y = 0, PCB Bottom is at y = -1.6.
 * 
 * @param renderer The WebGLRenderer instance (needed for procedural canvas textures)
 */
export function buildUno(renderer: THREE.WebGLRenderer): UnoBoardResult {
  return rawBuildUno(renderer);
}

/**
 * Returns [x, y, z] top coordinate for any Arduino Uno header pin.
 * Supported pin names:
 * - Digital: 'D0' through 'D13', 'GND', 'AREF', 'SDA', 'SCL'
 * - Power: '5V', '3V3', 'GND1', 'GND2', 'VIN', 'RESET', 'IOREF'
 * - Analog: 'A0' through 'A5'
 */
export function getUnoPin(pinName: string): [number, number, number] {
  return rawGetUnoPin(pinName);
}

/**
 * Dilum Sanjaya's Multi-Pass Screen-Space Edge Detection Shader (OutlinePass).
 * Provides authentic editorial technical sketch-pen ink outlines around all 3D components.
 */
export const OutlinePass = rawOutlinePass;
