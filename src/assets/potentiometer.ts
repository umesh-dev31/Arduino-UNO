import * as THREE from 'three';

/**
 * Builds a 3-pin breadboard 10 kΩ rotary potentiometer with a blue housing,
 * 3 silver 2.54 mm-spaced pins, and a rotatable dark charcoal knob with white indicator.
 */
export function buildPotentiometer(): THREE.Group {
  const group = new THREE.Group();

  // Blue square base housing
  const baseMat = new THREE.MeshStandardMaterial({
    color: '#2f5597',
    roughness: 0.45,
    metalness: 0.08
  });
  const base = new THREE.Mesh(new THREE.BoxGeometry(8.2, 4.4, 8.2), baseMat);
  base.position.y = 3.2;
  base.castShadow = true;
  base.receiveShadow = true;
  group.add(base);

  // Dark charcoal collar
  const darkMat = new THREE.MeshStandardMaterial({
    color: '#262a33',
    roughness: 0.55,
    metalness: 0.1
  });
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.4, 1.0, 24), darkMat);
  collar.position.y = 5.8;
  collar.castShadow = true;
  group.add(collar);

  // Rotatable knob group
  const knob = new THREE.Group();
  knob.position.y = 6.3;

  const knobBody = new THREE.Mesh(new THREE.CylinderGeometry(3.5, 3.7, 4.2, 28), darkMat);
  knobBody.position.y = 2.1;
  knobBody.castShadow = true;
  knobBody.receiveShadow = true;
  knob.add(knobBody);

  // Crisp white pointer notch on top of the knob
  const pointerMat = new THREE.MeshStandardMaterial({
    color: '#f8fafc',
    roughness: 0.3,
    metalness: 0.05
  });
  const pointer = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.35, 2.2), pointerMat);
  pointer.position.set(0, 4.25, -1.1);
  knob.add(pointer);

  group.add(knob);

  // 3 silver pins spaced 2.54 mm apart along X
  const pinMat = new THREE.MeshStandardMaterial({
    color: '#cbd5e1',
    roughness: 0.25,
    metalness: 0.85
  });
  const pinGeo = new THREE.BoxGeometry(0.55, 3.0, 0.45);
  for (const px of [-2.54, 0, 2.54]) {
    const pin = new THREE.Mesh(pinGeo, pinMat);
    pin.position.set(px, 0.5, 0);
    group.add(pin);
  }

  group.userData.knob = knob;
  return group;
}

/**
 * Rotates the potentiometer knob according to a 0..1023 analog value (-135° to +135°).
 */
export function setPotentiometerAngle(group: THREE.Group, value: number) {
  const knob = group.userData.knob as THREE.Object3D | undefined;
  if (!knob) return;
  const t = Math.max(0, Math.min(1, value / 1023));
  knob.rotation.y = (0.5 - t) * (Math.PI * 1.5);
}
