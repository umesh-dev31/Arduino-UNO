# Arduino Uno Interactive 3D Simulator

An interactive, browser-based 3D technical simulator and educational exploration workbench for the Arduino Uno Rev3 microcontroller board. Built using TypeScript, Three.js, and WebGL with an editorial technical illustration aesthetic.

---

## Overview

This project provides an interactive simulation environment for learning embedded hardware and circuit fundamentals. The simulator models the Arduino Uno hardware architecture with component accuracy, realistic mechanical motion, procedural silkscreen textures, post-processing technical ink outlines, and real-time execution synchronization with Arduino C++ code.

---

## Project Screenshots

### Initial Loading Screen
Upon refresh or page load, an editorial loading screen displays the Arduino infinity emblem, animated progress bar, and hardware initialization steps before smoothly collapsing after 2 seconds to reveal the 3D scene.

![Initial Loading Screen](docs/screenshots/loading-screen.png)

---

### Default Home View (Meet the Board)
Overview of the Arduino Uno with peripheral technical callout cards, authentic solder mask palette, ENIG gold-plated via pads, and procedural silkscreen.

![Arduino Uno Simulator Overview](docs/screenshots/home-view.png)

---

### Free Camera Orbit and Dynamic Callout Tags
When the board is rotated, zoomed, or panned away from the home view, outer cards automatically collapse into compact floating badges positioned adjacent to component 3D anchor points.

![Rotated View with Dynamic Tags](docs/screenshots/rotated-view.png)

---

### Component Inspector and Selection State
Clicking any board component triggers a 4.5 mm mechanical lift, renders a cyan selection ring around the component footprint, and displays a docked technical inspector card with leader line and zoom controls.

![Component Inspector](docs/screenshots/component-inspector.png)

---

## Core Features

### 1. Procedural Arduino Uno Rev3 3D Hardware Model
- Modeled to real-world mechanical specifications without heavy external 3D mesh files.
- Includes discrete hardware components:
  - ATmega328P dual-inline-package (DIP-28) microcontroller with molded notch and silver pins.
  - USB Type-B receptacle with metallic chassis and dual square mounting tabs.
  - 2.1 mm center-positive DC barrel power jack.
  - SPST tactile reset push-button with depressable red actuator cap.
  - 16 MHz HC-49/S metal-can crystal oscillator for the USB interface.
  - 16 MHz ceramic resonator for the main microcontroller clock.
  - ATmega16U2 QFN-32 USB-to-serial communication interface.
  - Dual 6-pin ICSP programming header arrays.
  - Radial aluminum electrolytic bypass capacitors.
  - Precision 0603 surface-mount resistors, ceramic capacitors, and ferrite beads.
  - SOT-223 5V low-dropout linear voltage regulator and SOIC-8 operational amplifier.
  - Female header sockets with individual pin cavities and silkscreen labels.

### 2. Technical Illustration & Ink Outline Pass
- Custom WebGL post-processing pipeline using normal and depth edge detection.
- Renders precise 1.3 px technical pen contours around all board components.
- Editorial color palette featuring Arduino navy solder mask, warm cream background (`#f8f1e5`), crisp silkscreen (`#eef0f3`), and gold copper routing traces.

### 3. Dynamic Two-Tier Callout System
- **Home View Detection (`isHome`):** Calibrated multi-parameter camera detection evaluating azimuth, elevation, zoom level, and target distance.
- **Periphery Framing:** In home view, 6 detailed editorial cards frame the outer stage with zero overlap onto the board surface.
- **Dynamic Collapse:** In free orbit mode (when rotated or zoomed), large cards transition to compact floating pill badges (`[ USB PORT ]`, `[ MICROCONTROLLER ]`, `[ DIGITAL PINS ]`, `[ POWER JACK ]`, `[ POWER PINS ]`, `[ ANALOG PINS ]`) locked to projected 3D world anchors.

### 4. Interactive Component Inspector & 3D Mechanical Lift
- Multi-target raycasting detects clicks on any discrete board element.
- The selected part smoothly raises by +4.5 mm on the vertical Y-axis via spring interpolation.
- A dual-ring cyan (`#1aa3a1`) selection halo wraps the part footprint on the board plane.
- The inspector card dynamically docks to the opposite corner of the selected component to ensure zero obstruction.
- An orthogonal dotted cyan leader line tracks from the inspector card base to the component center.
- The "Zoom to it" control smoothly animates the camera target and zoom directly onto the inspected part.

### 5. Authentic Optiboot Bootloader Sequence
- Clicking the physical reset button mechanically compresses the actuator cap.
- Triggering reset initiates the authentic Arduino Optiboot sequence:
  - Suspends active sketch execution.
  - Displays a technical reset notification banner.
  - Drives a triple-flash burst on the onboard amber "L" LED and TX/RX indicators.
  - Highlights `void setup()` before transitioning into the runtime loop.

### 6. Live C++ Code Runner & Visual Feedback
- Split-screen workspace integrating a syntax-highlighted Arduino C++ editor alongside the 3D viewport.
- Real-time line-by-line synchronization highlights `digitalWrite(LED_BUILTIN, HIGH)` and `delay(1000)` during execution.
- Toggle between the board overview and breadboard circuit wiring view.

### 7. Solderless Prototyping Breadboard & Current Animation
- Half-size 30-column solderless breadboard with dual positive and negative power distribution rails.
- Realistic curved jumper wires modeled with Catmull-Rom cubic splines with physical gravity sag.
- Shader-driven electrical current pulses along wire paths illustrating conventional current flow.
- Diffused 5 mm red LED with procedural radial light emission across the breadboard surface.

---

## Technical Architecture

```
dilum/
|-- index.html                   Entry HTML document with stage and UI layout
|-- package.json                 Project manifest and npm dependencies
|-- tsconfig.json                TypeScript compiler configuration
|-- vite.config.ts               Vite bundler configuration
|-- docs/
|   \-- screenshots/             High-resolution application preview images
|       |-- loading-screen.png
|       |-- home-view.png
|       |-- rotated-view.png
|       \-- component-inspector.png
\-- src/
    |-- main.ts                  Main entry point, animation loop, and UI controller
    |-- kit.js                   Procedural geometries, materials, and board assembly
    |-- kit.d.ts                 TypeScript declarations for procedural kit modules
    |-- style.css                Layout, typography, callouts, and inspector styles
    |-- audio.ts                 Synthetic Web Audio tactile sound synthesis
    |-- circuit.ts               Procedural breadboard, jumper wires, and 5mm LED
    \-- simulation.ts            State machine and sketch execution coordinator
```

---

## Technology Stack

- **Language:** TypeScript 5.3
- **3D Graphics Engine:** Three.js (r160+)
- **Build Tooling:** Vite 6
- **Shaders & Rendering:** WebGL 2.0 with custom post-processing OutlinePass and PMREM RoomEnvironment
- **Typography:** Barlow Semi Condensed, Plus Jakarta Sans, JetBrains Mono
- **Audio:** Synthesized sound effects via the Web Audio API (zero external audio files)

---

## Getting Started

### Prerequisites
- Node.js (v18.0.0 or higher recommended)
- npm (v9.0.0 or higher)

### Installation
Clone the repository and install project dependencies:

```bash
git clone https://github.com/umesh-dev31/Arduino-UNO.git
cd Arduino-UNO
npm install
```

### Development Server
Start the local Vite development server:

```bash
npm run dev
```

Navigate to `http://localhost:5173/` in any modern WebGL-compatible browser.

### Production Build
To create a minified, production-ready build:

```bash
npm run build
```

The output will be generated in the `dist/` directory. To preview the production bundle locally:

```bash
npm run preview
```

---

## Controls and Navigation

| Input | Target / Action | Description |
| :--- | :--- | :--- |
| Left Click + Drag | 3D Viewport | Orbit and rotate the camera around the board |
| Right Click + Drag | 3D Viewport | Pan the camera across the horizontal plane |
| Mouse Wheel | 3D Viewport | Zoom in and out |
| Left Click | Board Component | Select component, lift +4.5 mm, open Inspector card |
| Left Click | Empty Canvas | Deselect active component, close Inspector card |
| Left Click | Reset Button | Press physical reset button and trigger Optiboot sequence |
| Rotate CCW / CW | Toolbar Buttons | Step camera azimuth by 15 degrees |
| Zoom + / - | Toolbar Buttons | Step camera zoom level |
| Reset Camera (R) | Toolbar Button / Key | Smoothly animate camera back to isometric Home view |
| Tilt Up / Down | Toolbar Buttons | Adjust vertical elevation angle |
| Run Sketch Button | Sidebar | Compile and start real-time LED blink simulation |

---

## Design and Attribution

The editorial visual language, technical card styling, and interactive aesthetic of this project are inspired by the open-source creative engineering and technical design of Dilum Sanjaya.

---

## License

This project is licensed under the MIT License. See the LICENSE file for details.
