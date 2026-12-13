import * as THREE from 'three';

/**
 * Builds a 12 mm cylindrical passive piezo buzzer with recessed sound hole,
 * "+" polarity mark over the left leg (-3.81 mm -> 16d), "-" leg (+3.81 mm -> 19d),
 * and expanding sound-wave rings that stay hidden when idle (OutlinePass safe).
 */
export function buildBuzzer(): THREE.Group {
  const group = new THREE.Group();

  // 12 mm diameter dark charcoal/black cylindrical housing
  const bodyMat = new THREE.MeshStandardMaterial({
    color: '#1e222a',
    roughness: 0.52,
    metalness: 0.1
  });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(6.0, 6.0, 7.6, 32), bodyMat);
  body.position.y = 4.6;
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  // Subtle top lip ring
  const lipMat = new THREE.MeshStandardMaterial({
    color: '#2b303b',
    roughness: 0.45,
    metalness: 0.12
  });
  const lip = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 5.8, 0.35, 32), lipMat);
  lip.position.y = 8.45;
  group.add(lip);

  // Recessed center sound hole
  const holeMat = new THREE.MeshStandardMaterial({
    color: '#0b0d12',
    roughness: 0.8,
    metalness: 0.05
  });
  const hole = new THREE.Mesh(new THREE.CylinderGeometry(1.65, 1.65, 0.4, 20), holeMat);
  hole.position.y = 8.48;
  group.add(hole);

  // Crisp white "+" polarity mark above the left (+) leg
  const plusMat = new THREE.MeshStandardMaterial({
    color: '#f8fafc',
    roughness: 0.35,
    metalness: 0.05
  });
  const plusH = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.18, 0.42), plusMat);
  plusH.position.set(-3.4, 8.66, 0);
  group.add(plusH);
  const plusV = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.18, 1.7), plusMat);
  plusV.position.set(-3.4, 8.66, 0);
  group.add(plusV);

  // Two silver through-hole legs at -3.81 mm (16d) and +3.81 mm (19d)
  const legMat = new THREE.MeshStandardMaterial({
    color: '#d0d5dd',
    roughness: 0.25,
    metalness: 0.85
  });
  const legGeo = new THREE.BoxGeometry(0.5, 2.2, 0.45);
  for (const lx of [-3.81, 3.81]) {
    const leg = new THREE.Mesh(legGeo, legMat);
    leg.position.set(lx, 0.2, 0);
    group.add(leg);
  }

  // 3 expanding sound-wave rings above the sound hole (visible = false when idle)
  const rings: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) {
    const rMat = new THREE.MeshBasicMaterial({
      color: '#00a8ad',
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const ring = new THREE.Mesh(new THREE.RingGeometry(2.0, 2.55, 32), rMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 9.2;
    ring.visible = false;
    group.add(ring);
    rings.push(ring);
  }

  group.userData.rings = rings;
  return group;
}

/**
 * Animates expanding concentric sound rings while the buzzer tone is active,
 * and hides them (.visible = false) when idle so OutlinePass never outlines them.
 */
export function setBuzzerRinging(group: THREE.Group, active: boolean, timeSeconds = 0): void {
  const rings = group.userData.rings as THREE.Mesh[] | undefined;
  if (!rings) return;

  if (!active) {
    for (const ring of rings) {
      ring.visible = false;
    }
    return;
  }

  for (let i = 0; i < rings.length; i++) {
    const ring = rings[i];
    const phase = ((timeSeconds * 1.9 + i / rings.length) % 1 + 1) % 1;
    ring.visible = true;
    const s = 1.0 + phase * 3.4;
    ring.scale.set(s, s, 1);
    ring.position.y = 9.0 + phase * 5.2;
    (ring.material as THREE.MeshBasicMaterial).opacity = (1 - phase) * 0.72;
  }
}
