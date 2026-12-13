// Web Audio API Synthesizer (Dilum-style tactile sound effects + Passive Buzzer tone)
class SoundSystem {
  private ctx: AudioContext | null = null;
  public enabled: boolean = true;

  // Passive buzzer continuous tone state
  private toneOsc: OscillatorNode | null = null;
  private toneGain: GainNode | null = null;
  private toneMuted: boolean = false;
  private toneActive: boolean = false;
  private toneFreq: number = 440;

  constructor() {
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
          this.silenceOscillator();
        }
      });
    }
  }

  private ensureContext(fromUserGesture = false): AudioContext | null {
    if (!this.ctx) {
      if (!fromUserGesture) return null;
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended' && fromUserGesture) {
      this.ctx.resume();
    }
    return this.ctx;
  }

  /**
   * Must be called from a user click/pointerdown so AudioContext can unlock cleanly.
   */
  unlockFromUserClick() {
    const ctx = this.ensureContext(true);
    if (ctx && ctx.state === 'suspended') {
      ctx.resume();
    }
    if (this.toneActive && !this.toneMuted && !document.hidden) {
      this.startOscillator();
    }
  }

  private startOscillator() {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running' || this.toneMuted || !this.enabled || document.hidden) return;
    if (this.toneOsc) {
      this.toneOsc.frequency.setValueAtTime(this.toneFreq, ctx.currentTime);
      return;
    }
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(this.toneFreq, ctx.currentTime);
    gain.gain.setValueAtTime(0.045, ctx.currentTime);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    this.toneOsc = osc;
    this.toneGain = gain;
  }

  private silenceOscillator() {
    if (this.toneOsc) {
      try {
        this.toneOsc.stop();
        this.toneOsc.disconnect();
      } catch {
        // already stopped
      }
      this.toneOsc = null;
    }
    if (this.toneGain) {
      try {
        this.toneGain.disconnect();
      } catch {
        // ignore
      }
      this.toneGain = null;
    }
  }

  startTone(freqHz: number) {
    this.toneFreq = freqHz;
    this.toneActive = true;
    this.startOscillator();
  }

  setToneFrequency(freqHz: number) {
    this.toneFreq = freqHz;
    if (this.toneOsc && this.ctx && this.ctx.state === 'running') {
      this.toneOsc.frequency.setValueAtTime(freqHz, this.ctx.currentTime);
    }
  }

  stopTone() {
    this.toneActive = false;
    this.silenceOscillator();
  }

  setToneMuted(muted: boolean) {
    this.toneMuted = muted;
    if (muted) {
      this.silenceOscillator();
    } else if (this.toneActive && !document.hidden) {
      this.startOscillator();
    }
  }

  isToneMuted(): boolean {
    return this.toneMuted;
  }

  // Crisp mechanical tactile switch press (Tactile button down)
  playButtonPress() {
    if (!this.enabled) return;
    const ctx = this.ensureContext(true);
    if (!ctx) return;

    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1200, t);
    osc.frequency.exponentialRampToValueAtTime(320, t + 0.025);

    gain.gain.setValueAtTime(0.25, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.03);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(t);
    osc.stop(t + 0.03);
  }

  // Crisp mechanical spring release (Tactile button up)
  playButtonRelease() {
    if (!this.enabled) return;
    const ctx = this.ensureContext(true);
    if (!ctx) return;

    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(450, t);
    osc.frequency.exponentialRampToValueAtTime(1100, t + 0.02);

    gain.gain.setValueAtTime(0.15, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.025);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(t);
    osc.stop(t + 0.025);
  }

  // Subtle relay contact tick
  playContactTick() {
    if (!this.enabled) return;
    const ctx = this.ensureContext(true);
    if (!ctx) return;

    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(1400, t);
    osc.frequency.exponentialRampToValueAtTime(300, t + 0.015);

    gain.gain.setValueAtTime(0.08, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.02);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(t);
    osc.stop(t + 0.02);
  }
}

export const sound = new SoundSystem();
