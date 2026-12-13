import * as THREE from 'three';
import type { CircuitCalloutConfig, LessonSidebarContent } from '../types';

export const lesson6Sidebar: LessonSidebarContent = {
  title: 'MAKE A SOUND',
  overviewHtml: `
    <div class="card-top-row"><h2 class="card-main-title">MAKE A SOUND</h2></div>
    <p class="card-desc">A passive buzzer has no built-in beep — it only vibrates when Arduino pulses pin 8 at an audible frequency using <code>tone()</code>.</p>
    <div class="features-list">
      <div class="feature-item l6-guide-step" data-highlight-part="buzzer">
        <div class="feature-icon"><svg viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" stroke-width="2" fill="none"><circle cx="12" cy="12" r="8"></circle><circle cx="12" cy="12" r="2.5"></circle></svg></div>
        <span><strong>1.</strong> Passive buzzer: vibrates at the pitch you send</span>
      </div>
      <div class="feature-item l6-guide-step" data-highlight-part="buzzer">
        <div class="feature-icon"><svg viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" stroke-width="2" fill="none"><line x1="12" y1="6" x2="12" y2="18"></line><line x1="6" y1="12" x2="18" y2="12"></line></svg></div>
        <span><strong>2.</strong> Place buzzer with <code>+</code> in col 16 (<code>16d</code>) &amp; <code>−</code> in <code>19d</code></span>
      </div>
      <div class="feature-item l6-guide-step" data-highlight-part="resBuzzer">
        <div class="feature-icon"><svg viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" stroke-width="2" fill="none"><line x1="2" y1="12" x2="6" y2="12"></line><polyline points="6,12 8,7 11,17 14,7 17,17 19,12"></polyline><line x1="19" y1="12" x2="22" y2="12"></line></svg></div>
        <span><strong>3.</strong> Add the 100 Ω resistor (<code>12b–16b</code>) to limit current</span>
      </div>
      <div class="feature-item l6-guide-step" data-highlight-part="wireBuzzerD8">
        <div class="feature-icon"><svg viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" stroke-width="2" fill="none"><path d="M4 16c4-10 12-10 16 0"></path></svg></div>
        <span><strong>4.</strong> Wire <code>D8 → 12a</code> and <code>GND → 19a</code></span>
      </div>
    </div>
  `,
  pinoutHtml: `
    <h2 class="card-main-title">PINOUT</h2>
    <p class="card-desc">Current path: D8 → 12a → 100 Ω → 16b/16d → Buzzer → 19d/19a → GND.</p>
    <table class="pinout-wire-table">
      <thead><tr><th>PIN</th><th>CONNECTS TO</th><th>WHAT IT DOES</th></tr></thead>
      <tbody>
        <tr><td><span class="pin-cell"><span class="pin-dot orange"></span>D8</span></td><td class="pin-connects">12a → 100 Ω → 16b/16d (+)</td><td>Pulses at 100–2000 Hz to drive the buzzer.</td></tr>
        <tr><td><span class="pin-cell"><span class="pin-dot navy"></span>GND</span></td><td class="pin-connects">19a/19d (−)</td><td>Ground return path from the buzzer.</td></tr>
      </tbody>
    </table>
  `,
  exampleHtml: `
    <h2 class="card-main-title">HOW THE CODE WORKS</h2>
    <div class="example-steps">
      <div class="example-step l6-guide-step" data-highlight-part="wireBuzzerD8"><span class="step-num">5</span><span><code>pinMode(BUZZER, OUTPUT)</code> sets pin 8 as output; <code>tone()</code> starts a 50% square wave, <code>noTone()</code> stops it, and <code>delay(500)</code> waits 500 ms.</span></div>
      <div class="example-step l6-guide-step" data-highlight-part="buzzer"><span class="step-num">6</span><span>Press <strong>Run</strong> to hear the 440 Hz tone pulse on and off every half second.</span></div>
      <div class="example-step l6-guide-step" data-highlight-part="buzzer"><span class="step-num">7</span><span><strong>Challenge:</strong> Click the buzzer, drag the frequency slider, then play notes <strong>C, D, E</strong>!</span></div>
    </div>
  `,
  specsHtml: `
    <h2 class="card-main-title">SPECIFICATIONS</h2>
    <div class="spec-cards-grid">
      <div class="spec-box"><span class="spec-box-label">BUZZER</span><span class="spec-box-val">12 mm passive piezo</span></div>
      <div class="spec-box"><span class="spec-box-label">RESISTOR</span><span class="spec-box-val">100 Ω (Brn-Blk-Brn-Gld)</span></div>
      <div class="spec-box"><span class="spec-box-label">FREQUENCY</span><span class="spec-box-val">100 – 2000 Hz</span></div>
      <div class="spec-box"><span class="spec-box-label">CYCLE</span><span class="spec-box-val">500 ms ON / 500 ms OFF</span></div>
    </div>
  `,
  editorHtml: `<span class="ln">1</span>  <span class="kw">const int</span> <span class="cn">BUZZER</span> = <span class="num">8</span>;
<span class="ln">2</span>  
<span class="ln">3</span>  <span class="kw">void</span> <span class="fn">setup</span>() {
<span class="ln">4</span>    <span class="fn">pinMode</span>(<span class="cn">BUZZER</span>, <span class="cn">OUTPUT</span>);
<span class="ln">5</span>  }
<span class="ln">6</span>  
<span class="ln">7</span>  <span class="kw">void</span> <span class="fn">loop</span>() {
<span class="code-line" id="line-high"><span class="ln">8</span>    <span class="fn">tone</span>(<span class="cn">BUZZER</span>, <span class="num" id="code-tone-freq">440</span>);</span>
<span class="ln">9</span>    <span class="fn">delay</span>(<span class="num">500</span>);
<span class="code-line" id="line-low"><span class="ln">10</span>   <span class="fn">noTone</span>(<span class="cn">BUZZER</span>);</span>
<span class="ln">11</span>   <span class="fn">delay</span>(<span class="num">500</span>);
<span class="ln">12</span> }`
};

export interface Lesson6Anchors {
  gnd: THREE.Object3D;
  d8: THREE.Object3D;
  buzzer: THREE.Object3D;
  resistor: THREE.Object3D;
}

export function buildLesson6CalloutCards(anchors: Lesson6Anchors): CircuitCalloutConfig[] {
  return [
    { anchor: 'l6-gnd', anchorObj: anchors.gnd, badgeId: 'card-l6-gnd', x: -495, y: -290, w: 215, side: 'bottom', at: 155, leg: 28, ring: true },
    { anchor: 'l6-d8', anchorObj: anchors.d8, badgeId: 'card-l6-d8', x: -175, y: -295, w: 220, side: 'bottom', at: 105, leg: 36, ring: true },
    { anchor: 'l6-buzzer', anchorObj: anchors.buzzer, badgeId: 'card-l6-buzzer', x: 185, y: -290, w: 225, side: 'bottom', at: 95, leg: 40, ring: true },
    { anchor: 'l6-resistor', anchorObj: anchors.resistor, badgeId: 'card-l6-resistor', x: 185, y: 185, w: 230, side: 'top', at: 80, leg: 26, ring: true }
  ];
}
