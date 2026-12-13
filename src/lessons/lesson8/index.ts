import * as THREE from 'three';
import type { CircuitCalloutConfig, LessonSidebarContent } from '../types';

export const lesson8Sidebar: LessonSidebarContent = {
  title: 'MEASURE DISTANCE',
  overviewHtml: `
    <div class="card-top-row"><h2 class="card-main-title">MEASURE DISTANCE</h2></div>
    <p class="card-desc">Just like a bat using echoes, the <strong>HC-SR04</strong> sends an ultrasonic chirp from <strong>T</strong> and listens for the bounce on <strong>R</strong> to measure distance.</p>
    <div class="features-list">
      <div class="feature-item l8-guide-step" data-highlight-part="ultrasonic">
        <div class="feature-icon"><svg viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" stroke-width="2" fill="none"><circle cx="8" cy="12" r="4"></circle><circle cx="16" cy="12" r="4"></circle></svg></div>
        <span><strong>1.</strong> Like a bat's echo: <strong>T</strong> transmits sound, <strong>R</strong> catches the reflection</span>
      </div>
      <div class="feature-item l8-guide-step" data-highlight-part="ultrasonic">
        <div class="feature-icon"><svg viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" stroke-width="2" fill="none"><line x1="6" y1="6" x2="6" y2="18"></line><line x1="10" y1="6" x2="10" y2="18"></line><line x1="14" y1="6" x2="14" y2="18"></line><line x1="18" y1="6" x2="18" y2="18"></line></svg></div>
        <span><strong>2.</strong> Four pins in order: <code>VCC</code>, <code>TRIG</code>, <code>ECHO</code>, <code>GND</code></span>
      </div>
      <div class="feature-item l8-guide-step" data-highlight-part="wireUsVcc">
        <div class="feature-icon"><svg viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" stroke-width="2" fill="none"><path d="M13 2L4 14h7l-1 8 9-12h-7z"></path></svg></div>
        <span><strong>3.</strong> Connect <code>VCC</code> (red) → <code>5V</code> and <code>GND</code> (black) → <code>GND</code></span>
      </div>
      <div class="feature-item l8-guide-step" data-highlight-part="wireUsTrig">
        <div class="feature-icon"><svg viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" stroke-width="2" fill="none"><path d="M4 16c4-10 12-10 16 0"></path></svg></div>
        <span><strong>4.</strong> Connect <code>TRIG</code> (yellow) → <code>D7</code> and <code>ECHO</code> (green) → <code>D6</code></span>
      </div>
    </div>
  `,
  pinoutHtml: `
    <h2 class="card-main-title">PINOUT</h2>
    <p class="card-desc">Female-to-male jumpers connect HC-SR04 directly to Arduino headers.</p>
    <table class="pinout-wire-table">
      <thead><tr><th>PIN</th><th>CONNECTS TO</th><th>WHAT IT DOES</th></tr></thead>
      <tbody>
        <tr><td><span class="pin-cell"><span class="pin-dot red"></span>5V</span></td><td class="pin-connects">VCC (Red)</td><td>5V power for the ultrasonic module.</td></tr>
        <tr><td><span class="pin-cell"><span class="pin-dot orange"></span>D7</span></td><td class="pin-connects">TRIG (Yellow)</td><td>10 µs trigger pulse starts a 40 kHz burst.</td></tr>
        <tr><td><span class="pin-cell"><span class="pin-dot green"></span>D6</span></td><td class="pin-connects">ECHO (Green)</td><td>Stays HIGH for the round-trip echo time.</td></tr>
        <tr><td><span class="pin-cell"><span class="pin-dot navy"></span>GND</span></td><td class="pin-connects">GND (Black)</td><td>Common ground reference.</td></tr>
      </tbody>
    </table>
  `,
  exampleHtml: `
    <h2 class="card-main-title">HOW THE CODE WORKS</h2>
    <div class="example-steps">
      <div class="example-step l8-guide-step" data-highlight-part="wireUsTrig"><span class="step-num">5</span><span>A <code>10 µs</code> HIGH pulse on <code>TRIG</code> fires an 8-cycle <code>40 kHz</code> ultrasonic burst.</span></div>
      <div class="example-step l8-guide-step" data-highlight-part="wireUsEcho"><span class="step-num">6</span><span><code>pulseIn(ECHO, HIGH, 30000)</code> times how long the echo pin stays HIGH in microseconds (<code>0</code> = out of range).</span></div>
      <div class="example-step l8-guide-step" data-highlight-part="ultrasonic"><span class="step-num">7</span><span>Multiply by <code>0.0343 cm/µs</code> and <strong>divide by 2</strong> — sound travels there and back.</span></div>
      <div class="example-step l8-guide-step" data-highlight-part="targetBox"><span class="step-num">8</span><span>Press <strong>Run</strong> and drag the orange box (or use the slider). <em>Note: wave arcs are slowed down so you can see them travel!</em></span></div>
      <div class="example-step l8-guide-step" data-highlight-part="ultrasonic"><span class="step-num">9</span><span><strong>Challenge:</strong> Enable <strong>Try challenge</strong> in the Inspector to light <code>LED_BUILTIN</code> below <code>10 cm</code>!</span></div>
    </div>
  `,
  specsHtml: `
    <h2 class="card-main-title">SPECIFICATIONS</h2>
    <div class="spec-cards-grid">
      <div class="spec-box"><span class="spec-box-label">SENSOR</span><span class="spec-box-val">HC-SR04 (40 kHz)</span></div>
      <div class="spec-box"><span class="spec-box-label">HARDWARE RANGE</span><span class="spec-box-val">2 – 400 cm</span></div>
      <div class="spec-box"><span class="spec-box-label">SCENE RANGE</span><span class="spec-box-val">2 – 200 cm</span></div>
      <div class="spec-box"><span class="spec-box-label">SPEED OF SOUND</span><span class="spec-box-val">0.0343 cm/µs</span></div>
    </div>
    <p class="card-desc" style="margin-top:10px;"><strong>Visual Note:</strong> Sound travels at 343 m/s (way too fast to see), so the 3D TX/RX wave arcs are slowed down for clarity.</p>
  `,
  editorHtml: `<span class="ln">1</span>  <span class="kw">const int</span> <span class="cn">TRIG</span> = <span class="num">7</span>, <span class="cn">ECHO</span> = <span class="num">6</span>;
<span class="ln">2</span>  <span class="kw">void</span> <span class="fn">setup</span>() {
<span class="ln">3</span>    Serial.<span class="fn">begin</span>(<span class="num">9600</span>);
<span class="ln">4</span>    <span class="fn">pinMode</span>(<span class="cn">TRIG</span>, <span class="cn">OUTPUT</span>);
<span class="ln">5</span>    <span class="fn">pinMode</span>(<span class="cn">ECHO</span>, <span class="cn">INPUT</span>);
<span class="code-line" id="l8-challenge-setup" style="display:none;"><span class="ln">6</span>    <span class="fn">pinMode</span>(<span class="cn">LED_BUILTIN</span>, <span class="cn">OUTPUT</span>);
</span><span class="ln">7</span>  }
<span class="ln">8</span>  <span class="kw">void</span> <span class="fn">loop</span>() {
<span class="code-line" id="line-l8-trig"><span class="ln">9</span>    <span class="fn">digitalWrite</span>(<span class="cn">TRIG</span>, <span class="cn">LOW</span>);  <span class="fn">delayMicroseconds</span>(<span class="num">2</span>);
<span class="ln">10</span>   <span class="fn">digitalWrite</span>(<span class="cn">TRIG</span>, <span class="cn">HIGH</span>); <span class="fn">delayMicroseconds</span>(<span class="num">10</span>);
<span class="ln">11</span>   <span class="fn">digitalWrite</span>(<span class="cn">TRIG</span>, <span class="cn">LOW</span>);</span>
<span class="code-line" id="line-l8-echo"><span class="ln">12</span>   <span class="kw">long</span> us = <span class="fn">pulseIn</span>(<span class="cn">ECHO</span>, <span class="cn">HIGH</span>, <span class="num">30000</span>);</span>
<span class="code-line" id="line-l8-print"><span class="ln">13</span>   <span class="kw">if</span> (us == <span class="num">0</span>) Serial.<span class="fn">println</span>(<span class="str">"Out of range"</span>);
<span class="ln">14</span>   <span class="kw">else</span> {
<span class="ln">15</span>     Serial.<span class="fn">print</span>(us * <span class="num">0.0343</span> / <span class="num">2</span>);
<span class="ln">16</span>     Serial.<span class="fn">println</span>(<span class="str">" cm"</span>);
<span class="ln">17</span>   }</span>
<span class="code-line" id="l8-challenge-loop" style="display:none;"><span class="ln">18</span>   <span class="fn">digitalWrite</span>(<span class="cn">LED_BUILTIN</span>, (us &gt; <span class="num">0</span> &amp;&amp; (us * <span class="num">0.0343</span> / <span class="num">2</span>) &lt; <span class="num">10</span>) ? <span class="cn">HIGH</span> : <span class="cn">LOW</span>);
</span><span class="ln">19</span>   <span class="fn">delay</span>(<span class="num">200</span>);
<span class="ln">20</span> }`
};

export interface Lesson8Anchors {
  vcc: THREE.Object3D;
  trig: THREE.Object3D;
  echo: THREE.Object3D;
  gnd: THREE.Object3D;
  sensor: THREE.Object3D;
  box: THREE.Object3D;
}

export function buildLesson8CalloutCards(anchors: Lesson8Anchors): CircuitCalloutConfig[] {
  return [
    { anchor: 'l8-gnd', anchorObj: anchors.gnd, badgeId: 'card-l8-gnd', x: -505, y: -285, w: 205, side: 'bottom', at: 140, leg: 28, ring: true },
    { anchor: 'l8-trig', anchorObj: anchors.trig, badgeId: 'card-l8-trig', x: -245, y: -295, w: 215, side: 'bottom', at: 110, leg: 32, ring: true },
    { anchor: 'l8-echo', anchorObj: anchors.echo, badgeId: 'card-l8-echo', x: 15, y: -295, w: 215, side: 'bottom', at: 110, leg: 32, ring: true },
    { anchor: 'l8-sensor', anchorObj: anchors.sensor, badgeId: 'card-l8-sensor', x: 250, y: -280, w: 220, side: 'bottom', at: 100, leg: 36, ring: true },
    { anchor: 'l8-box', anchorObj: anchors.box, badgeId: 'card-l8-box', x: 250, y: 185, w: 220, side: 'top', at: 90, leg: 28, ring: true }
  ];
}
