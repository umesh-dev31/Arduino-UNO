# Arduino Uno Interactive 3D Simulator

An interactive, browser-based 3D hardware simulator and educational workbench for the **Arduino Uno Rev3** microcontroller board. Built with TypeScript, Three.js, and WebGL using a warm editorial technical illustration aesthetic.

---

## Overview

This project provides an interactive 3D environment for learning embedded hardware and circuit fundamentals. Every component—from the ATmega328P microcontroller and USB Type-B port to the solderless breadboard, current-limiting resistor, arched Dupont jumper wires, and 5 mm LED—is procedurally modeled in Three.js with real-world proportions, mechanical hover lift, post-processing technical ink outlines, live schematic synchronization, and Arduino C++ code execution.

---

## Project Screenshots

### Initial Loading Screen
Upon page load or refresh, an editorial loading screen displays the Arduino infinity emblem, animated teal progress bar, and hardware initialization steps before smoothly collapsing after 2 seconds to reveal the 3D workbench.

![Initial Loading Screen](docs/screenshots/loading-screen.png)

---

### Lesson 1: Meet the Board (Home View)
Isometric overview of the Arduino Uno Rev3 with warm parchment callout cards framed cleanly around the board perimeter, orthogonal dashed leader lines, ENIG gold-plated pads, procedural silkscreen, and an isometric lessons carousel.

![Arduino Uno Simulator Overview](docs/screenshots/home-view.png)

---

### Lesson 2: Blink an LED (Breadboard & Current Flow)
Switching to **2. Blink an LED** triggers a choreographed build-in animation—gliding the camera to the workbench, dropping the breadboard, resistor, and 5 mm red LED into place, and drawing the `D13` and `GND` jumper wires along 3D splines—paired with perimeter callout cards and toggleable electrical current flow.

![Lesson 2 Blink an LED](docs/screenshots/lesson2-blink.png)

---

### Lesson 3: Push a Button (Digital Input & Pull-Down)
**3. Push a Button** models a 12 mm tactile SPST push button straddling the breadboard's center trench, wired to `5V`, `D2` (`INPUT`), and a `10 kΩ` pull-down resistor to `GND`, driving the `D13` LED.
- **Hold & Toggle Logic:** Switch between **Hold** (LED lit while pressed) and **Toggle** (each press flips the LED) in the Push Button Inspector.
- **Interactive 3D Press & Current Flow:** Click and hold the 3D red dome cap to animate the switch, update the live `5V → Switch → D2 → 10 kΩ → GND` schematic, and stream `D2 -> HIGH` / `LOW` to the Serial Monitor.

![Lesson 3 Push a Button](docs/screenshots/lesson3-button.png)

---

### Lesson 4: Turn a Knob (Analog Input & PWM Dimming)
**4. Turn a Knob** introduces a 10 kΩ rotary potentiometer (`5V`, `A0` wiper, `GND` on the `POWER` header) and smooth PWM LED dimming from `~D9 (PWM)`.
- **3D Knob Dragging & Inspector Slider:** Drag directly on the 3D potentiometer knob or use the `0–1023` **Knob Position** slider to rotate the knob, scale LED brightness (`analogWrite(LED, value / 4)`), and update the live `A0` voltage (`0.00–5.00 V`), `PWM %` pill, and `768 → 192` readout.
- **Live Schematic & Current Flow:** Displays `5V → 10 kΩ Pot → A0` and `~D9 (PWM) → 220 Ω → LED → GND` with animated current pulses across all 5 wires.

![Lesson 4 Turn a Knob](docs/screenshots/lesson4-potentiometer.png)

---

### Lesson 5: Mix Colours (RGB LED & 3-Channel PWM)
**5. Mix Colours** models a 5 mm common-cathode RGB LED wired to PWM pins `~9`, `~10`, and `~11` through three `220 Ω` resistors (`GND` on the longest leg), with 6 color preset swatches and per-channel `0–255` sliders.

---

### Lesson 6: Make a Sound (Passive Buzzer & `tone()`)
**6. Make a Sound** models a 12 mm cylindrical passive piezo buzzer (`+` in `16d`, `−` in `19d`) wired from `D8` → `12a` → `100 Ω` resistor (`12b–16b`) → buzzer → `19a` → `GND`.
- **Web Audio Synthesis & Sound Rings:** Runs a synchronized `500 ms` `tone()` / `noTone()` cycle with expanding 3D sound rings, `TONE <freq> Hz` / `OFF` schematic & wire pill states, and `D8 -> tone <freq> Hz` / `D8 -> noTone` Serial Monitor logs.
- **Buzzer Inspector:** Includes a `100–2000 Hz` frequency slider, musical note buttons (`C4`–`C5`), and a **Mute** toggle that silences audio while keeping visual rings, current flow, and code highlighting active.

---

### Lesson 7: Sweep a Servo (SG90 Micro Servo & `Servo.h`)
**7. Sweep a Servo** models an opaque SG90 micro servo (`22.8 × 12.2 × 22.7 mm` with notched mounting tabs, seam lines, `"SG90 MICRO SERVO"` side labels, splined shaft, and tapered white horn) sitting beside the Arduino Uno with its flat brown/red/orange ribbon lead joined to a raised 3-pin connector and wired directly to `GND`, `5V`, and `~D9`.
- **Single-Clock Sweep & Manual Modes:** Pressing **Run** sweeps the white servo horn smoothly from `0°` to `180°` and back in sync with code highlighting, schematic angle readout, wire current flow, and `[SIM]` Serial Monitor logs every `30°`. Stop holds the current angle and resumes from the same angle and direction.
- **Servo Inspector:** Includes a `0°–180°` manual angle slider, `0° / 90° / 180°` quick presets (switching smoothly from Sweep to Manual), and a `5–50 ms/°` sweep delay slider that updates speed without jumping.
- **Paginated Lesson Carousel:** Features a scrollable 5-card lesson bar with `<` / `>` navigation buttons, teal `✓` completion badges, and hover/active animations across all 7 lesson thumbnails.

![Lesson 7 Sweep a Servo](docs/screenshots/lesson7-servo.png)

![SG90 Servo Close-Up](docs/screenshots/lesson7-servo-closeup.png)

![Lesson Carousel](docs/screenshots/carousel-initial.png)

---

### Lesson 8: Measure Distance (HC-SR04 Ultrasonic Sensor)
**8. Measure Distance** models an opaque upright `45 × 20 mm` HC-SR04 ultrasonic sensor on a floor stand beside the Arduino Uno, wired with female-to-male jumpers (`VCC → 5V`, `TRIG → D7`, `ECHO → D6`, `GND → GND`) facing a draggable target box (`2–200 cm`).
- **Single-Cycle Echo & Formula Readout:** Pressing **Run** sends slowed TX wave arcs from **T** to the box and returning RX echo arcs to **R**, computing `us = cm * 2 / 0.0343` and logging `(us * 0.0343 / 2)` to 2 decimals (e.g., `49.99 cm` at `50 cm`) or `"Out of range"` when **No object** is enabled.
- **Interactive Box & Challenge Mode:** Drag the target box directly along the floor (without orbiting/panning the camera) or use the Inspector `2–200 cm` slider, **Reset (50 cm)**, and **Try challenge** (lights `LED_BUILTIN` below `10 cm`).

---

### Interactive Schematic & Live Code Execution
Toggling **Schematic (C)** opens a live circuit diagram synchronized with the **Try It Yourself** C++ editor and **Serial Monitor**, displaying real-time `HIGH` / `LOW` pin states, animated wire current flow, and LED illumination.

![Interactive Schematic View](docs/screenshots/schematic-view.png)

---

### Free Camera Orbit & Dynamic Callout Tags
When rotated or zoomed away from the home view, outer callout cards collapse into compact floating tags anchored to their 3D component positions, with balanced 360-degree lighting across all angles.

![Rotated View with Dynamic Tags](docs/screenshots/rotated-view.png)

---

### Component Inspector & 3D Mechanical Lift
Clicking any Arduino Uno or breadboard component triggers a smooth `+4.5 mm` mechanical lift, highlights its footprint with a cyan selection ring, and docks an interactive inspector card with an orthogonal leader line and **Zoom to it** camera focus.

![Component Inspector](docs/screenshots/component-inspector.png)

---

## Core Features

### 1. Procedural Arduino Uno Rev3 & Modular Asset Library
- Modeled to real-world mechanical specifications in modular TypeScript asset builders (`src/assets/`) without heavy external mesh downloads.
- Includes discrete Uno components: ATmega328P DIP-28 microcontroller, USB Type-B receptacle, 2.1 mm DC barrel jack, tactile reset push-button with depressable cap, 16 MHz crystal and resonator, ATmega16U2 USB-to-serial chip, dual 6-pin ICSP headers, electrolytic bypass capacitors, 0603 SMD parts, voltage regulator, and female pin headers.

### 2. Technical Illustration & Ink Outline Pass
- Custom WebGL post-processing pipeline (`OutlinePass`) using Sobel normal and depth edge detection for crisp `1.3 px` technical ink contours.
- Balanced 360-degree studio lighting (`HemisphereLight`, key and opposite fill `DirectionalLight`, and calibrated PMREM `RoomEnvironment`) so surfaces remain clear from every camera angle.

### 3. Dynamic Callout System & Hover Interactions
- **Zero-Overlap Perimeter Framing:** Callout cards scale responsively with the camera zoom (`getLayoutScale`) and clamp cleanly above the floating camera toolbar.
- **Mechanical Hover Lift:** Hovering any Arduino Uno component or plug-in breadboard part (`led5mm`, `resistor`, `wireD13`, `wireGnd`) smoothly raises it `+4.5 mm`, while the **Breadboard** hover label tracks dynamically alongside the cursor.
- **Dynamic Collapse:** Orbiting or zooming collapses large cards into compact anchor badges.

### 4. Choreographed Lesson Transitions & Live Simulation
- **Lesson 2 Build-In Sequence:** Smoothly animates camera framing, breadboard drop-in, resistor/LED placement, and spline wire drawing before handing control to the user.
- **Manual Run / Stop Control:** Sketches wait for the user to click **Run Sketch** in **Try It Yourself**, highlighting executing `digitalWrite(...)` lines and streaming `D13 -> HIGH` / `D13 -> LOW` logs to the **Serial Monitor**.
- **Toggleable Current Flow (`F`):** Enables or disables pulsating current flow along the 3D jumper wires and floating `HIGH` / `GND` wire pills.

### 5. Live Schematic Overlay (`C`)
- **Meet the Board Schematic:** Displays the scientifically accurate onboard `D13 -> 1 kOhm -> L (Amber LED) -> GND` circuit.
- **Blink an LED Schematic:** Displays `ARDUINO D13 -> 220 Ohm -> Red LED -> GND` with live `HIGH` / `LOW` pin state labels and animated current flow on the connecting wires (keeping the resistor symbol solid dark).

### 6. Authentic Optiboot Bootloader Sequence
- Clicking the physical reset button mechanically compresses the actuator cap, displays a reset toast notification, and drives a triple-flash burst on the onboard `"L"` LED and `TX`/`RX` indicators.

---

## Technical Architecture

```text
dilum/
|-- index.html                   Entry HTML document, stage layout, and schematic/lesson markup
|-- package.json                 Project manifest and npm dependencies
|-- tsconfig.json                TypeScript compiler configuration
|-- vite.config.ts               Vite bundler configuration
|-- docs/
|   \-- screenshots/             High-resolution application preview images
|       |-- loading-screen.png
|       |-- home-view.png
|       |-- lesson2-blink.png
|       |-- lesson3-button.png
|       |-- lesson4-potentiometer.png
|       |-- schematic-view.png
|       |-- rotated-view.png
|       \-- component-inspector.png
\-- src/
    |-- main.ts                  Main entry point, 3D scene, animations, and UI controller
    |-- kit.js                   Procedural geometries, materials, and OutlinePass renderer
    |-- kit.d.ts                 TypeScript declarations for procedural kit modules
    |-- style.css                Editorial parchment theme, callouts, schematic, and serial monitor styles
    |-- lessons/                 Modular per-lesson sidebar content and callout layouts
    |   |-- types.ts             Shared lesson and callout configuration types
    |   |-- index.ts             Unified barrel exports for all lessons
    |   |-- lesson1/             Lesson 1: Meet the Board
    |   |-- lesson2/             Lesson 2: Blink an LED
    |   |-- lesson3/             Lesson 3: Push a Button
    |   |-- lesson4/             Lesson 4: Turn a Knob
    |   |-- lesson5/             Lesson 5: Mix Colours
    |   |-- lesson6/             Lesson 6: Make a Sound
    |   |-- lesson7/             Lesson 7: Sweep a Servo
    |   \-- lesson8/             Lesson 8: Measure Distance
    \-- assets/                  Modular reusable 3D hardware asset builders
        |-- uno.ts               Arduino Uno Rev3 board assembly and anchors
        |-- breadboard.ts        30-column solderless breadboard with power rails
        |-- led.ts               5 mm LED builder and smooth PWM brightness control
        |-- resistor.ts          Axial resistor with color-band generation
        |-- button.ts            12 mm tactile SPST push button with depressable dome cap
        |-- potentiometer.ts     10 kΩ rotary potentiometer with rotatable knob
        |-- rgbLed.ts            5 mm common-cathode RGB LED with PointLight glow
        |-- buzzer.ts            12 mm passive piezo buzzer with expanding sound rings
        |-- servo.ts             SG90 micro servo with rotatable horn and 3-wire lead
        |-- ultrasonic.ts        HC-SR04 ultrasonic sensor, floor stand, target box & waves
        |-- wires.ts             Catmull-Rom arched Dupont wires and current flow shader/controller
        \-- index.ts             Unified barrel exports for all 3D assets
```

---

## Technology Stack

- **Language:** TypeScript 5.3
- **3D Graphics Engine:** Three.js
- **Build Tooling:** Vite 6
- **Rendering:** WebGL 2.0 with custom `OutlinePass` Sobel edge detection and `PMREMGenerator`
- **Typography:** Barlow, Barlow Semi Condensed, Plus Jakarta Sans, JetBrains Mono
- **Audio:** Synthesized tactile sound effects via the Web Audio API (zero external audio files)

---

## Getting Started

### Prerequisites
- Node.js (v18.0.0 or higher recommended)
- npm (v9.0.0 or higher)

### Installation
```bash
git clone https://github.com/umesh-dev31/Arduino-UNO.git
cd Arduino-UNO
npm install
```

### Development Server
```bash
npm run dev
```
Open `http://localhost:5173/` in any modern WebGL-compatible browser.

### Production Build
```bash
npm run build
npm run preview
```

---

## Controls and Navigation

| Input | Target / Action | Description |
| :--- | :--- | :--- |
| Left Click + Drag | 3D Viewport | Orbit and rotate the camera around the board |
| Right Click + Drag | 3D Viewport | Pan the camera across the horizontal plane |
| Mouse Wheel | 3D Viewport | Zoom in and out |
| Hover | Uno / Breadboard Parts | Smoothly lift plug-in components `+4.5 mm` and show info card |
| Left Click | Board Component | Select component, lift `+4.5 mm`, open Inspector card |
| Left Click | Reset Button | Press physical reset button and trigger Optiboot sequence |
| Rotate CCW / CW | Toolbar Buttons | Step camera azimuth by 15 degrees |
| Zoom + / - | Toolbar Buttons | Step camera zoom level |
| Reset View (`R`) | Toolbar / Key | Smoothly animate camera back to isometric Home view |
| Current Flow (`F`) | Toolbar / Key | Toggle 3D wire current pulses and `HIGH` / `GND` pills |
| Schematic (`C`) | Toolbar / Key | Toggle live synchronized circuit schematic overlay |
| Run / Stop (Play / Stop) | Try It Yourself | Start or stop real-time LED blink execution and Serial Monitor |

---

## Design and Attribution

The editorial visual language, technical card styling, and interactive aesthetic of this project are inspired by the open-source creative engineering and technical design of Dilum Sanjaya.
