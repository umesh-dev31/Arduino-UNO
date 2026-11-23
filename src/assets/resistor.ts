import * as THREE from 'three';
import { buildResistor as rawBuildResistor, buildResistorWithBands as rawBuildResistorWithBands } from '../kit.js';

export interface ResistorOptions {
  /** Vertical lift off breadboard surface. Default: 3.4 */
  lift?: number;
  /** Explicit color band array, e.g. ['red', 'red', 'brown', 'gold'] */
  bands?: string[];
  /** Custom part label */
  name?: string;
}

/**
 * Builds an axial through-hole resistor with standard 4-band EIA color codes,
 * realistic contoured ceramic body, and bent metal leads spanning 4-pitch (10.16 mm).
 * 
 * Automatically encodes values:
 * - 220 Ω -> Red, Red, Brown, Gold
 * - 1 kΩ (1000) -> Brown, Black, Red, Gold
 * - 10 kΩ (10000) -> Brown, Black, Orange, Gold
 * - 100 kΩ (100000) -> Brown, Black, Yellow, Gold
 * 
 * @param ohms Resistance in ohms (default: 220)
 * @param options Lift or custom bands
 */
export function buildResistor(
  ohms: number = 220,
  options: ResistorOptions = {}
): THREE.Group {
  if (options.bands) {
    return rawBuildResistorWithBands(options.bands, 4 * 2.54, {
      lift: options.lift ?? 3.4,
      name: options.name ?? `${ohms} Ω resistor`
    });
  }
  return rawBuildResistor(ohms, 4 * 2.54, { lift: options.lift });
}
