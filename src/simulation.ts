// Discrete Simulation State Machine for Arduino Pin 13 Blink
export type PinState = 'HIGH' | 'LOW';

export interface CircuitState {
  pin13: PinState;
  voltage: number;      // Volts
  current: number;      // Milliamps
  activeCodeLine: number;
  autoBlink: boolean;
}

export type StateListener = (state: CircuitState) => void;

class CircuitSimulation {
  private state: CircuitState = {
    pin13: 'LOW',
    voltage: 0.0,
    current: 0.0,
    activeCodeLine: 11,
    autoBlink: false
  };

  private listeners: StateListener[] = [];
  private autoBlinkInterval: number | null = null;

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

  togglePin13(): PinState {
    const nextState: PinState = this.state.pin13 === 'HIGH' ? 'LOW' : 'HIGH';
    this.setPin13(nextState);
    return nextState;
  }

  toggleAutoBlink(): boolean {
    this.state.autoBlink = !this.state.autoBlink;

    if (this.state.autoBlink) {
      // 1 Hz Blink loop (500ms ON, 500ms OFF)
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
}

export const circuitSim = new CircuitSimulation();
