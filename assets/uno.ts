import * as THREE from 'three';
import { buildUno as rawBuildUno, getUnoPin as rawGetUnoPin, OutlinePass as rawOutlinePass } from '../src/kit.js';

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

export function buildUno(renderer: THREE.WebGLRenderer): UnoBoardResult {
  return rawBuildUno(renderer);
}

export function getUnoPin(pinName: string): [number, number, number] {
  return rawGetUnoPin(pinName);
}

export const OutlinePass = rawOutlinePass;
