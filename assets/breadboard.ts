import * as THREE from 'three';
import {
  buildBreadboard as rawBuildBreadboard,
  getBreadboardPin as rawGetBreadboardPin,
  breadboardSpecs as rawBreadboardSpecs
} from '../kit.js';

export interface BreadboardOptions {
  /** Number of tie-point columns (standard: 23 or 30). Defaults to 30 */
  cols?: number;
  /** Whether to include top and bottom dual +/- power distribution rails. Defaults to true */
  rails?: boolean;
}

export interface BreadboardSpecs {
  cols: number;
  height: number;
  width: number;
  depth: number;
  rows: Record<string, number>;
}

export const breadboardSpecs: BreadboardSpecs = rawBreadboardSpecs;

/**
 * Builds an authentic solderless prototyping breadboard with procedural
 * ABS plastic texture, tie-point sockets, coordinate labels, and optional power rails.
 * 
 * Dimensions (30 cols with rails):
 * Width: 79.8 mm (X: -39.9 to +39.9)
 * Height: 8.5 mm (Top at y = 8.5 relative to origin)
 * Depth: 55.2 mm (Z: -27.6 to +27.6)
 * Foam backing tape on underside at y = -0.6 to 0.
 */
export function buildBreadboard(options: BreadboardOptions = {}): THREE.Group {
  const { cols = 30, rails = true } = options;
  return rawBuildBreadboard({ cols, rails });
}

/**
 * Calculates the local 3D offset Vector3 of a tie-point hole on the breadboard.
 * @param col Column number (e.g. 1 to 30)
 * @param row Row letter ('a' through 'j')
 * @param totalCols Total columns of the breadboard (default: 30)
 */
export function getBreadboardPin(col: number, row: string, totalCols = 30): THREE.Vector3 {
  return rawGetBreadboardPin(col, row, totalCols);
}
