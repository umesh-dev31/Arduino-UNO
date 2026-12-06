import * as THREE from 'three';
import type { CircuitCalloutConfig, LessonSidebarContent } from '../types';

export const lesson3Sidebar: LessonSidebarContent = {
  title: 'PUSH A BUTTON',
  overviewHtml: `
    <div class="card-top-row"><h2 class="card-main-title">PUSH A BUTTON</h2></div>
    <p class="card-desc">Inputs let the board sense the world. A push button connects pin 2 to 5 V while you hold it; a pull-down resistor keeps the pin at 0 V when you let go.</p>
    <div class="features-list">
      <div class="feature-item">
        <div class="feature-icon"><svg viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" stroke-width="2" fill="none"><rect x="7" y="3" width="10" height="11" rx="2"></rect><line x1="12" y1="14" x2="12" y2="21"></line></svg></div>
        <span>Click and hold the button in the scene</span>
      </div>
      <div class="feature-item">
        <div class="feature-icon"><svg viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" stroke-width="2" fill="none"><circle cx="12" cy="12" r="9"></circle><circle cx="12" cy="12" r="4"></circle></svg></div>
        <span>Read a pin with <code>digitalRead()</code></span>
      </div>
      <div class="feature-item">
        <div class="feature-icon"><svg viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" stroke-width="2" fill="none"><polygon points="12 2 15 9 22 12 15 15 12 22 9 15 2 12 9 9 12 2"></polygon></svg></div>
        <span>Switch between &ldquo;hold&rdquo; and &ldquo;toggle&rdquo; logic</span>
      </div>
    </div>
  `,
  pinoutHtml: `
    <h2 class="card-main-title">PINOUT</h2>
    <p class="card-desc">How this circuit is wired.</p>
    <table class="pinout-wire-table">
      <thead><tr><th>PIN</th><th>CONNECTS TO</th><th>WHAT IT DOES</th></tr></thead>
      <tbody>
        <tr><td><span class="pin-cell"><span class="pin-dot" style="background:#d64a3a"></span>5V</span></td><td class="pin-connects">Button (left)</td><td>One side of the switch.</td></tr>
        <tr><td><span class="pin-cell"><span class="pin-dot teal"></span>D2</span></td><td class="pin-connects">Button (right) + 10 kΩ</td><td>Reads HIGH while the button is held.</td></tr>
        <tr><td><span class="pin-cell"><span class="pin-dot navy"></span>GND</span></td><td class="pin-connects">10 kΩ pull-down</td><td>Pulls D2 LOW when the button is up.</td></tr>
        <tr><td><span class="pin-cell"><span class="pin-dot orange"></span>D13</span></td><td class="pin-connects">220 Ω → LED</td><td>The output you control.</td></tr>
      </tbody>
    </table>
  `,
  exampleHtml: `
    <h2 class="card-main-title">HOW THE CODE WORKS</h2>
    <div class="example-steps">
      <div class="example-step"><span class="step-num">1</span><span><code>pinMode(BUTTON, INPUT)</code> makes pin 2 listen instead of drive.</span></div>
      <div class="example-step"><span class="step-num">2</span><span><code>digitalRead(BUTTON)</code> returns HIGH while the button is down, LOW otherwise.</span></div>
      <div class="example-step"><span class="step-num">3</span><span>In <strong>hold</strong> mode the LED simply copies the button.</span></div>
      <div class="example-step"><span class="step-num">4</span><span>In <strong>toggle</strong> mode the sketch remembers the last reading and flips the LED on each new press.</span></div>
    </div>
  `,
  specsHtml: `
    <h2 class="card-main-title">SPECIFICATIONS</h2>
    <div class="spec-cards-grid">
      <div class="spec-box"><span class="spec-box-label">BUTTON</span><span class="spec-box-val">12 mm tactile switch</span></div>
      <div class="spec-box"><span class="spec-box-label">PULL-DOWN</span><span class="spec-box-val">10 kΩ to GND</span></div>
      <div class="spec-box"><span class="spec-box-label">LOGIC LEVELS</span><span class="spec-box-val">LOW &lt; 1.5 V, HIGH &gt; 3 V</span></div>
      <div class="spec-box"><span class="spec-box-label">BOUNCE</span><span class="spec-box-val">Contacts chatter for ~5 ms</span></div>
      <div class="spec-box"><span class="spec-box-label">TIP</span><span class="spec-box-val"><code>INPUT_PULLUP</code> needs no resistor</span></div>
    </div>
  `,
  editorHtml: `<span class="ln">1</span>  <span class="kw">const int</span> <span class="cn">BUTTON</span> = <span class="num">2</span>;
<span class="ln">2</span>  <span class="kw">const int</span> <span class="cn">LED</span> = <span class="num">13</span>;
<span class="ln">3</span>  
<span class="ln">4</span>  <span class="kw">void</span> <span class="fn">setup</span>() {
<span class="ln">5</span>    <span class="fn">pinMode</span>(<span class="cn">BUTTON</span>, <span class="cn">INPUT</span>);
<span class="ln">6</span>    <span class="fn">pinMode</span>(<span class="cn">LED</span>, <span class="cn">OUTPUT</span>);
<span class="ln">7</span>  }
<span class="ln">8</span>  
<span class="ln">9</span>  <span class="kw">void</span> <span class="fn">loop</span>() {
<span class="code-line" id="line-high"><span class="ln">10</span>   <span class="kw">int</span> pressed = <span class="fn">digitalRead</span>(<span class="cn">BUTTON</span>);</span>
<span class="code-line" id="line-low"><span class="ln">11</span>   <span class="fn">digitalWrite</span>(<span class="cn">LED</span>, pressed);</span>
<span class="ln">12</span> }`
};

export interface Lesson3Anchors {
  d2: THREE.Object3D;
  led: THREE.Object3D;
  btn: THREE.Object3D;
  pulldown: THREE.Object3D;
}

export function buildLesson3CalloutCards(anchors: Lesson3Anchors): CircuitCalloutConfig[] {
  return [
    { anchor: 'l3-d2', anchorObj: anchors.d2, badgeId: 'card-l3-d2', x: -350, y: 175, w: 220, side: 'top', at: 110, leg: 36, ring: true },
    { anchor: 'l3-led', anchorObj: anchors.led, badgeId: 'card-l3-led', x: 65, y: -295, w: 195, side: 'bottom', at: 96, leg: 38, ring: true },
    { anchor: 'l3-btn', anchorObj: anchors.btn, badgeId: 'card-l3-btn', x: 345, y: -295, w: 220, side: 'bottom', at: 110, leg: 36, ring: true },
    { anchor: 'l3-pulldown', anchorObj: anchors.pulldown, badgeId: 'card-l3-pulldown', x: 185, y: 185, w: 230, side: 'top', at: 80, leg: 26, ring: true }
  ];
}
