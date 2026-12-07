import * as THREE from 'three';
import type { CircuitCalloutConfig, LessonSidebarContent } from '../types';

export const lesson5Sidebar: LessonSidebarContent = {
  title: 'MIX COLOURS',
  overviewHtml: `
    <div class="card-top-row"><h2 class="card-main-title">MIX COLOURS</h2></div>
    <p class="card-desc">Three LEDs — red, green and blue — sit under one frosted lens sharing a common ground leg. Vary each channel with PWM to mix any colour.</p>
    <div class="features-list">
      <div class="feature-item">
        <div class="feature-icon"><svg viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" stroke-width="2" fill="none"><circle cx="12" cy="9" r="5"></circle><circle cx="9" cy="14" r="5"></circle><circle cx="15" cy="14" r="5"></circle></svg></div>
        <span>Click the RGB LED to mix R, G &amp; B sliders</span>
      </div>
      <div class="feature-item">
        <div class="feature-icon"><svg viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" stroke-width="2" fill="none"><path d="M2 16h4V8h4v8h4V8h4v8h4"></path></svg></div>
        <span>Drive 3 PWM pins: <code>~9</code>, <code>~10</code> &amp; <code>~11</code></span>
      </div>
      <div class="feature-item">
        <div class="feature-icon"><svg viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" stroke-width="2" fill="none"><line x1="2" y1="12" x2="6" y2="12"></line><polyline points="6,12 8,7 11,17 14,7 17,17 19,12"></polyline><line x1="19" y1="12" x2="22" y2="12"></line></svg></div>
        <span>Protect every colour channel with 220 Ω</span>
      </div>
    </div>
  `,
  pinoutHtml: `
    <h2 class="card-main-title">PINOUT</h2>
    <p class="card-desc">How the RGB LED is wired.</p>
    <table class="pinout-wire-table">
      <thead><tr><th>PIN</th><th>CONNECTS TO</th><th>WHAT IT DOES</th></tr></thead>
      <tbody>
        <tr><td><span class="pin-cell"><span class="pin-dot" style="background:#d64a3a"></span>~D9</span></td><td class="pin-connects">220 Ω → Red leg</td><td>Controls red brightness (0–255).</td></tr>
        <tr><td><span class="pin-cell"><span class="pin-dot" style="background:#2d8a4e"></span>~D10</span></td><td class="pin-connects">220 Ω → Green leg</td><td>Controls green brightness (0–255).</td></tr>
        <tr><td><span class="pin-cell"><span class="pin-dot" style="background:#3d6fc4"></span>~D11</span></td><td class="pin-connects">220 Ω → Blue leg</td><td>Controls blue brightness (0–255).</td></tr>
        <tr><td><span class="pin-cell"><span class="pin-dot navy"></span>GND</span></td><td class="pin-connects">Longest leg (–)</td><td>Shared common cathode return.</td></tr>
      </tbody>
    </table>
  `,
  exampleHtml: `
    <h2 class="card-main-title">HOW THE CODE WORKS</h2>
    <div class="example-steps">
      <div class="example-step"><span class="step-num">1</span><span>Three PWM pins (<code>9</code>, <code>10</code>, <code>11</code>) are configured as outputs.</span></div>
      <div class="example-step"><span class="step-num">2</span><span><code>analogWrite(pin, 0–255)</code> sets the duty cycle for each colour.</span></div>
      <div class="example-step"><span class="step-num">3</span><span>Your eyes blend the three tiny emitters inside the frosted dome into one mixed hue.</span></div>
    </div>
  `,
  specsHtml: `
    <h2 class="card-main-title">SPECIFICATIONS</h2>
    <div class="spec-cards-grid">
      <div class="spec-box"><span class="spec-box-label">PACKAGE</span><span class="spec-box-val">5 mm common-cathode RGB</span></div>
      <div class="spec-box"><span class="spec-box-label">PWM PINS</span><span class="spec-box-val">~9, ~10, ~11 (8-bit)</span></div>
      <div class="spec-box"><span class="spec-box-label">RESISTORS</span><span class="spec-box-val">3× 220 Ω (one per leg)</span></div>
      <div class="spec-box"><span class="spec-box-label">COLOURS</span><span class="spec-box-val">256³ = 16.7M combinations</span></div>
    </div>
  `,
  editorHtml: `<span class="ln">1</span>  <span class="kw">const int</span> <span class="cn">RED</span> = <span class="num">9</span>, <span class="cn">GREEN</span> = <span class="num">10</span>, <span class="cn">BLUE</span> = <span class="num">11</span>;
<span class="ln">2</span>  
<span class="ln">3</span>  <span class="kw">void</span> <span class="fn">setup</span>() {
<span class="ln">4</span>    <span class="fn">pinMode</span>(<span class="cn">RED</span>, <span class="cn">OUTPUT</span>);
<span class="ln">5</span>    <span class="fn">pinMode</span>(<span class="cn">GREEN</span>, <span class="cn">OUTPUT</span>);
<span class="ln">6</span>    <span class="fn">pinMode</span>(<span class="cn">BLUE</span>, <span class="cn">OUTPUT</span>);
<span class="ln">7</span>  }
<span class="ln">8</span>  
<span class="ln">9</span>  <span class="kw">void</span> <span class="fn">loop</span>() {
<span class="code-line" id="line-high"><span class="ln">10</span>   <span class="fn">analogWrite</span>(<span class="cn">RED</span>, <span class="num">224</span>);</span>
<span class="code-line" id="line-low"><span class="ln">11</span>   <span class="fn">analogWrite</span>(<span class="cn">GREEN</span>, <span class="num">94</span>);</span>
<span class="ln">12</span>   <span class="fn">analogWrite</span>(<span class="cn">BLUE</span>, <span class="num">235</span>);
<span class="ln">13</span> }`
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
