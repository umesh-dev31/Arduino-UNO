import * as THREE from 'three';
import type { CircuitCalloutConfig, LessonSidebarContent } from '../types';

export const lesson5Sidebar: LessonSidebarContent = {
  title: 'MIX COLOURS',
  overviewHtml: `
    <div class="card-top-row"><h2 class="card-main-title">MIX COLOURS</h2></div>
    <p class="card-desc">An RGB LED is three LEDs — red, green and blue — under one milky lens. Dim each one with PWM and the light blends into almost any colour you like.</p>
    <div class="features-list">
      <div class="feature-item">
        <div class="feature-icon"><svg viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" stroke-width="2" fill="none"><path d="M2 16h4V8h4v8h4V8h4v8h4"></path></svg></div>
        <span>One PWM pin per colour, 0–255 each</span>
      </div>
      <div class="feature-item">
        <div class="feature-icon"><svg viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" stroke-width="2" fill="none"><circle cx="12" cy="12" r="5"></circle><line x1="12" y1="1" x2="12" y2="3"></line><line x1="12" y1="21" x2="12" y2="23"></line><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line><line x1="1" y1="12" x2="3" y2="12"></line><line x1="21" y1="12" x2="23" y2="12"></line></svg></div>
        <span>Light mixes: red + green makes yellow</span>
      </div>
      <div class="feature-item">
        <div class="feature-icon"><svg viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" stroke-width="2" fill="none"><path d="M9 18h6M12 2v4M8 10h8l-1 5H9z"></path></svg></div>
        <span>Click the LED to mix your own colour</span>
      </div>
    </div>
  `,
  pinoutHtml: `
    <h2 class="card-main-title">PINOUT</h2>
    <p class="card-desc">How this circuit is wired.</p>
    <table class="pinout-wire-table">
      <thead><tr><th>PIN</th><th>CONNECTS TO</th><th>WHAT IT DOES</th></tr></thead>
      <tbody>
        <tr><td><span class="pin-cell"><span class="pin-dot" style="background:#d64a3a"></span>~D9</span></td><td class="pin-connects">220 Ω → Red leg</td><td>Brightness of the red LED.</td></tr>
        <tr><td><span class="pin-cell"><span class="pin-dot" style="background:#2d8a4e"></span>~D10</span></td><td class="pin-connects">220 Ω → Green leg</td><td>Brightness of the green LED.</td></tr>
        <tr><td><span class="pin-cell"><span class="pin-dot" style="background:#3d6fc4"></span>~D11</span></td><td class="pin-connects">220 Ω → Blue leg</td><td>Brightness of the blue LED.</td></tr>
        <tr><td><span class="pin-cell"><span class="pin-dot navy"></span>GND</span></td><td class="pin-connects">Common (longest leg)</td><td>All three LEDs return here.</td></tr>
      </tbody>
    </table>
  `,
  exampleHtml: `
    <h2 class="card-main-title">HOW THE CODE WORKS</h2>
    <div class="example-steps">
      <div class="example-step"><span class="step-num">1</span><span>Pins <code>9</code>, <code>10</code> and <code>11</code> all support PWM, so each colour can be dimmed on its own.</span></div>
      <div class="example-step"><span class="step-num">2</span><span><code>analogWrite(RED, 170)</code> runs the red LED at 170 out of 255 — about two-thirds brightness.</span></div>
      <div class="example-step"><span class="step-num">3</span><span>Mixing happens in your eye: red and blue together look purple, all three at 255 look white.</span></div>
      <div class="example-step"><span class="step-num">4</span><span>Each colour gets its own 220 Ω resistor, so no single LED draws too much current.</span></div>
    </div>
  `,
  specsHtml: `
    <h2 class="card-main-title">SPECIFICATIONS</h2>
    <div class="spec-cards-grid">
      <div class="spec-box"><span class="spec-box-label">LED</span><span class="spec-box-val">5 mm RGB, common cathode</span></div>
      <div class="spec-box"><span class="spec-box-label">FORWARD VOLTAGE</span><span class="spec-box-val">R 2.0 V · G 3.0 V · B 3.0 V</span></div>
      <div class="spec-box"><span class="spec-box-label">RESISTORS</span><span class="spec-box-val">3 × 220 Ω</span></div>
      <div class="spec-box"><span class="spec-box-label">COLOURS</span><span class="spec-box-val">256³ ≈ 16.7 million</span></div>
      <div class="spec-box"><span class="spec-box-label">PWM PINS USED</span><span class="spec-box-val">~9, ~10, ~11</span></div>
    </div>
  `,
  editorHtml: `<span class="ln">1</span>  <span class="kw">const int</span> <span class="cn">RED</span> = <span class="num">9</span>;
<span class="ln">2</span>  <span class="kw">const int</span> <span class="cn">GREEN</span> = <span class="num">10</span>;
<span class="ln">3</span>  <span class="kw">const int</span> <span class="cn">BLUE</span> = <span class="num">11</span>;
<span class="ln">4</span>  
<span class="ln">5</span>  <span class="kw">void</span> <span class="fn">setup</span>() {
<span class="ln">6</span>    <span class="fn">pinMode</span>(<span class="cn">RED</span>, <span class="cn">OUTPUT</span>);
<span class="ln">7</span>    <span class="fn">pinMode</span>(<span class="cn">GREEN</span>, <span class="cn">OUTPUT</span>);
<span class="ln">8</span>    <span class="fn">pinMode</span>(<span class="cn">BLUE</span>, <span class="cn">OUTPUT</span>);
<span class="ln">9</span>  }
<span class="ln">10</span> 
<span class="ln">11</span> <span class="kw">void</span> <span class="fn">loop</span>() {
<span class="code-line" id="line-high"><span class="ln">12</span>   <span class="fn">analogWrite</span>(<span class="cn">RED</span>, <span class="num">224</span>);</span>
<span class="code-line" id="line-low"><span class="ln">13</span>   <span class="fn">analogWrite</span>(<span class="cn">GREEN</span>, <span class="num">94</span>);</span>
<span class="ln">14</span>   <span class="fn">analogWrite</span>(<span class="cn">BLUE</span>, <span class="num">235</span>);
<span class="ln">15</span> }`
};

export interface Lesson5Anchors {
  gnd: THREE.Object3D;
  pins: THREE.Object3D;
  rgb: THREE.Object3D;
  resistors: THREE.Object3D;
}

export function buildLesson5CalloutCards(anchors: Lesson5Anchors): CircuitCalloutConfig[] {
  return [
    { anchor: 'l5-gnd', anchorObj: anchors.gnd, badgeId: 'card-l5-gnd', x: -495, y: -290, w: 215, side: 'bottom', at: 155, leg: 28, ring: true },
    { anchor: 'l5-pins', anchorObj: anchors.pins, badgeId: 'card-l5-pins', x: -175, y: -295, w: 225, side: 'bottom', at: 105, leg: 36, ring: true },
    { anchor: 'l5-rgb', anchorObj: anchors.rgb, badgeId: 'card-l5-rgb', x: 165, y: -290, w: 225, side: 'bottom', at: 95, leg: 44, ring: true },
    { anchor: 'l5-resistors', anchorObj: anchors.resistors, badgeId: 'card-l5-resistors', x: 185, y: 185, w: 230, side: 'top', at: 80, leg: 26, ring: true }
  ];
}
