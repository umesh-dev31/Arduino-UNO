import * as THREE from 'three';
import type { CircuitCalloutConfig, LessonSidebarContent } from '../types';

export const lesson7Sidebar: LessonSidebarContent = {
  title: 'SWEEP A SERVO',
  overviewHtml: `
    <div class="card-top-row"><h2 class="card-main-title">SWEEP A SERVO</h2></div>
    <p class="card-desc">A micro servo has a built-in motor, gears, and position sensor so Arduino can turn its arm to an exact angle between <code>0°</code> and <code>180°</code>.</p>
    <div class="features-list">
      <div class="feature-item l7-guide-step" data-highlight-part="servo">
        <div class="feature-icon"><svg viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" stroke-width="2" fill="none"><circle cx="12" cy="12" r="4"></circle><path d="M12 3v5M12 12l6 6"></path></svg></div>
        <span><strong>1.</strong> SG90 servo: turns to exact angles (<code>0°–180°</code>)</span>
      </div>
      <div class="feature-item l7-guide-step" data-highlight-part="servoLead">
        <div class="feature-icon"><svg viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" stroke-width="2" fill="none"><line x1="6" y1="6" x2="6" y2="18"></line><line x1="12" y1="6" x2="12" y2="18"></line><line x1="18" y1="6" x2="18" y2="18"></line></svg></div>
        <span><strong>2.</strong> Three lead colours: <strong>Brown</strong> = GND, <strong>Red</strong> = 5V, <strong>Orange</strong> = Signal</span>
      </div>
      <div class="feature-item l7-guide-step" data-highlight-part="wireServo5V">
        <div class="feature-icon"><svg viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" stroke-width="2" fill="none"><path d="M13 2L4 14h7l-1 8 9-12h-7z"></path></svg></div>
        <span><strong>3.</strong> Connect <code>GND</code> (brown) and <code>5V</code> (red) to the 3-pin servo connector. <em>Note: on real hardware, a loaded servo may need a separate 5V supply with common GND.</em></span>
      </div>
      <div class="feature-item l7-guide-step" data-highlight-part="wireServoD9">
        <div class="feature-icon"><svg viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" stroke-width="2" fill="none"><path d="M4 16c4-10 12-10 16 0"></path></svg></div>
        <span><strong>4.</strong> Connect signal wire <code>D9</code> to the orange pin</span>
      </div>
    </div>
  `,
  pinoutHtml: `
    <h2 class="card-main-title">PINOUT</h2>
    <p class="card-desc">No resistor or breadboard needed — three jumpers connect Arduino directly to the servo's 3-pin plug.</p>
    <table class="pinout-wire-table">
      <thead><tr><th>PIN</th><th>CONNECTS TO</th><th>WHAT IT DOES</th></tr></thead>
      <tbody>
        <tr><td><span class="pin-cell"><span class="pin-dot brown"></span>GND</span></td><td class="pin-connects">Brown lead (3-pin plug)</td><td>Ground reference for power and signal.</td></tr>
        <tr><td><span class="pin-cell"><span class="pin-dot red"></span>5V</span></td><td class="pin-connects">Red lead (3-pin plug)</td><td>5V power for the servo motor.</td></tr>
        <tr><td><span class="pin-cell"><span class="pin-dot orange"></span>~D9</span></td><td class="pin-connects">Orange lead (3-pin plug)</td><td>Sends angle pulses (0°–180°) from pin 9.</td></tr>
      </tbody>
    </table>
  `,
  exampleHtml: `
    <h2 class="card-main-title">HOW THE CODE WORKS</h2>
    <div class="example-steps">
      <div class="example-step l7-guide-step" data-highlight-part="wireServoD9"><span class="step-num">5</span><span><code>#include &lt;Servo.h&gt;</code> loads the Servo library; <code>myServo.attach(9)</code> links pin 9, and <code>myServo.write(a)</code> moves the horn to angle <code>a</code>.</span></div>
      <div class="example-step l7-guide-step" data-highlight-part="servo"><span class="step-num">6</span><span>Press <strong>Run</strong> to sweep smoothly from <code>0°</code> to <code>180°</code> and back.</span></div>
      <div class="example-step l7-guide-step" data-highlight-part="servo"><span class="step-num">7</span><span><strong>Challenge:</strong> Click the servo, stop it at <code>90°</code>, then adjust the sweep speed!</span></div>
    </div>
  `,
  specsHtml: `
    <h2 class="card-main-title">SPECIFICATIONS</h2>
    <div class="spec-cards-grid">
      <div class="spec-box"><span class="spec-box-label">ACTUATOR</span><span class="spec-box-val">SG90 Micro Servo</span></div>
      <div class="spec-box"><span class="spec-box-label">ROTATION</span><span class="spec-box-val">0° – 180°</span></div>
      <div class="spec-box"><span class="spec-box-label">POWER</span><span class="spec-box-val">5V DC (common GND)</span></div>
      <div class="spec-box"><span class="spec-box-label">SIGNAL</span><span class="spec-box-val">Pin ~D9 (Servo.h)</span></div>
    </div>
    <p class="card-desc" style="margin-top:10px;"><strong>Note:</strong> On an Arduino Uno, <code>Servo.h</code> uses Timer1 and disables <code>analogWrite()</code> on pins <strong>9</strong> and <strong>10</strong>.</p>
  `,
  editorHtml: `<span class="ln">1</span>  <span class="kw">#include</span> <span class="str">&lt;Servo.h&gt;</span>
<span class="ln">2</span>  <span class="kw">Servo</span> myServo;
<span class="ln">3</span>  
<span class="ln">4</span>  <span class="kw">void</span> <span class="fn">setup</span>() {
<span class="ln">5</span>    myServo.<span class="fn">attach</span>(<span class="num">9</span>);
<span class="ln">6</span>  }
<span class="ln">7</span>  
<span class="ln">8</span>  <span class="kw">void</span> <span class="fn">loop</span>() {
<span class="code-line" id="line-high"><span class="ln">9</span>    <span class="kw">for</span> (<span class="kw">int</span> a = <span class="num">0</span>; a &lt;= <span class="num">180</span>; a++) { myServo.<span class="fn">write</span>(a); <span class="fn">delay</span>(<span class="num" id="code-servo-delay-up">15</span>); }</span>
<span class="code-line" id="line-low"><span class="ln">10</span>   <span class="kw">for</span> (<span class="kw">int</span> a = <span class="num">180</span>; a &gt;= <span class="num">0</span>; a--) { myServo.<span class="fn">write</span>(a); <span class="fn">delay</span>(<span class="num" id="code-servo-delay-down">15</span>); }</span>
<span class="ln">11</span> }`
};

export interface Lesson7Anchors {
  gnd: THREE.Object3D;
  v5: THREE.Object3D;
  d9: THREE.Object3D;
  servo: THREE.Object3D;
}

export function buildLesson7CalloutCards(anchors: Lesson7Anchors): CircuitCalloutConfig[] {
  return [
    { anchor: 'l7-gnd', anchorObj: anchors.gnd, badgeId: 'card-l7-gnd', x: -505, y: -290, w: 215, side: 'bottom', at: 155, leg: 28, ring: true },
    { anchor: 'l7-5v', anchorObj: anchors.v5, badgeId: 'card-l7-5v', x: -245, y: -305, w: 210, side: 'bottom', at: 110, leg: 34, ring: true },
    { anchor: 'l7-d9', anchorObj: anchors.d9, badgeId: 'card-l7-d9', x: 25, y: -295, w: 220, side: 'bottom', at: 105, leg: 36, ring: true },
    { anchor: 'l7-servo', anchorObj: anchors.servo, badgeId: 'card-l7-servo', x: 250, y: -275, w: 225, side: 'bottom', at: 95, leg: 40, ring: true }
  ];
}
