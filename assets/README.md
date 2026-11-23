# Reusable 3D Procedural Electronics Assets Library

This library provides procedural, photorealistic Three.js components modeled with physical accuracy, millimeter scaling ($1\text{ unit} = 1\text{ mm}$, $2.54\text{ mm}$ pitch), dynamic canvas textures, and authentic materials.

---

## Quick Start

```ts
import * as THREE from 'three';
import {
  buildUno,
  getUnoPin,
  buildBreadboard,
  getBreadboardPin,
  buildWire,
  buildLED,
  buildResistor,
  setLEDState,
  WireColors,
  LEDColors
} from './assets';

// 1. Create the Arduino Uno
const { root: uno, anchors, leds } = buildUno(renderer);
scene.add(uno);

// 2. Create the Solderless Breadboard
const breadboard = buildBreadboard({ cols: 30, rails: true });
breadboard.position.set(88, -4, -50);
scene.add(breadboard);

// 3. Connect a Jumper Wire
const [d13x, d13y, d13z] = getUnoPin('D13');
const unoD13 = uno.position.clone().add(new THREE.Vector3(d13x, d13y, d13z));
const bbCol10 = breadboard.position.clone().add(getBreadboardPin(10, 'a', 30));

const wire = buildWire(unoD13, bbCol10, WireColors.orange, { arch: 22 });
scene.add(wire);

// 4. Place a 220 Ω Resistor
const resistor = buildResistor(220);
resistor.position.copy(breadboard.position.clone().add(getBreadboardPin(12, 'b', 30)));
scene.add(resistor);

// 5. Place a 5 mm Red LED
const led = buildLED(LEDColors.red);
led.position.copy(breadboard.position.clone().add(getBreadboardPin(14.5, 'c', 30)));
scene.add(led);

// Toggle LED glow in render loop or simulation
setLEDState(led, true);
```

---

## Components

### 1. Arduino Uno (`uno.ts`)
- **Function**: `buildUno(renderer: THREE.WebGLRenderer): UnoBoardResult`
  - Returns `{ root, anchors, leds }`.
  - `root`: Three.js Group containing PCB, ATmega328P DIP chip, USB Type-B port, DC barrel jack, 16 MHz crystal, capacitors, LEDs, vias, copper traces, and silk.
  - `anchors`: Positions of USB, jack, MCU, digital pins, power pins, analog pins.
  - `leds`: Controllable material references for `ON`, `L`, `TX`, `RX`.
- **Helper**: `getUnoPin(name: string): [number, number, number]`
  - Supports: `'D0'`–`'D13'`, `'GND'`, `'5V'`, `'3V3'`, `'VIN'`, `'RESET'`, `'AREF'`, `'SDA'`, `'SCL'`, `'A0'`–`'A5'`.

### 2. Solderless Breadboard (`breadboard.ts`)
- **Function**: `buildBreadboard(options?: { cols?: number; rails?: boolean }): THREE.Group`
  - `cols`: Number of tie-point columns (standard: `23` or `30`, default: `30`).
  - `rails`: Whether to add dual $\pm$ power rails (default: `true`).
  - Procedural ABS body (`#ebe3d2`), canvas decals for row letters $a$–$j$ and column numbers, DIP isolation trough, and foam backing tape.
- **Helper**: `getBreadboardPin(col: number, row: string, totalCols?: number): THREE.Vector3`
  - Returns the local 3D offset Vector3 of any hole on the breadboard.

### 3. Jumper Wires (`wires.ts`)
- **Function**: `buildWire(startPos, endPos, color, options?): THREE.Group`
  - Flexible 3D arched Bezier tube geometry with PVC sleeve, square terminal hoods, and metal contact pins.
  - `arch`: Vertical height of the arch (default: `18`).
- **Function**: `buildFlatWire(startPos, endPos, color, options?): THREE.Group`
  - Solid-core pre-bent flat wire for direct breadboard tie-point hops.
- **Colors**: `WireColors.red`, `navy`, `orange`, `yellow`, `green`, `blue`, `black`, `white`, etc.

### 4. 5 mm LED (`led.ts`)
- **Function**: `buildLED(color?: string, options?: { height?: number }): THREE.Group`
  - LatheGeometry transparent epoxy dome, cathode flat index rim, internal leadframe anvil/post electrodes, and soft dynamic glow sprite.
  - Standard 1-pitch lead spacing ($2.54\text{ mm}$).
- **Helper**: `setLEDState(ledGroup: THREE.Group, isOn: boolean, intensity?: number): void`
  - Dynamically sets lens emissive brightness and glow visibility.

### 5. Resistor (`resistor.ts`)
- **Function**: `buildResistor(ohms?: number, options?: ResistorOptions): THREE.Group`
  - Axial ceramic resistor body with bent metal leads spanning 4-pitch ($10.16\text{ mm}$).
  - Automatically renders official 4-band EIA color codes for values like 220 Ω, 1 kΩ, 10 kΩ, 100 kΩ.
  - Custom band colors can also be passed via `options.bands`.

---

## Coordinate System & Units
- **Scale**: $1\text{ unit} = 1.0\text{ mm}$.
- **Pitch**: $2.54\text{ mm}$ (0.1 inch).
- **Workbench Ground**: $y = -4.0\text{ mm}$.
