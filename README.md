# Learn Arduino (`learn-arduino-blink`)

An interactive 3D Arduino Uno Rev3 hardware simulator and beginner workbench. Built with TypeScript, Three.js, and Vite, it pairs procedural 3D electronics with live circuit schematics and C++ sketch execution.

![Arduino Uno 3D Workbench](docs/screenshots/home-view.png)

## Who It Is For

- **Beginners** learning Arduino Uno hardware, breadboard wiring, and basic C++ sketches.
- **Developers** extending the 3D hardware models, lessons, or WebGL visual effects.

## Features

- **8 Interactive Lessons:** Meet the Board, Blink an LED, Push a Button, Turn a Knob, Mix Colours (RGB LED), Make a Sound (Passive Buzzer), Sweep a Servo (SG90), and Measure Distance (HC-SR04).
- **Procedural 3D Hardware:** Real-scale parts with technical ink outlines, hover lift, and click-to-inspect cards.
- **Live Code & Serial Monitor:** Step-synchronized code highlighting and simulated serial output in **Try It Yourself**.
- **Schematic & Current Flow:** Toggleable circuit schematic (`C`) and animated 3D wire current pulses (`F`).
- **Web Audio Synthesis:** Built-in UI click feedback and `tone()` / `noTone()` buzzer audio without external sound files.

## Preview

| Blink an LED | Sweep a Servo |
| :---: | :---: |
| ![Lesson 2 Blink an LED](docs/screenshots/lesson2-blink.png) | ![Lesson 7 Sweep a Servo](docs/screenshots/lesson7-servo.png) |
| **Measure Distance** | **Live Schematic & Code** |
| ![Lesson 8 Measure Distance](docs/screenshots/lesson8-200cm.png) | ![Interactive Schematic](docs/screenshots/schematic-view.png) |

## Tech Stack

- **Language:** TypeScript (`^5.7.0`)
- **3D Engine:** Three.js (`^0.170.0`) with WebGL (`OutlinePass`, `RoomEnvironment`)
- **Build Tool:** Vite (`^6.0.0`)
- **Audio & Fonts:** Web Audio API, Barlow, Barlow Semi Condensed, and JetBrains Mono

## Setup Steps

Install dependencies and start the local development server:

```bash
npm install
npm run dev
```

Open `http://localhost:5173/` in a modern browser.

To create and preview a production build:

```bash
npm run build
npm run preview
```

## How to Use

1. Pick a lesson from the bottom lesson bar.
2. **Orbit:** Left-click and drag. **Pan:** Right-click and drag. **Zoom:** Mouse wheel.
3. Hover or click any 3D component to inspect its details.
4. Click **Run** in the **Try It Yourself** panel to execute the sketch and view the **Serial Monitor**.
5. Use keyboard shortcuts: `R` to reset the camera, `F` to toggle current flow, and `C` to toggle the schematic.

## Folder Structure

```text
.
├── index.html          # App shell, panels, and UI markup
├── vite.config.ts      # Vite bundler and Three.js chunk config
├── docs/
│   └── screenshots/    # Preview screenshots for lessons and 3D models
└── src/
    ├── main.ts         # 3D scene setup, camera, animations, and UI logic
    ├── simulation.ts   # Sketch execution and simulation state
    ├── circuit.ts      # Pin and circuit state helpers
    ├── audio.ts        # Web Audio API sound synthesis
    ├── kit.js          # Procedural geometry, materials, and OutlinePass
    ├── style.css       # UI, schematic, and theme styles
    ├── assets/         # 3D hardware builders (uno, breadboard, sensors, wires)
    └── lessons/        # Lesson guides, code, and callouts (lesson1–lesson8)
```

## Troubleshooting

- **3D scene does not load:** Enable WebGL and hardware acceleration in your browser.
- **`tsc --noEmit` reports errors in `test_kit.ts` or `test_uno.ts`:** Those two files have pre-existing mismatches with `src/kit.js`. Run `npm run build` to build the application.
- **No sound in Lesson 6:** Click anywhere in the app first to unlock browser audio, and verify **Mute** is off in the buzzer inspector.
- **Port 5173 is busy:** Start Vite on another port:

```bash
npm run dev -- --port 5174
```
