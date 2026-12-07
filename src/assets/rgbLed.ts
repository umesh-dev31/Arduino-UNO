import * as THREE from 'three';

/**
 * Builds a 5 mm common-cathode RGB LED with frosted translucent dome, rim,
 * 4 splayed legs spaced 2.54 mm apart (Red, GND cathode, Green, Blue), and PointLight.
 */
export function buildRgbLed(height = 9.2): THREE.Group {
  const group = new THREE.Group();

  const lensMat = new THREE.MeshStandardMaterial({
    color: '#f4f0e8',
    roughness: 0.35,
    metalness: 0.02,
    emissive: '#000000',
    emissiveIntensity: 0.05
  });

  // Rim base
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(3.0, 3.0, 1.1, 28), lensMat);
  rim.position.y = height + 0.55;
  rim.castShadow = true;
  group.add(rim);

  // Cylindrical body + hemispherical dome
  const body = new THREE.Mesh(new THREE.CylinderGeometry(2.55, 2.55, 4.5, 28), lensMat);
  body.position.y = height + 3.35;
  body.castShadow = true;
  group.add(body);

  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(2.55, 28, 16, 0, Math.PI * 2, 0, Math.PI * 0.5),
    lensMat
  );
  dome.position.y = height + 5.6;
  dome.castShadow = true;
  group.add(dome);

  // 4 silver splayed legs spanning 4 adjacent breadboard columns (-3.81, -1.27, +1.27, +3.81)
  const legMat = new THREE.MeshStandardMaterial({
    color: '#d0d5dd',
    roughness: 0.28,
    metalness: 0.8
  });
  for (const idx of [-1.5, -0.5, 0.5, 1.5]) {
    const topX = idx * 0.9;
    const botX = idx * 2.54;
    const path = new THREE.CurvePath<THREE.Vector3>();
    path.add(new THREE.LineCurve3(new THREE.Vector3(topX, height, 0), new THREE.Vector3(botX, height - 2.8, 0)));
    path.add(new THREE.LineCurve3(new THREE.Vector3(botX, height - 2.8, 0), new THREE.Vector3(botX, -0.6, 0)));
    const legGeo = new THREE.TubeGeometry(path, 8, 0.26, 6, false);
    const leg = new THREE.Mesh(legGeo, legMat);
    group.add(leg);
  }

  // Real PointLight (no Sprite quad, so OutlinePass never draws a square outline)
  const pointLight = new THREE.PointLight('#ffffff', 0, 38, 1.5);
  pointLight.position.y = height + 4.5;
  group.add(pointLight);

  group.userData.rgbLight = { lensMat, pointLight };
  return group;
}

/**
 * Updates the RGB LED's mixed emissive color and real PointLight illumination.
 */
export function setRgbLedColor(group: THREE.Group, r: number, g: number, b: number, isOn: boolean): void {
  const light = group.userData.rgbLight as {
    lensMat: THREE.MeshStandardMaterial;
    pointLight: THREE.PointLight;
  } | undefined;
  if (!light) return;

  const maxCh = Math.max(r, g, b);
  if (!isOn || maxCh <= 3) {
    light.lensMat.color.set('#f4f0e8');
    light.lensMat.emissive.set('#000000');
    light.lensMat.emissiveIntensity = 0.05;
    light.pointLight.intensity = 0;
    return;
  }

  const col = new THREE.Color(r / 255, g / 255, b / 255);
  const bright = maxCh / 255;
  light.lensMat.color.copy(col).lerp(new THREE.Color('#ffffff'), 0.22);
  light.lensMat.emissive.copy(col);
  light.lensMat.emissiveIntensity = 0.5 + bright * 2.0;
  light.pointLight.color.copy(col);
  light.pointLight.intensity = 1.5 + bright * 18;
}
