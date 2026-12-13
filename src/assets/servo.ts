import * as THREE from 'three';

function createRoundedRectShape(width: number, depth: number, radius: number): THREE.Shape {
  const hw = width / 2;
  const hd = depth / 2;
  const r = Math.min(radius, hw, hd);
  const shape = new THREE.Shape();
  shape.moveTo(-hw + r, -hd);
  shape.lineTo(hw - r, -hd);
  shape.quadraticCurveTo(hw, -hd, hw, -hd + r);
  shape.lineTo(hw, hd - r);
  shape.quadraticCurveTo(hw, hd, hw - r, hd);
  shape.lineTo(-hw + r, hd);
  shape.quadraticCurveTo(-hw, hd, -hw, hd - r);
  shape.lineTo(-hw, -hd + r);
  shape.quadraticCurveTo(-hw, -hd, -hw + r, -hd);
  return shape;
}

function createNotchedFlangeShape(totalLen: number, width: number, radius: number): THREE.Shape {
  const hl = totalLen / 2;
  const hw = width / 2;
  const r = Math.min(radius, hw);
  const notchR = 1.15;
  const notchDepth = 2.4;

  const shape = new THREE.Shape();
  shape.moveTo(-hl + r, -hw);
  shape.lineTo(hl - r, -hw);
  shape.quadraticCurveTo(hl, -hw, hl, -hw + r);
  // Right short edge with U-notch screw hole
  shape.lineTo(hl, -notchR);
  shape.lineTo(hl - notchDepth, -notchR);
  shape.absarc(hl - notchDepth, 0, notchR, -Math.PI / 2, Math.PI / 2, true);
  shape.lineTo(hl, notchR);
  shape.lineTo(hl, hw - r);
  shape.quadraticCurveTo(hl, hw, hl - r, hw);
  // Top edge
  shape.lineTo(-hl + r, hw);
  shape.quadraticCurveTo(-hl, hw, -hl, hw - r);
  // Left short edge with U-notch screw hole
  shape.lineTo(-hl, notchR);
  shape.lineTo(-hl + notchDepth, notchR);
  shape.absarc(-hl + notchDepth, 0, notchR, Math.PI / 2, -Math.PI / 2, true);
  shape.lineTo(-hl, -notchR);
  shape.lineTo(-hl, -hw + r);
  shape.quadraticCurveTo(-hl, -hw, -hl + r, -hw);
  return shape;
}

function createHornShape(hubR: number, tipR: number, length: number): THREE.Shape {
  const shape = new THREE.Shape();
  const angle = Math.asin((hubR - tipR) / length);
  shape.absarc(0, 0, hubR, Math.PI / 2 - angle, -Math.PI / 2 + angle, false);
  shape.absarc(length, 0, tipR, -Math.PI / 2 + angle, Math.PI / 2 - angle, false);
  shape.closePath();
  return shape;
}

function createSideLabelTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#141b2d';
  ctx.fillRect(0, 0, 512, 256);

  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, 496, 240);

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 92px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('SG90', 256, 98);

  ctx.fillStyle = '#93c5fd';
  ctx.font = 'bold 42px sans-serif';
  ctx.fillText('MICRO SERVO', 256, 178);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createHornTopTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 192;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 512, 192);

  // Row of small mounting holes along the arm
  ctx.fillStyle = '#475569';
  for (const hx of [235, 295, 355, 415, 468]) {
    ctx.beginPath();
    ctx.arc(hx, 96, 10, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createScrewTopTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#d4d8e0';
  ctx.fillRect(0, 0, 128, 128);

  // Cross-head (+) Phillips recess
  ctx.fillStyle = '#475569';
  ctx.fillRect(54, 24, 20, 80);
  ctx.fillRect(24, 54, 80, 20);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Builds an opaque SG90 9g micro servo (22.8 x 12.2 x 22.7 mm) with rounded edges,
 * thin seam lines, notched mounting tabs on both short sides, dark "SG90 MICRO SERVO"
 * side label, raised gear boss + smaller bump, white splined shaft, thicker white
 * tapered horn with holes & cross-head screw, and a flat 3-wire ribbon + single 3-pin connector.
 */
export function buildServo(): THREE.Group {
  const group = new THREE.Group();

  const sg90BlueMat = new THREE.MeshStandardMaterial({
    color: '#1f5fbf',
    roughness: 0.36,
    metalness: 0.06
  });

  const seamBlueMat = new THREE.MeshStandardMaterial({
    color: '#133e82',
    roughness: 0.55,
    metalness: 0.05
  });

  const hornMat = new THREE.MeshStandardMaterial({
    color: '#f8fafc',
    roughness: 0.34,
    metalness: 0.04
  });

  const shaftMat = new THREE.MeshStandardMaterial({
    color: '#eef2f6',
    roughness: 0.38,
    metalness: 0.05
  });

  // 1. Opaque SG90 body (22.8 mm along Z, 12.2 mm along X, 22.7 mm tall Y)
  const bodyShape = createRoundedRectShape(12.2, 22.8, 1.2);
  const seamShape = createRoundedRectShape(11.8, 22.4, 1.0);

  const makeSection = (height: number, yBottom: number, mat: THREE.Material) => {
    const geo = new THREE.ExtrudeGeometry(bodyShape, {
      depth: height,
      bevelEnabled: true,
      bevelThickness: 0.16,
      bevelSize: 0.14,
      bevelSegments: 2,
      curveSegments: 10
    });
    geo.rotateX(-Math.PI / 2);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.y = yBottom;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  };

  // Bottom cap (0 -> 4.3 mm)
  group.add(makeSection(4.0, 0.16, sg90BlueMat));
  // Middle body (4.5 -> 17.8 mm)
  group.add(makeSection(13.0, 4.66, sg90BlueMat));
  // Top gear case (18.0 -> 22.7 mm)
  group.add(makeSection(4.4, 18.14, sg90BlueMat));

  // Recessed dark-blue inner spine visible as thin seam lines at y ≈ 4.4 and y ≈ 17.9
  const coreGeo = new THREE.ExtrudeGeometry(seamShape, {
    depth: 21.8,
    bevelEnabled: false,
    curveSegments: 8
  });
  coreGeo.rotateX(-Math.PI / 2);
  const coreMesh = new THREE.Mesh(coreGeo, seamBlueMat);
  coreMesh.position.y = 0.4;
  group.add(coreMesh);

  // 2. Mounting tabs on both short sides (total span 32.4 mm along Z), each with a notched screw hole
  const tabShape = createNotchedFlangeShape(32.4, 12.2, 1.0);
  const tabGeo = new THREE.ExtrudeGeometry(tabShape, {
    depth: 2.2,
    bevelEnabled: true,
    bevelThickness: 0.12,
    bevelSize: 0.1,
    bevelSegments: 2,
    curveSegments: 10
  });
  tabGeo.rotateX(-Math.PI / 2);
  tabGeo.rotateY(Math.PI / 2);
  const tabs = new THREE.Mesh(tabGeo, sg90BlueMat);
  tabs.position.y = 15.6;
  tabs.castShadow = true;
  tabs.receiveShadow = true;
  group.add(tabs);

  // 3. Dark side labels reading "SG90 MICRO SERVO" on both long faces (+X visible from home view, -X on opposite side)
  const labelMat = new THREE.MeshStandardMaterial({
    map: createSideLabelTexture(),
    roughness: 0.55,
    metalness: 0.04
  });
  const labelGeo = new THREE.PlaneGeometry(15.5, 8.2);
  const labelLeft = new THREE.Mesh(labelGeo, labelMat);
  labelLeft.position.set(-6.32, 11.2, 0);
  labelLeft.rotation.y = -Math.PI / 2;
  group.add(labelLeft);

  const labelRight = new THREE.Mesh(labelGeo, labelMat);
  labelRight.position.set(6.32, 11.2, 0);
  labelRight.rotation.y = Math.PI / 2;
  group.add(labelRight);

  // 4. Top raised gear boss near -Z end + smaller round bump beside it
  const gearBoss = new THREE.Mesh(new THREE.CylinderGeometry(5.85, 5.95, 4.1, 28), sg90BlueMat);
  gearBoss.position.set(0, 24.6, -5.2);
  gearBoss.castShadow = true;
  gearBoss.receiveShadow = true;
  group.add(gearBoss);

  const gearBump = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.7, 3.1, 22), sg90BlueMat);
  gearBump.position.set(0, 24.1, 1.6);
  gearBump.castShadow = true;
  group.add(gearBump);

  // 5. White splined output shaft
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(2.35, 2.35, 3.0, 20), shaftMat);
  shaft.position.set(0, 27.6, -5.2);
  shaft.castShadow = true;
  group.add(shaft);

  // 6. Thicker white horn (~1.5 mm) seated firmly on shaft with no gap
  const hornPivot = new THREE.Group();
  hornPivot.position.set(0, 28.9, -5.2);
  group.add(hornPivot);

  const hornHubCollar = new THREE.Mesh(new THREE.CylinderGeometry(3.75, 3.85, 1.6, 24), hornMat);
  hornHubCollar.position.y = -0.35;
  hornHubCollar.castShadow = true;
  hornPivot.add(hornHubCollar);

  const hornShape = createHornShape(3.8, 1.85, 15.2);
  const hornGeo = new THREE.ExtrudeGeometry(hornShape, {
    depth: 1.5,
    bevelEnabled: true,
    bevelThickness: 0.14,
    bevelSize: 0.12,
    bevelSegments: 2,
    curveSegments: 16
  });
  hornGeo.rotateX(-Math.PI / 2);
  const hornArm = new THREE.Mesh(hornGeo, hornMat);
  hornArm.position.y = -0.25;
  hornArm.castShadow = true;
  hornPivot.add(hornArm);

  // Clean hole-row decal on top of horn (avoids tiny overlapping cylinders turning black in OutlinePass)
  const hornDecalMat = new THREE.MeshStandardMaterial({
    map: createHornTopTexture(),
    roughness: 0.35,
    metalness: 0.04
  });
  const hornDecal = new THREE.Mesh(new THREE.PlaneGeometry(14.5, 3.2), hornDecalMat);
  hornDecal.rotation.x = -Math.PI / 2;
  hornDecal.position.set(8.8, 1.42, 0);
  hornPivot.add(hornDecal);

  // Metal cross-head centre screw
  const screwSideMat = new THREE.MeshStandardMaterial({ color: '#cfd5de', roughness: 0.25, metalness: 0.82 });
  const screwTopMat = new THREE.MeshStandardMaterial({ map: createScrewTopTexture(), roughness: 0.28, metalness: 0.72 });
  const screw = new THREE.Mesh(
    new THREE.CylinderGeometry(1.25, 1.25, 0.55, 18),
    [screwSideMat, screwTopMat, screwSideMat]
  );
  screw.position.set(0, 1.48, 0);
  hornPivot.add(screw);

  group.userData.hornPivot = hornPivot;
  setServoAngle(group, 0);
  return group;
}

/**
 * Sets the SG90 horn angle in degrees (clamped to 0..180).
 * Only the hornPivot rotates around the output shaft axis.
 */
export function setServoAngle(group: THREE.Group, angleDeg: number): void {
  const pivot = group.userData.hornPivot as THREE.Group | undefined;
  if (!pivot) return;
  const clamped = Math.max(0, Math.min(180, angleDeg));
  pivot.rotation.y = THREE.MathUtils.degToRad(clamped);
}

export interface ServoLeadResult {
  group: THREE.Group;
  plugPins: {
    brown: THREE.Vector3;
    red: THREE.Vector3;
    orange: THREE.Vector3;
  };
}

/**
 * Builds the flat brown, red, orange 3-wire ribbon leaving the bottom of the +Z short side
 * of the servo, curving smoothly up to ONE black 3-pin connector raised to header height
 * outside the Arduino footprint.
 * Returns the exact 3 connector pin anchors so Uno jumpers start right at those pins.
 */
export function buildServoLead(
  servoOrigin: THREE.Vector3,
  connectorPos: THREE.Vector3
): ServoLeadResult {
  const leadGroup = new THREE.Group();

  // Order along Z on the connector (-2.1, 0, +2.1):
  // Orange (-2.1, toward D9 on -Z), Red (0, middle -> 5V), Brown (+2.1, toward GND1 on +Z)
  const lanes = [
    { key: 'orange', color: '#f0a53a', xOff: -0.95, zOff: -2.1 },
    { key: 'red', color: '#d64a3a', xOff: 0.0, zOff: 0.0 },
    { key: 'brown', color: '#7a5034', xOff: 0.95, zOff: 2.1 }
  ];

  const connCenter = connectorPos.clone();

  for (const l of lanes) {
    const start = new THREE.Vector3(servoOrigin.x + l.xOff, servoOrigin.y + 1.3, servoOrigin.z + 11.4);
    const floorOut = new THREE.Vector3(servoOrigin.x + l.xOff, servoOrigin.y + 1.3, servoOrigin.z + 16.5);
    const rise = new THREE.Vector3(
      THREE.MathUtils.lerp(servoOrigin.x + l.xOff, connCenter.x + 5.2, 0.45),
      THREE.MathUtils.lerp(servoOrigin.y + 2.5, connCenter.y, 0.55),
      THREE.MathUtils.lerp(servoOrigin.z + 16.5, connCenter.z + l.zOff, 0.5)
    );
    const end = new THREE.Vector3(connCenter.x + 5.2, connCenter.y, connCenter.z + l.zOff);

    const curve = new THREE.CatmullRomCurve3([start, floorOut, rise, end]);
    const tubeGeo = new THREE.TubeGeometry(curve, 36, 0.46, 10, false);
    const tubeMat = new THREE.MeshStandardMaterial({
      color: l.color,
      roughness: 0.44,
      metalness: 0.04
    });
    const tube = new THREE.Mesh(tubeGeo, tubeMat);
    tube.castShadow = true;
    leadGroup.add(tube);
  }

  // Single black 3-pin Dupont connector housing raised to header height
  const connMat = new THREE.MeshStandardMaterial({
    color: '#1b1f29',
    roughness: 0.52,
    metalness: 0.08
  });
  const connBody = new THREE.Mesh(new THREE.BoxGeometry(10.5, 2.7, 7.6), connMat);
  connBody.position.copy(connCenter);
  connBody.castShadow = true;
  connBody.receiveShadow = true;
  leadGroup.add(connBody);

  // 3 visible metallic pin/socket collars on the -X face where the jumpers join
  const pinMat = new THREE.MeshStandardMaterial({ color: '#d4d8e0', roughness: 0.28, metalness: 0.85 });
  const plugPins = {
    orange: new THREE.Vector3(connCenter.x - 5.4, connCenter.y, connCenter.z - 2.1),
    red: new THREE.Vector3(connCenter.x - 5.4, connCenter.y, connCenter.z),
    brown: new THREE.Vector3(connCenter.x - 5.4, connCenter.y, connCenter.z + 2.1)
  };
  for (const p of [plugPins.orange, plugPins.red, plugPins.brown]) {
    const collar = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.9, 0.9), pinMat);
    collar.position.set(p.x + 0.3, p.y, p.z);
    leadGroup.add(collar);
  }

  return { group: leadGroup, plugPins };
}

/**
 * Builds a clean, low-arc jumper wire starting exactly at the raised 3-pin connector pin,
 * rising above all Uno board components, traveling over the board without crossing,
 * and dropping vertically into a black Dupont plug seated flush on the Uno header.
 */
export function buildServoJumper(
  connectorPin: THREE.Vector3,
  unoHeaderPin: THREE.Vector3,
  color: string,
  archY: number
): THREE.Group {
  const group = new THREE.Group();
  const plugH = 8.5;

  // Seated Dupont plug housing on the Uno header (bottom flush on header top y = unoHeaderPin.y)
  const plugGroup = new THREE.Group();
  plugGroup.position.copy(unoHeaderPin);
  const blackMat = new THREE.MeshStandardMaterial({ color: '#1b1f29', roughness: 0.5, metalness: 0.08 });
  const sleeveMat = new THREE.MeshStandardMaterial({ color, roughness: 0.42 });
  const metalMat = new THREE.MeshStandardMaterial({ color: '#d4d8e0', roughness: 0.25, metalness: 0.85 });

  const housing = new THREE.Mesh(new THREE.BoxGeometry(2.45, plugH, 2.45), blackMat);
  housing.position.y = plugH / 2;
  housing.castShadow = true;
  plugGroup.add(housing);

  const collar = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.4, 2.6), sleeveMat);
  collar.position.y = plugH - 0.7;
  plugGroup.add(collar);

  const pinTip = new THREE.Mesh(new THREE.BoxGeometry(0.6, 1.0, 0.6), metalMat);
  pinTip.position.y = -0.4;
  plugGroup.add(pinTip);
  group.add(plugGroup);

  // Smooth path:
  // 1. Exit horizontally from connector pin (-X)
  // 2. Rise above all Uno components (USB/jack max ~13mm) to archY (19..23mm)
  // 3. Travel over the board to directly above the Uno header plug
  // 4. Drop vertically into the top of the seated plug housing (unoHeaderPin.y + plugH)
  const p0 = connectorPin.clone();
  const p1 = new THREE.Vector3(connectorPin.x - 4.5, Math.max(connectorPin.y + 4.5, archY - 2.0), connectorPin.z);
  const p2 = new THREE.Vector3(
    THREE.MathUtils.lerp(connectorPin.x, unoHeaderPin.x, 0.55),
    archY,
    THREE.MathUtils.lerp(connectorPin.z, unoHeaderPin.z, 0.55)
  );
  const p3 = new THREE.Vector3(unoHeaderPin.x, unoHeaderPin.y + plugH + 4.0, unoHeaderPin.z);
  const p4 = new THREE.Vector3(unoHeaderPin.x, unoHeaderPin.y + plugH, unoHeaderPin.z);

  const curve = new THREE.CatmullRomCurve3([p0, p1, p2, p3, p4]);
  const tubeGeo = new THREE.TubeGeometry(curve, 80, 0.68, 8, false);
  const tubeMat = new THREE.MeshStandardMaterial({ color, roughness: 0.42 });
  const tube = new THREE.Mesh(tubeGeo, tubeMat);
  tube.castShadow = true;
  group.add(tube);

  group.userData.wire = {
    tube,
    count: tubeGeo.index ? tubeGeo.index.count : tubeGeo.attributes.position.count,
    ends: [plugGroup]
  };

  return group;
}
