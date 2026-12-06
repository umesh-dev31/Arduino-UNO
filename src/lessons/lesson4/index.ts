import * as THREE from 'three';
import type { CircuitCalloutConfig, LessonSidebarContent } from '../types';

export const lesson4Sidebar: LessonSidebarContent = {
  title: 'TURN A KNOB',
  overviewHtml: `
    <div class="card-top-row"><h2 class="card-main-title">TURN A KNOB</h2></div>
    <p class="card-desc">Read a continuous 0–5 V signal from a 10 kΩ potentiometer on analog pin A0, and dim the LED smoothly with PWM on pin ~9.</p>
    <div class="features-list">
      <div class="feature-item">
        <div class="feature-icon"><svg viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" stroke-width="2" fill="none"><circle cx="12" cy="12" r="9"></circle><line x1="12" y1="12" x2="16" y2="8"></line></svg></div>
        <span>Drag the knob slider or rotate in 3D</span>
      </div>
      <div class="feature-item">
        <div class="feature-icon"><svg viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" stroke-width="2" fill="none"><polyline points="3 17 9 11 13 15 21 7"></polyline></svg></div>
        <span>Read 0–1023 with <code>analogRead(A0)</code></span>
      </div>
      <div class="feature-item">
        <div class="feature-icon"><svg viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" stroke-width="2" fill="none"><path d="M2 12h4l3-6 4 12 3-6h6"></path></svg></div>
        <span>Dim the LED with <code>analogWrite()</code></span>
      </div>
    </div>
  `,
  pinoutHtml: `
    <h2 class="card-main-title">PINOUT</h2>
    <p class="card-desc">How the potentiometer and LED are wired.</p>
    <table class="pinout-wire-table">
      <thead><tr><th>PIN</th><th>CONNECTS TO</th><th>WHAT IT DOES</th></tr></thead>
      <tbody>
        <tr><td><span class="pin-cell"><span class="pin-dot" style="background:#d64a3a"></span>5V</span></td><td class="pin-connects">Pot (left)</td><td>Top of the 10 kΩ voltage divider.</td></tr>
        <tr><td><span class="pin-cell"><span class="pin-dot" style="background:#2d8a4e"></span>A0</span></td><td class="pin-connects">Pot (wiper)</td><td>Reads 0–5 V as 0–1023.</td></tr>
        <tr><td><span class="pin-cell"><span class="pin-dot navy"></span>GND</span></td><td class="pin-connects">Pot (right) &amp; LED (–)</td><td>Bottom of divider &amp; LED return.</td></tr>
        <tr><td><span class="pin-cell"><span class="pin-dot orange"></span>~D9</span></td><td class="pin-connects">220 Ω → LED (+)</td><td>PWM output (0–255) controls brightness.</td></tr>
      </tbody>
    </table>
  `,
  exampleHtml: `
    <h2 class="card-main-title">HOW THE CODE WORKS</h2>
    <div class="example-steps">
      <div class="example-step"><span class="step-num">1</span><span><code>analogRead(A0)</code> measures the wiper voltage as a 10-bit number (<code>0–1023</code>).</span></div>
      <div class="example-step"><span class="step-num">2</span><span><code>value / 4</code> scales <code>0–1023</code> down to an 8-bit PWM duty cycle (<code>0–255</code>).</span></div>
      <div class="example-step"><span class="step-num">3</span><span><code>analogWrite(LED, value / 4)</code> pulses pin ~9 to vary LED brightness.</span></div>
    </div>
  `,
  specsHtml: `
    <h2 class="card-main-title">SPECIFICATIONS</h2>
    <div class="spec-cards-grid">
      <div class="spec-box"><span class="spec-box-label">POTENTIOMETER</span><span class="spec-box-val">10 kΩ linear taper</span></div>
      <div class="spec-box"><span class="spec-box-label">ADC</span><span class="spec-box-val">10-bit (0–1023)</span></div>
      <div class="spec-box"><span class="spec-box-label">PWM</span><span class="spec-box-val">8-bit (0–255) @ 490 Hz</span></div>
      <div class="spec-box"><span class="spec-box-label">VOLTAGE</span><span class="spec-box-val">0.00 V – 5.00 V</span></div>
    </div>
  `,
  editorHtml: `<span class="ln">1</span>  <span class="kw">const int</span> <span class="cn">POT</span> = <span class="cn">A0</span>;
<span class="ln">2</span>  <span class="kw">const int</span> <span class="cn">LED</span> = <span class="num">9</span>;
<span class="ln">3</span>  
<span class="ln">4</span>  <span class="kw">void</span> <span class="fn">setup</span>() {
<span class="ln">5</span>    <span class="cn">Serial</span>.<span class="fn">begin</span>(<span class="num">9600</span>);
<span class="ln">6</span>    <span class="fn">pinMode</span>(<span class="cn">LED</span>, <span class="cn">OUTPUT</span>);
<span class="ln">7</span>  }
<span class="ln">8</span>  
<span class="ln">9</span>  <span class="kw">void</span> <span class="fn">loop</span>() {
<span class="code-line" id="line-high"><span class="ln">10</span>   <span class="kw">int</span> value = <span class="fn">analogRead</span>(<span class="cn">POT</span>);  <span class="cm">// 0-1023</span></span>
<span class="code-line" id="line-low"><span class="ln">11</span>   <span class="fn">analogWrite</span>(<span class="cn">LED</span>, value / <span class="num">4</span>);  <span class="cm">// 0-255</span></span>
<span class="ln">12</span>   <span class="cn">Serial</span>.<span class="fn">println</span>(value);
<span class="ln">13</span>   <span class="fn">delay</span>(<span class="num">50</span>);
<span class="ln">14</span> }`
};

export interface Lesson4Anchors {
  d9: THREE.Object3D;
  led: THREE.Object3D;
  pot: THREE.Object3D;
  a0: THREE.Object3D;
}

export function buildLesson4CalloutCards(anchors: Lesson4Anchors): CircuitCalloutConfig[] {
  return [
    { anchor: 'l4-d9', anchorObj: anchors.d9, badgeId: 'card-l4-d9', x: -215, y: -295, w: 225, side: 'bottom', at: 105, leg: 36, ring: true },
    { anchor: 'l4-led', anchorObj: anchors.led, badgeId: 'card-l4-led', x: 65, y: -295, w: 195, side: 'bottom', at: 96, leg: 38, ring: true },
    { anchor: 'l4-pot', anchorObj: anchors.pot, badgeId: 'card-l4-pot', x: 345, y: -295, w: 225, side: 'bottom', at: 112, leg: 36, ring: true },
    { anchor: 'l4-a0', anchorObj: anchors.a0, badgeId: 'card-l4-a0', x: -360, y: 175, w: 225, side: 'top', at: 115, leg: 36, ring: true }
  ];
}
