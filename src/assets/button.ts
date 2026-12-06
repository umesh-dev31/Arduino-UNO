import * as THREE from 'three';

/**
 * Builds a 6x6 mm tactile SPST push button with dark slate housing,
 * metallic top plate, 4 bent through-hole pins, and a depressable red cap.
 */
export function buildPushButton(): THREE.Group {
  const group = new THREE.Group();

  // Dark charcoal outer housing (9.4 x 3.6 x 9.4 mm, 12 mm tactile style)
  const bodyMat = new THREE.MeshStandardMaterial({
    color: '#262a33',
    roughness: 0.6,
    metalness: 0.08
  });
  const body = new THREE.Mesh(new THREE.BoxGeometry(9.4, 3.6, 9.4), bodyMat);
  body.position.y = 2.6;
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  // Crisp off-white / light-silver inner top plate framed by the dark housing
  const plateMat = new THREE.MeshStandardMaterial({
    color: '#e6eaef',
    roughness: 0.32,
    metalness: 0.15
  });
  const plate = new THREE.Mesh(new THREE.BoxGeometry(7.8, 0.32, 7.8), plateMat);
  plate.position.y = 4.42;
  plate.castShadow = true;
  plate.receiveShadow = true;
  group.add(plate);

  // 4 dark corner rivets on the white plate
  const rivetGeo = new THREE.CylinderGeometry(0.45, 0.48, 0.45, 12);
  const rivetOffsets = [
    [-2.95, -2.95],
    [2.95, -2.95],
    [-2.95, 2.95],
    [2.95, 2.95]
  ];
  for (const [rx, rz] of rivetOffsets) {
    const rivet = new THREE.Mesh(rivetGeo, bodyMat);
    rivet.position.set(rx, 4.52, rz);
    group.add(rivet);
  }

  // Depressable rounded-dome coral-red actuator cap
  const capGroup = new THREE.Group();
  const capMat = new THREE.MeshStandardMaterial({
    color: '#df5344',
    roughness: 0.38,
    metalness: 0.04
  });
  const capBase = new THREE.Mesh(new THREE.CylinderGeometry(2.85, 2.95, 1.55, 28), capMat);
  capBase.position.y = 0.78;
  capBase.castShadow = true;
  capBase.receiveShadow = true;
  capGroup.add(capBase);

  const capDome = new THREE.Mesh(
    new THREE.SphereGeometry(2.85, 28, 16, 0, Math.PI * 2, 0, Math.PI * 0.5),
    capMat
  );
  capDome.scale.set(1, 0.45, 1);
  capDome.position.y = 1.55;
  capDome.castShadow = true;
  capDome.receiveShadow = true;
  capGroup.add(capDome);

  capGroup.position.y = 4.56;
  group.add(capGroup);

  // 4 silver through-hole legs spanning 2.54mm x 7.62mm (across center trench)
  const legMat = new THREE.MeshStandardMaterial({
    color: '#c8cfd8',
    roughness: 0.28,
    metalness: 0.85
  });
  const legGeo = new THREE.BoxGeometry(0.55, 3.2, 0.45);
  const legPositions = [
    [-2.54, 1.0, -3.81],
    [2.54, 1.0, -3.81],
    [-2.54, 1.0, 3.81],
    [2.54, 1.0, 3.81]
  ];
  for (const [lx, ly, lz] of legPositions) {
    const leg = new THREE.Mesh(legGeo, legMat);
    leg.position.set(lx, ly, lz);
    group.add(leg);
  }

  group.userData.cap = capGroup;
  group.userData.capRestY = 4.56;
  group.userData.capPressedY = 3.85;
  return group;
}
