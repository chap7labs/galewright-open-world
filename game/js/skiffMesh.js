// GALEWRIGHT — Sculpted brass-and-canvas Land-Skiff, rigging, billowing sail, and articulated explorer rig.

import * as THREE from '../vendor/three.module.min.js';

export function buildExplorerModel(parent) {
  const root = new THREE.Group();
  const cloakMat = new THREE.MeshStandardMaterial({ color: '#b6362c', roughness: 0.78 });
  const tunicMat = new THREE.MeshStandardMaterial({ color: '#efe3c6', roughness: 0.84 });
  const brassMat = new THREE.MeshStandardMaterial({ color: '#d09736', metalness: 0.65, roughness: 0.32 });
  const darkMat = new THREE.MeshStandardMaterial({ color: '#2d1d12', roughness: 0.88 });

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.50, 0.68, 1.58, 10), tunicMat);
  torso.position.y = 2.02; torso.castShadow = true; root.add(torso);
  const poncho = new THREE.Mesh(new THREE.ConeGeometry(1.02, 1.32, 10), cloakMat);
  poncho.position.y = 2.38; poncho.castShadow = true; root.add(poncho);
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.14, 6, 14), brassMat);
  collar.rotation.x = Math.PI / 2; collar.position.y = 2.90; root.add(collar);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.45, 12, 12), new THREE.MeshStandardMaterial({ color: '#dbb089' }));
  head.position.y = 3.24; head.castShadow = true; root.add(head);
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.90, 0.14, 12), cloakMat);
  brim.position.y = 3.55; brim.castShadow = true; root.add(brim);
  const hatTop = new THREE.Mesh(new THREE.ConeGeometry(0.52, 0.88, 10), cloakMat);
  hatTop.position.y = 4.0; hatTop.castShadow = true; root.add(hatTop);

  // Brass wind-compass backpack
  const pack = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.82, 0.42), brassMat);
  pack.position.set(0, 2.35, -0.58); pack.castShadow = true; root.add(pack);
  const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.08, 10), tunicMat);
  dial.rotation.x = Math.PI / 2; dial.position.set(0, 2.48, -0.80); root.add(dial);

  const scarf = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.11, 2.35), cloakMat);
  scarf.position.set(0, 2.86, -1.25); root.add(scarf);

  const legGeo = new THREE.BoxGeometry(0.30, 1.18, 0.30);
  const legL = new THREE.Mesh(legGeo, darkMat); legL.position.set(-0.24, 0.68, 0); legL.castShadow = true;
  const legR = new THREE.Mesh(legGeo, darkMat); legR.position.set(0.24, 0.68, 0); legR.castShadow = true;
  const armGeo = new THREE.BoxGeometry(0.24, 1.02, 0.24);
  const armL = new THREE.Mesh(armGeo, cloakMat); armL.position.set(-0.70, 2.20, 0.22);
  const armR = new THREE.Mesh(armGeo, cloakMat); armR.position.set(0.70, 2.20, 0.22);
  root.add(legL, legR, armL, armR);

  parent.add(root);
  return { root, legL, legR, armL, armR, scarf };
}

function buildCurvedSailGeo(width, height, curveDepth, segs = 10) {
  const geo = new THREE.PlaneGeometry(width, height, segs, segs);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const u = Math.max(0, Math.min(1, (pos.getX(i) + width * 0.5) / width));
    const v = Math.max(0, Math.min(1, (pos.getY(i) + height * 0.5) / height));
    const taper = 1 - Math.pow(v, 1.15) * 0.88;
    const x = u * width * taper;
    const y = v * height;
    const billow = Math.sin(u * Math.PI) * Math.sin((1 - v * 0.35) * Math.PI * 0.72) * curveDepth;
    pos.setXYZ(i, x, y, billow);
  }
  geo.computeVertexNormals();
  return geo;
}

export function buildSkiffModel(scene, textures, variant = 'player') {
  const isRival = variant === 'rival';
  const root = new THREE.Group();
  const hullMat = isRival
    ? new THREE.MeshStandardMaterial({ color: '#241a24', roughness: 0.58, metalness: 0.28 })
    : new THREE.MeshStandardMaterial({ map: textures.woodPlank, roughness: 0.70 });
  const brassMat = isRival
    ? new THREE.MeshStandardMaterial({ color: '#8f2930', metalness: 0.62, roughness: 0.34 })
    : new THREE.MeshStandardMaterial({ color: '#e0a53e', metalness: 0.68, roughness: 0.26 });
  const darkBrass = new THREE.MeshStandardMaterial({ color: isRival ? '#1d141c' : '#5c3c16', metalness: 0.55, roughness: 0.42 });
  const sailMat = new THREE.MeshStandardMaterial({
    map: isRival ? textures.rivalSail : textures.sailcloth,
    emissive: isRival ? '#360910' : '#632806',
    emissiveIntensity: isRival ? 0.16 : 0.22,
    side: THREE.DoubleSide,
    roughness: 0.60,
  });
  const jibMat = new THREE.MeshStandardMaterial({ map: isRival ? textures.rivalSail : textures.jibCloth, side: THREE.DoubleSide, roughness: 0.66 });
  const ropeMat = new THREE.LineBasicMaterial({ color: isRival ? '#201016' : '#3b2817' });

  // Tapered stepped clinker hull profile extruded cleanly
  const hullShape = new THREE.Shape();
  hullShape.moveTo(-4.4, -1.05);
  hullShape.lineTo(3.2, -1.45);
  hullShape.quadraticCurveTo(6.6, -0.75, 7.6, 0);
  hullShape.quadraticCurveTo(6.6, 0.75, 3.2, 1.45);
  hullShape.lineTo(-4.4, 1.05);
  hullShape.closePath();
  const hullGeo = new THREE.ExtrudeGeometry(hullShape, { depth: 1.18, bevelEnabled: true, bevelThickness: 0.22, bevelSize: 0.16, bevelSegments: 2 });
  hullGeo.rotateX(Math.PI / 2);
  hullGeo.rotateY(-Math.PI / 2);
  const hull = new THREE.Mesh(hullGeo, hullMat);
  hull.position.set(0, 1.85, -0.6);
  hull.castShadow = true; hull.receiveShadow = true;
  root.add(hull);

  // Brass gunwale trim & swept bowsprit
  const bowsprit = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.24, 5.2, 8), brassMat);
  bowsprit.rotation.x = Math.PI / 2 - 0.14;
  bowsprit.position.set(0, 2.08, 7.6);
  bowsprit.castShadow = true;
  root.add(bowsprit);

  // Curved twin brass outrigger runners + arched crossbeams (signature Land-Skiff silhouette!)
  for (const side of [-1, 1]) {
    const sx = side * 3.45;
    const runnerCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx, 0.72, 4.9),
      new THREE.Vector3(sx, 0.24, 2.4),
      new THREE.Vector3(sx, 0.22, -2.5),
      new THREE.Vector3(sx, 0.56, -4.6),
    ]);
    const runner = new THREE.Mesh(new THREE.TubeGeometry(runnerCurve, 18, 0.22, 7, false), brassMat);
    runner.castShadow = true;
    root.add(runner);

    const beamCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 1.1, 1.38, 0.8),
      new THREE.Vector3(side * 2.4, 1.18, 0.8),
      new THREE.Vector3(sx, 0.42, 0.8),
    ]);
    const beamF = new THREE.Mesh(new THREE.TubeGeometry(beamCurve, 10, 0.17, 6, false), hullMat);
    const beamR = beamF.clone();
    beamR.position.z = -2.8;
    root.add(beamF, beamR);
  }

  // Spoked rear steering wheel + helm pedestal + compass binnacle
  const helmPost = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 1.65, 8), darkBrass);
  helmPost.position.set(0, 2.55, -2.2);
  root.add(helmPost);
  const helmWheel = new THREE.Group();
  helmWheel.position.set(0, 3.05, -2.0);
  helmWheel.add(new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.08, 7, 18), brassMat));
  for (let sp = 0; sp < 3; sp++) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.07, 0.07), brassMat);
    bar.rotation.z = (sp * Math.PI) / 3;
    helmWheel.add(bar);
  }
  root.add(helmWheel);

  // Strapped courier cargo chest on aft deck
  const crate = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.95, 1.5), hullMat);
  crate.position.set(0, 2.38, -3.55); crate.castShadow = true; root.add(crate);
  const strap = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.99, 0.24), brassMat);
  strap.position.set(0, 2.38, -3.55); root.add(strap);

  // Brass main mast & curved billowing mainsail + jib!
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.30, 13.4, 10), brassMat);
  mast.position.set(0, 8.2, 1.45); mast.castShadow = true; root.add(mast);

  const sailPivot = new THREE.Group();
  sailPivot.position.set(0, 2.55, 1.45);
  const mainSailGeo = buildCurvedSailGeo(6.8, 11.4, 1.55, 10);
  const sailMesh = new THREE.Mesh(mainSailGeo, sailMat);
  sailMesh.castShadow = true;
  sailPivot.add(sailMesh);

  const boom = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 7.1, 7), darkBrass);
  boom.rotation.z = Math.PI / 2 - 0.04;
  boom.position.set(3.4, 0.22, 0.08);
  sailPivot.add(boom);
  root.add(sailPivot);

  // Forward jib sail between bowsprit & upper mast
  const jibPivot = new THREE.Group();
  jibPivot.position.set(0, 2.25, 1.45);
  const jibGeo = buildCurvedSailGeo(4.8, 7.8, 0.82, 8);
  jibGeo.rotateY(Math.PI * 0.52);
  const jibMesh = new THREE.Mesh(jibGeo, jibMat);
  jibMesh.position.set(0, 0.2, 4.9);
  jibMesh.castShadow = true;
  jibPivot.add(jibMesh);
  root.add(jibPivot);

  // Visible rigging lines (forestay, backstay, port/starboard shrouds)
  const rigPairs = [
    [[0, 14.6, 1.45], [0, 2.45, 9.8]],
    [[0, 14.6, 1.45], [0, 2.15, -4.6]],
    [[0, 12.6, 1.45], [-3.25, 0.65, 0.8]],
    [[0, 12.6, 1.45], [3.25, 0.65, 0.8]],
    [[0, 12.6, 1.45], [-1.5, 1.85, -1.8]],
    [[0, 12.6, 1.45], [1.5, 1.85, -1.8]],
  ];
  for (const [a, b] of rigPairs) {
    const lGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(...a), new THREE.Vector3(...b)]);
    root.add(new THREE.Line(lGeo, ropeMat));
  }

  // Masthead wind-tell crimson pennant
  const tellFlag = new THREE.Mesh(
    new THREE.PlaneGeometry(4.4, 1.0),
    new THREE.MeshBasicMaterial({ color: '#cf342a', side: THREE.DoubleSide })
  );
  tellFlag.position.set(0, 14.8, -0.4);
  root.add(tellFlag);

  // Articulated Explorer gripping the helm
  const rider = buildExplorerModel(new THREE.Group());
  rider.root.position.set(0, 1.65, -2.55);
  rider.root.scale.setScalar(0.95);
  rider.armL.rotation.x = -0.95;
  rider.armR.rotation.x = -0.95;
  root.add(rider.root);

  const anchorPin = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.08, 3.4, 6), brassMat);
  anchorPin.position.set(3.55, 0.85, 2.2);
  anchorPin.visible = false;
  root.add(anchorPin);

  scene.add(root);
  return { root, sailPivot, sailMesh, jibPivot, jibMesh, helmWheel, tellFlag, seatedRider: rider.root, riderScarf: rider.scarf, anchorPin };
}
