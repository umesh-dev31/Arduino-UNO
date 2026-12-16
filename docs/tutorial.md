# How to Build a Reactive Pin-13 Circuit State Machine in TypeScript

When building a browser-based hardware simulator, keeping the 3D scene, code editor, and electrical metrics in sync is tricky. If each UI panel tracks its own LED state, the code highlight and the 3D LED quickly fall out of sync.

This tutorial shows frontend developers how to build a **single-source-of-truth circuit state machine** in TypeScript using the pub/sub pattern, based on `src/simulation.ts` in [Arduino Uno Interactive 3D Simulator](https://github.com/umesh-dev31/Arduino-UNO).

## Prerequisites

- TypeScript and basic OOP knowledge
- Familiarity with DOM or Three.js render loops

You can read the full file at `src/simulation.ts` in the repository.

---

## Step 1: Define the Circuit State Interface

First, `src/simulation.ts` defines a strict TypeScript type for Pin 13 and an interface for the shared circuit state:

```typescript
export type PinState = 'HIGH' | 'LOW';

export interface CircuitState {
  pin13: PinState;
  voltage: number;      // Volts
  current: number;      // Milliamps
  activeCodeLine: number;
  autoBlink: boolean;
}

export type StateListener = (state: CircuitState) => void;
```

**Why this is done this way:**
Using `'HIGH' | 'LOW'` instead of a plain boolean matches Arduino hardware terminology (`digitalWrite(LED_BUILTIN, HIGH)`). Bundling `voltage`, `current`, and `activeCodeLine` into one `CircuitState` object ensures every UI subscriber reads the exact same snapshot.

---

## Step 2: Add Pub/Sub Subscriptions with Immutable Snapshots

Inside `CircuitSimulation`, listeners register with `subscribe()` and receive a copy of the state (`{ ...this.state }`):

```typescript
getState(): CircuitState {
  return { ...this.state };
}

subscribe(listener: StateListener) {
  this.listeners.push(listener);
  listener(this.getState());
  return () => {
    this.listeners = this.listeners.filter(l => l !== listener);
  };
}

private notify() {
  const s = this.getState();
  this.listeners.forEach(l => l(s));
}
```

**Why this is done this way:**
- Returning `{ ...this.state }` prevents UI components from mutating internal state by accident.
- Calling `listener(this.getState())` immediately on subscribe guarantees a newly mounted panel renders the current LED state right away.
- Returning an unsubscribe function makes cleanup easy when a component unmounts.

---

## Step 3: Compute Voltage, Current, and Active Code Line Together

When Pin 13 changes, `setPin13` updates the electrical values and the highlighted C++ line in one place before calling `notify()`:

```typescript
setPin13(pinState: PinState) {
  this.state.pin13 = pinState;

  if (pinState === 'HIGH') {
    this.state.voltage = 5.0;
    // LED forward voltage Vf ~ 2.0V, R = 220 Ohm => I = (5.0 - 2.0) / 220 = 13.6 mA
    this.state.current = 13.6;
    this.state.activeCodeLine = 9;
  } else {
    this.state.voltage = 0.0;
    this.state.current = 0.0;
    this.state.activeCodeLine = 11;
  }

  this.notify();
}
```

**Why this is done this way:**
Deriving `voltage`, `current`, and `activeCodeLine` inside `setPin13` keeps the physics math (`(5.0 - 2.0) / 220 = 13.6 mA`) and the code editor highlight (`9` vs `11`) locked together. No caller can turn on the LED without also updating the current readout.

---

## Step 4: Manage the Auto-Blink Timer Safely

`toggleAutoBlink()` starts a `window.setInterval` loop when enabled and clears it when turned off:

```typescript
toggleAutoBlink(): boolean {
  this.state.autoBlink = !this.state.autoBlink;

  if (this.state.autoBlink) {
    this.setPin13('HIGH');
    this.autoBlinkInterval = window.setInterval(() => {
      const next = this.state.pin13 === 'HIGH' ? 'LOW' : 'HIGH';
      this.setPin13(next);
    }, 750);
  } else {
    if (this.autoBlinkInterval !== null) {
      clearInterval(this.autoBlinkInterval);
      this.autoBlinkInterval = null;
    }
    this.setPin13('LOW');
  }

  this.notify();
  return this.state.autoBlink;
}
```

**Why this is done this way:**
Storing `autoBlinkInterval` and resetting it to `null` after `clearInterval` prevents duplicate timers from stacking up if a user toggles auto-blink repeatedly. Resetting `setPin13('LOW')` on stop leaves the board in a clean off state.

---

## Common Errors and Fixes

- **Memory leaks or duplicate updates after closing a panel**
  Save and call the cleanup function returned by `circuitSim.subscribe(...)` when a UI view is destroyed.
- **TypeScript error passing `'high'` or `true` to `setPin13`**
  `PinState` only accepts uppercase `'HIGH'` or `'LOW'`. Pass `'HIGH'` or `'LOW'` explicitly.
- **LED keeps blinking after stopping auto-blink**
  Always toggle through `circuitSim.toggleAutoBlink()` instead of calling `setPin13('LOW')` alone, so `clearInterval` runs and clears `autoBlinkInterval`.

---

## Conclusion

A small TypeScript state machine with `subscribe`, immutable snapshots, and centralized timer cleanup keeps 3D hardware visuals, electrical readouts, and code highlights in sync.

Explore the full simulator in the repository: [umesh-dev31/Arduino-UNO](https://github.com/umesh-dev31/Arduino-UNO).
