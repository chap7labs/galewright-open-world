// GALEWRIGHT — Sculpted brass-and-canvas Land-Skiff, sand-spray wake, rigging, and explorer with Wind-Kite.

import * as THREE from '../vendor/three.module.min.js';

const std = (o) => new THREE.MeshStandardMaterial(o);
const bas = (o) => new THREE.MeshBasicMaterial(o);
const put = (p, geo, mat, x = 0, y = 0, z = 0, cast = false) => {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); if (cast) m.castShadow = true; p.add(m); return m;
};

export function buildExplorerModel(parent) {
  const root = new THREE.Group();
  const cloak = std({ color: '#b6362c', roughness: 0.78 }), tunic = std({ color: '#efe3c6', roughness: 0.84 });
  const brass = std({ color: '#d09736', metalness: 0.65, roughness: 0.32 }), dark = std({ color: '#2d1d12', roughness: 0.88 });

  put(root, new THREE.CylinderGeometry(0.50, 0.68, 1.58, 10), tunic, 0, 2.02, 0, true);
  put(root, new THREE.ConeGeometry(1.02, 1.32, 10), cloak, 0, 2.38, 0, true);
  put(root, new THREE.TorusGeometry(0.56, 0.14, 6, 14), brass, 0, 2.90, 0).rotation.x = Math.PI / 2;
  put(root, new THREE.SphereGeometry(0.45, 12, 12), std({ color: '#dbb089' }), 0, 3.24, 0, true);
  put(root, new THREE.CylinderGeometry(0.82, 0.90, 0.14, 12), cloak, 0, 3.55, 0, true);
  put(root, new THREE.ConeGeometry(0.52, 0.88, 10), cloak, 0, 4.0, 0, true);
  put(root, new THREE.BoxGeometry(0.68, 0.82, 0.42), brass, 0, 2.35, -0.58, true);
  put(root, new THREE.CylinderGeometry(0.22, 0.22, 0.08, 10), tunic, 0, 2.48, -0.80).rotation.x = Math.PI / 2;
  const scarf = put(root, new THREE.BoxGeometry(0.32, 0.11, 2.35), cloak, 0, 2.86, -1.25);

  const legGeo = new THREE.BoxGeometry(0.30, 1.18, 0.30), armGeo = new THREE.BoxGeometry(0.24, 1.02, 0.24);
  const legL = put(root, legGeo, dark, -0.24, 0.68, 0, true), legR = put(root, legGeo, dark, 0.24, 0.68, 0, true);
  const armL = put(root, armGeo, cloak, -0.70, 2.20, 0.22), armR = put(root, armGeo, cloak, 0.70, 2.20, 0.22);

  // Brass-ribbed Wind-Kite: folded pack-spars (on foot) + deployed delta canopy ([G] KITE)
  const wingMat = std({ color: '#ffc848', emissive: '#b85a10', emissiveIntensity: 0.34, side: THREE.DoubleSide, roughness: 0.44 });
  const kiteFolded = new THREE.Group(); kiteFolded.position.set(0, 2.7, -0.78);
  for (const s of [-1, 1]) put(kiteFolded, new THREE.CylinderGeometry(0.05, 0.06, 2.6, 6), brass, s * 0.28, 0.35, 0).rotation.z = s * 0.24;
  put(kiteFolded, new THREE.ConeGeometry(0.26, 2.1, 7), wingMat, 0, 0.45, -0.10); root.add(kiteFolded);

  const kiteWing = new THREE.Group(); kiteWing.position.set(0, 4.65, 0.15); kiteWing.rotation.x = 0.42; kiteWing.scale.setScalar(1.48); kiteWing.visible = false;
  const wShape = new THREE.Shape(); wShape.moveTo(0, 1.45); wShape.lineTo(2.85, -0.95); wShape.lineTo(0, -0.20); wShape.lineTo(-2.85, -0.95); wShape.closePath();
  const wingGeo = new THREE.ExtrudeGeometry(wShape, { depth: 0.12, bevelEnabled: false }); wingGeo.rotateX(-Math.PI / 2);
  put(kiteWing, wingGeo, std({ color: '#ff9e2c', emissive: '#a83410', emissiveIntensity: 0.36, roughness: 0.42 }), 0, 0, 0, true);
  for (const s of [-1, 1]) put(kiteWing, new THREE.CylinderGeometry(0.05, 0.06, 3.4, 6), brass, s * 1.25, 0.05, -0.15).rotation.set(0, s * 0.68, Math.PI / 2);
  put(kiteWing, new THREE.CylinderGeometry(0.04, 0.04, 1.4, 6), brass, 0, -0.95, 0.2).rotation.z = Math.PI / 2;
  root.add(kiteWing); parent.add(root);
  return { root, legL, legR, armL, armR, scarf, kiteFolded, kiteWing };
}

function buildCurvedSailGeo(width, height, curveDepth, segs = 10) {
  const geo = new THREE.PlaneGeometry(width, height, segs, segs), pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const u = Math.max(0, Math.min(1, (pos.getX(i) + width * 0.5) / width)), v = Math.max(0, Math.min(1, (pos.getY(i) + height * 0.5) / height));
    pos.setXYZ(i, u * width * (1 - Math.pow(v, 1.15) * 0.88), v * height, Math.sin(u * Math.PI) * Math.sin((1 - v * 0.35) * Math.PI * 0.72) * curveDepth);
  }
  geo.computeVertexNormals(); return geo;
}

export function buildSkiffModel(scene, textures, variant = 'player') {
  const isRival = variant === 'rival', root = new THREE.Group();
  const hullMat = isRival ? std({ color: '#241a24', roughness: 0.58, metalness: 0.28 }) : std({ map: textures.woodPlank, roughness: 0.70 });
  const brassMat = isRival ? std({ color: '#8f2930', metalness: 0.62, roughness: 0.34 }) : std({ color: '#e0a53e', metalness: 0.68, roughness: 0.26 });
  const darkBrass = std({ color: isRival ? '#1d141c' : '#5c3c16', metalness: 0.55, roughness: 0.42 });
  const sailMat = std({ map: isRival ? textures.rivalSail : textures.sailcloth, emissive: isRival ? '#360910' : '#632806', emissiveIntensity: isRival ? 0.16 : 0.22, side: THREE.DoubleSide, roughness: 0.60 });
  const jibMat = std({ map: isRival ? textures.rivalSail : textures.jibCloth, side: THREE.DoubleSide, roughness: 0.66 });
  const ropeMat = new THREE.LineBasicMaterial({ color: isRival ? '#201016' : '#3b2817' });

  const hs = new THREE.Shape(); hs.moveTo(-4.4, -1.05); hs.lineTo(3.2, -1.45); hs.quadraticCurveTo(6.6, -0.75, 7.6, 0); hs.quadraticCurveTo(6.6, 0.75, 3.2, 1.45); hs.lineTo(-4.4, 1.05); hs.closePath();
  const hullGeo = new THREE.ExtrudeGeometry(hs, { depth: 1.18, bevelEnabled: true, bevelThickness: 0.22, bevelSize: 0.16, bevelSegments: 2 });
  hullGeo.rotateX(Math.PI / 2); hullGeo.rotateY(-Math.PI / 2);
  put(root, hullGeo, hullMat, 0, 1.85, -0.6, true).receiveShadow = true;
  put(root, new THREE.CylinderGeometry(0.11, 0.24, 5.2, 8), brassMat, 0, 2.08, 7.6, true).rotation.x = Math.PI / 2 - 0.14;

  for (const side of [-1, 1]) {
    const sx = side * 3.45;
    put(root, new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(sx, 0.72, 4.9), new THREE.Vector3(sx, 0.24, 2.4), new THREE.Vector3(sx, 0.22, -2.5), new THREE.Vector3(sx, 0.56, -4.6)]), 18, 0.22, 7, false), brassMat, 0, 0, 0, true);
    const beamF = put(root, new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(side * 1.1, 1.38, 0.8), new THREE.Vector3(side * 2.4, 1.18, 0.8), new THREE.Vector3(sx, 0.42, 0.8)]), 10, 0.17, 6, false), hullMat);
    const beamR = beamF.clone(); beamR.position.z = -2.8; root.add(beamR);
  }
  put(root, new THREE.CylinderGeometry(0.16, 0.22, 1.65, 8), darkBrass, 0, 2.55, -2.2);
  const helmWheel = new THREE.Group(); helmWheel.position.set(0, 3.05, -2.0);
  put(helmWheel, new THREE.TorusGeometry(0.68, 0.08, 7, 18), brassMat);
  for (let sp = 0; sp < 3; sp++) put(helmWheel, new THREE.BoxGeometry(1.52, 0.07, 0.07), brassMat).rotation.z = (sp * Math.PI) / 3;
  root.add(helmWheel);

  put(root, new THREE.BoxGeometry(1.65, 0.95, 1.5), hullMat, 0, 2.38, -3.55, true);
  put(root, new THREE.BoxGeometry(1.72, 0.99, 0.24), brassMat, 0, 2.38, -3.55);
  put(root, new THREE.CylinderGeometry(0.16, 0.30, 13.4, 10), brassMat, 0, 8.2, 1.45, true);

  const sailPivot = new THREE.Group(); sailPivot.position.set(0, 2.55, 1.45);
  const sailMesh = put(sailPivot, buildCurvedSailGeo(6.8, 11.4, 1.55, 10), sailMat, 0, 0, 0, true);
  put(sailPivot, new THREE.CylinderGeometry(0.12, 0.14, 7.1, 7), darkBrass, 3.4, 0.22, 0.08).rotation.z = Math.PI / 2 - 0.04;
  root.add(sailPivot);

  const jibPivot = new THREE.Group(); jibPivot.position.set(0, 2.25, 1.45);
  const jibGeo = buildCurvedSailGeo(4.8, 7.8, 0.82, 8); jibGeo.rotateY(Math.PI * 0.52);
  const jibMesh = put(jibPivot, jibGeo, jibMat, 0, 0.2, 4.9, true); root.add(jibPivot);

  for (const [a, b] of [[[0,14.6,1.45],[0,2.45,9.8]],[[0,14.6,1.45],[0,2.15,-4.6]],[[0,12.6,1.45],[-3.25,0.65,0.8]],[[0,12.6,1.45],[3.25,0.65,0.8]],[[0,12.6,1.45],[-1.5,1.85,-1.8]],[[0,12.6,1.45],[1.5,1.85,-1.8]]]) {
    root.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(...a), new THREE.Vector3(...b)]), ropeMat));
  }
  const tellFlag = put(root, new THREE.PlaneGeometry(4.4, 1.0), bas({ color: '#cf342a', side: THREE.DoubleSide }), 0, 14.8, -0.4);
  const rider = buildExplorerModel(new THREE.Group());
  rider.root.position.set(0, 1.65, -2.55); rider.root.scale.setScalar(0.95);
  rider.armL.rotation.x = rider.armR.rotation.x = -0.95; rider.kiteFolded.visible = false; root.add(rider.root);

  const anchorPin = put(root, new THREE.CylinderGeometry(0.20, 0.08, 3.4, 6), brassMat, 3.55, 0.85, 2.2); anchorPin.visible = false;

  // Speed-reactive golden sand-spray wake plumes + curved sail-draft vortex ribbons
  const wakeGroup = new THREE.Group();
  if (!isRival) {
    const sprayMat = bas({ color: '#f8be78', transparent: true, opacity: 0.30, depthWrite: false });
    const trMat = bas({ color: '#ffcf74', transparent: true, opacity: 0.42, depthWrite: false });
    const vMat = bas({ color: '#ffe599', transparent: true, opacity: 0.44, depthWrite: false });
    for (const side of [-1, 1]) {
      for (let p = 0; p < 10; p++) put(wakeGroup, new THREE.SphereGeometry(0.95 + p * 0.32, 7, 7), sprayMat, side * (3.3 + p * 0.28) + Math.sin(p * 0.6) * 0.35, 0.42 + p * 0.32, -4.1 - p * 1.95);
      put(wakeGroup, new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(side * 3.4, 0.35, -4.2), new THREE.Vector3(side * 4.0, 0.7, -11), new THREE.Vector3(side * 5.2, 1.3, -20), new THREE.Vector3(side * 6.8, 1.9, -30)]), 18, 0.24, 5, false), trMat);
    }
    for (const [oy, oz] of [[12.6, -0.5], [7.2, -1.8]]) {
      put(wakeGroup, new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0.4, oy, oz), new THREE.Vector3(2.8, oy + 0.8, oz - 8), new THREE.Vector3(6.2, oy + 1.1, oz - 16), new THREE.Vector3(10.5, oy + 2.0, oz - 25)]), 18, 0.14, 5, false), vMat);
    }
    root.add(wakeGroup);
  }
  scene.add(root);
  return { root, sailPivot, sailMesh, jibPivot, jibMesh, helmWheel, tellFlag, seatedRider: rider.root, riderScarf: rider.scarf, anchorPin, wakeGroup };
}
