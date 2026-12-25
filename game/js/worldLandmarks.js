// GALEWRIGHT — Monumental sunset landmarks, Red Arch turbine crown, wind-cataracts, waystones, and towers.

import * as THREE from '../vendor/three.module.min.js';
import { WORLD_HALF, TOWERS, DISCOVERIES, getLandmarkById } from './worldData.js';
import { getTerrainHeight } from './terrainGeometry.js';

// Flat-topped stepped terracotta canyon buttes & mesas framing the sunset horizon (zero smooth cones!)
export function buildHorizonMesas(scene, sandstoneTex) {
  const matCliff = new THREE.MeshStandardMaterial({ map: sandstoneTex, color: '#ba5a38', roughness: 0.94 });
  const matShelf = new THREE.MeshStandardMaterial({ color: '#9c442c', roughness: 0.96 });
  for (let i = 0; i < 16; i++) {
    const ang = (i / 16) * Math.PI * 2 + 0.18;
    const dist = WORLD_HALF + 105 + (i % 3) * 58;
    const h = 68 + (i % 3) * 26, r = 92 + (i % 4) * 28;
    const g = new THREE.Group();
    const t1 = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.92, r * 1.15, h * 0.38, 7), matShelf);
    t1.position.y = h * 0.16;
    const t2 = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.68, r * 0.80, h * 0.36, 7), matCliff);
    t2.position.y = h * 0.50;
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.56, r * 0.62, h * 0.24, 6), matCliff);
    cap.position.y = h * 0.78;
    g.add(t1, t2, cap);
    g.position.set(Math.cos(ang) * dist, -12, Math.sin(ang) * dist);
    g.rotation.y = ang * 1.7;
    scene.add(g);
  }
}

export function buildHighlandPines(scene) {
  const trunkMat = new THREE.MeshStandardMaterial({ color: '#4c2e1c', roughness: 0.95 });
  const crownMat = new THREE.MeshStandardMaterial({ color: '#274233', roughness: 0.90 });
  const pts = [];
  for (let i = 0; i < 42; i++) {
    const a = i * 2.1, r = 34 + (i % 8) * 20;
    pts.push([175 + Math.cos(a) * r, -185 + Math.sin(a) * r]);
  }
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    if (a > 2.0 && a < 3.0) continue;
    pts.push([75 + Math.cos(a) * (32 + (i % 3) * 11), -95 + Math.sin(a) * (32 + (i % 3) * 11)]);
  }
  for (const [x, z] of pts) {
    const g = new THREE.Group(); g.position.set(x, getTerrainHeight(x, z) - 0.5, z);
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.82, 7.2, 6), trunkMat); tr.position.y = 3.5; g.add(tr);
    for (let k = 0; k < 3; k++) {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(4.8 - k * 1.15, 7.2 - k * 1.1, 6), crownMat);
      cone.position.set(k * 0.42, 6.8 + k * 3.8, -k * 0.25); cone.castShadow = true; g.add(cone);
    }
    scene.add(g);
  }
}

export function renderLandmarks(scene, tex) {
  const brass = new THREE.MeshStandardMaterial({ color: '#e2a740', metalness: 0.68, roughness: 0.28 });
  const darkB = new THREE.MeshStandardMaterial({ color: '#4d3015', metalness: 0.55, roughness: 0.42 });
  const stone = new THREE.MeshStandardMaterial({ map: tex.sandstone, roughness: 0.88 });
  const salt = new THREE.MeshStandardMaterial({ color: '#ede7dc', roughness: 0.68 });
  const glass = new THREE.MeshStandardMaterial({ color: '#58d0e4', emissive: '#1e6e88', emissiveIntensity: 0.45, metalness: 0.48, roughness: 0.10 });
  const red = new THREE.MeshStandardMaterial({ color: '#c43628', side: THREE.DoubleSide, roughness: 0.72 });

  // 1. MONUMENTAL GREAT RED ARCH + Colossal Spinning Brass Turbine Crown + Molten-Gold Wind-Cataract!
  const archLm = getLandmarkById('great_red_arch');
  const archY = getTerrainHeight(archLm.x, archLm.z);
  const archG = new THREE.Group();
  archG.position.set(archLm.x, archY - 2, archLm.z);
  archG.rotation.y = -0.35;
  const span = new THREE.Mesh(new THREE.TorusGeometry(52, 12.5, 10, 32, Math.PI), stone);
  span.position.y = 18; span.scale.set(1.12, 1.32, 0.88); span.castShadow = true; archG.add(span);
  for (const sx of [-55, 55]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(12, 22, 46, 8), stone);
    leg.position.set(sx, 18, 0); leg.castShadow = true; archG.add(leg);
    // Flanking weathered canyon wind-banners on arch piers
    const bPole = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.55, 22, 6), darkB);
    bPole.position.set(sx * 0.88, 44, 8); archG.add(bPole);
    const bFlag = new THREE.Mesh(new THREE.PlaneGeometry(14, 4.2), red);
    bFlag.position.set(sx * 0.88 + 6.5, 51, 8); archG.add(bFlag);
  }
  // Colossal spinning brass anemometer/turbine crown perched atop the Arch apex!
  const crownBase = new THREE.Mesh(new THREE.CylinderGeometry(5.5, 8.5, 12, 8), darkB);
  crownBase.position.set(0, 96, 0); archG.add(crownBase);
  const archTurbine = new THREE.Group();
  archTurbine.position.set(0, 106, 6);
  archTurbine.add(new THREE.Mesh(new THREE.TorusGeometry(15.5, 1.1, 8, 28), brass));
  for (let b = 0; b < 6; b++) {
    const a = (b * Math.PI) / 3;
    const spk = new THREE.Mesh(new THREE.BoxGeometry(2.4, 30, 0.5), brass);
    spk.rotation.z = a; archTurbine.add(spk);
    const cup = new THREE.Mesh(new THREE.ConeGeometry(2.6, 5.5, 6), red);
    cup.position.set(Math.sin(a) * 15.5, Math.cos(a) * 15.5, 0.8); cup.rotation.z = a;
    archTurbine.add(cup);
  }
  archG.add(archTurbine);
  // Luminous molten-gold wind-cataract ribbons cascading visibly through the arch pass
  const cataracts = [];
  for (let c = 0; c < 5; c++) {
    const ox = (c - 2) * 14;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(ox, 74 - Math.abs(ox) * 0.35, -45),
      new THREE.Vector3(ox * 0.85, 42, -5),
      new THREE.Vector3(ox * 0.9, 16, 48),
      new THREE.Vector3(ox * 1.15, 8, 115),
    ]);
    const mat = new THREE.MeshBasicMaterial({ color: c % 2 === 0 ? '#ffe184' : '#ffaa33', transparent: true, opacity: 0.66, depthWrite: false });
    const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 1.25 - Math.abs(c - 2) * 0.16, 6, false), mat);
    archG.add(mesh); cataracts.push(mesh);
  }
  scene.add(archG);

  // 2. MONUMENTAL GLASS CITADEL — Tall slender glowing turquoise-and-gold sunset spires
  const citLm = getLandmarkById('glass_citadel');
  const citG = new THREE.Group();
  citG.position.set(citLm.x, getTerrainHeight(citLm.x, citLm.z) - 2, citLm.z);
  const pl = new THREE.Mesh(new THREE.CylinderGeometry(30, 42, 18, 8), salt); pl.position.y = 9; citG.add(pl);
  const plRing = new THREE.Mesh(new THREE.TorusGeometry(33, 1.3, 6, 24), brass);
  plRing.rotation.x = Math.PI / 2; plRing.position.y = 18; citG.add(plRing);
  for (const [ox, oz, h, r] of [[0, 0, 122, 8.8], [-17, 10, 82, 5.8], [18, -8, 92, 6.2], [7, 20, 62, 4.8], [-11, -16, 70, 5.0]]) {
    const sp = new THREE.Mesh(new THREE.ConeGeometry(r, h, 6), glass);
    sp.position.set(ox, 16 + h * 0.5, oz); sp.castShadow = true; citG.add(sp);
    const rg = new THREE.Mesh(new THREE.TorusGeometry(r * 0.94, 0.95, 6, 18), brass);
    rg.rotation.x = Math.PI / 2; rg.position.set(ox, 20 + h * 0.38, oz); citG.add(rg);
    const tip = new THREE.Mesh(new THREE.OctahedronGeometry(r * 0.36, 0), brass);
    tip.position.set(ox, 17 + h, oz); citG.add(tip);
  }
  scene.add(citG);

  // 3. Mid-Ground Pull-Forward Sandstone Waystones, Arched Wind-Ribs & Spinning Trail-Vanes along Fast Lane!
  const trailVanes = [];
  const wsPts = [[-54, 212], [-96, 184], [-136, 158], [-176, 142], [-22, 162], [-84, 118]];
  wsPts.forEach(([wx, wz], idx) => {
    const wy = getTerrainHeight(wx, wz);
    const wg = new THREE.Group(); wg.position.set(wx, wy - 0.6, wz); wg.rotation.y = -0.45;
    if (idx % 2 === 0) {
      // Arched sandstone wind-rib portal flanking the trail
      const rib = new THREE.Mesh(new THREE.TorusGeometry(8.5, 1.35, 6, 16, Math.PI), stone);
      rib.position.y = 3.5; rib.castShadow = true; wg.add(rib);
    } else {
      // Tall weathered waystone obelisk + spinning brass trail-vane
      const ob = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 2.2, 14, 6), stone);
      ob.position.y = 7; ob.castShadow = true; wg.add(ob);
    }
    const vane = new THREE.Group(); vane.position.set(0, 14.5, 0);
    vane.add(new THREE.Mesh(new THREE.BoxGeometry(0.4, 3.2, 7.5), brass));
    vane.add(new THREE.Mesh(new THREE.PlaneGeometry(5.5, 1.6), red));
    wg.add(vane); trailVanes.push(vane);
    scene.add(wg);
  });

  // 4. Salt Amphitheater, Broken Aqueduct, Sun-Dial Cairn, Old Ferry Mast, Whispering Spire, Signal Kiln
  const ampLm = getLandmarkById('salt_amphitheater');
  const ampG = new THREE.Group(); ampG.position.set(ampLm.x, getTerrainHeight(ampLm.x, ampLm.z), ampLm.z);
  for (let k = 0; k < 3; k++) {
    const r = new THREE.Mesh(new THREE.TorusGeometry(30 - k * 8, 2.5, 8, 32), salt);
    r.rotation.x = Math.PI / 2; r.position.y = 2.4 + k * 2.2; ampG.add(r);
  }
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2;
    const fin = new THREE.Mesh(new THREE.BoxGeometry(1.6, 18, 6), brass);
    fin.position.set(Math.cos(a) * 32, 9, Math.sin(a) * 32); fin.rotation.y = -a; ampG.add(fin);
  }
  scene.add(ampG);

  const aqLm = getLandmarkById('broken_aqueduct');
  const aqG = new THREE.Group(); aqG.position.set(aqLm.x, getTerrainHeight(aqLm.x, aqLm.z), aqLm.z); aqG.rotation.y = -0.35;
  for (const k of [-2, -1, 0, 2]) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(6, 26, 7), stone); p.position.set(k * 16, 13, 0); p.castShadow = true; aqG.add(p);
  }
  const dk = new THREE.Mesh(new THREE.BoxGeometry(74, 4, 8), stone); dk.position.set(-4, 26, 0); aqG.add(dk); scene.add(aqG);

  const sdLm = getLandmarkById('sundial_cairn');
  const sdG = new THREE.Group(); sdG.position.set(sdLm.x, getTerrainHeight(sdLm.x, sdLm.z), sdLm.z);
  sdG.add(new THREE.Mesh(new THREE.CylinderGeometry(14, 16, 2.6, 16), salt));
  const gn = new THREE.Mesh(new THREE.BoxGeometry(1.8, 28, 8), brass); gn.position.y = 12; gn.rotation.z = -0.38; sdG.add(gn); scene.add(sdG);

  const mLm = getLandmarkById('old_ferry_mast');
  const mG = new THREE.Group(); mG.position.set(mLm.x, getTerrainHeight(mLm.x, mLm.z), mLm.z);
  const pl2 = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.5, 42, 8), darkB); pl2.position.y = 19; pl2.rotation.z = 0.22; mG.add(pl2);
  const rag = new THREE.Mesh(new THREE.PlaneGeometry(18, 9), red); rag.position.set(-3, 23, 0.5); mG.add(rag); scene.add(mG);

  const spLm = getLandmarkById('whispering_spire');
  const spG = new THREE.Group(); spG.position.set(spLm.x, getTerrainHeight(spLm.x, spLm.z), spLm.z);
  const mo = new THREE.Mesh(new THREE.CylinderGeometry(2.5, 9, 68, 6), salt); mo.position.y = 32; mo.castShadow = true; spG.add(mo);
  const ha = new THREE.Mesh(new THREE.TorusGeometry(8.5, 1.1, 6, 18), brass); ha.position.y = 50; spG.add(ha); scene.add(spG);

  const kLm = getLandmarkById('signal_kiln');
  const kG = new THREE.Group(); kG.position.set(kLm.x, getTerrainHeight(kLm.x, kLm.z), kLm.z);
  const hearth = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 7.6, 8.8, 9), stone); hearth.position.y = 4.2; hearth.castShadow = true; kG.add(hearth);
  const embers = new THREE.Mesh(new THREE.SphereGeometry(2.8, 10, 10), new THREE.MeshBasicMaterial({ color: '#ffae38' }));
  embers.position.y = 8.6; kG.add(embers);
  const kilnLight = new THREE.PointLight('#ff8b2e', 3.5, 60); kilnLight.position.set(0, 12, 0); kG.add(kilnLight);
  scene.add(kG);

  // 5. Four Interactive Brass Wind-Vane Towers
  const towerVisuals = {};
  for (const t of TOWERS) {
    const tg = new THREE.Group(); tg.position.set(t.x, getTerrainHeight(t.x, t.z), t.z);
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(8.6, t.baseRadius, t.deckHeight, 10), stone);
    ped.position.y = t.deckHeight * 0.5; ped.castShadow = true; ped.receiveShadow = true; tg.add(ped);
    for (let s = 0; s < 16; s++) {
      const f = s / 15, a = t.rampAngle + f * Math.PI * 1.45, rad = t.baseRadius * 0.86 - f * 5.2;
      const st = new THREE.Mesh(new THREE.BoxGeometry(4.6, 1.4, 3.2), stone);
      st.position.set(Math.cos(a) * rad, f * t.deckHeight - 0.3, Math.sin(a) * rad); st.rotation.y = -a; tg.add(st);
    }
    const deck = new THREE.Mesh(new THREE.CylinderGeometry(8.9, 8.9, 1.0, 12), darkB);
    deck.position.y = t.deckHeight; deck.receiveShadow = true; tg.add(deck);
    const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.72, 2.8, 8), darkB);
    stand.position.set(0, t.deckHeight + 1.4, 3.8); tg.add(stand);
    const wheel = new THREE.Group(); wheel.position.set(0, t.deckHeight + 2.8, 4.3);
    wheel.add(new THREE.Mesh(new THREE.TorusGeometry(2.15, 0.29, 8, 20), brass));
    for (let sp = 0; sp < 4; sp++) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(5.0, 0.28, 0.28), brass); bar.rotation.z = (sp * Math.PI) / 4; wheel.add(bar);
    }
    tg.add(wheel);

    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.60, 0.90, 26, 8), brass);
    mast.position.set(-1.8, t.deckHeight + 13, -2.0); mast.castShadow = true; tg.add(mast);
    const vanePivot = new THREE.Group(); vanePivot.position.set(-1.8, t.deckHeight + 23, -2.0);
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.6, 8.5, 16), red); tail.position.z = -9; vanePivot.add(tail);
    const rotor = new THREE.Group(); rotor.position.z = 4.2;
    for (let b = 0; b < 4; b++) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(1.8, 12.5, 0.25), new THREE.MeshStandardMaterial({ map: tex.sailcloth, roughness: 0.65 }));
      blade.rotation.z = (b * Math.PI) / 2;
      blade.position.set(Math.sin((b * Math.PI) / 2) * 5.2, Math.cos((b * Math.PI) / 2) * 5.2, 0);
      rotor.add(blade);
    }
    vanePivot.add(rotor); tg.add(vanePivot);
    const pennant = new THREE.Mesh(new THREE.PlaneGeometry(11, 3.2), red); pennant.position.set(-1.8, t.deckHeight + 29, -5.5); tg.add(pennant);
    const beaconRing = new THREE.Mesh(new THREE.RingGeometry(t.baseRadius + 1.5, t.baseRadius + 4.2, 28), new THREE.MeshBasicMaterial({ color: '#ffab2e', side: THREE.DoubleSide, transparent: true, opacity: 0.3 }));
    beaconRing.rotation.x = -Math.PI / 2; beaconRing.position.y = 0.6; tg.add(beaconRing);
    scene.add(tg);
    towerVisuals[t.id] = { root: tg, vanePivot, rotor, wheel, pennant, beaconRing };
  }
  return { towerVisuals, archTurbine, cataracts, trailVanes };
}

export function buildDiscoveryClues(scene) {
  const cloth = new THREE.MeshStandardMaterial({ color: '#d43628', side: THREE.DoubleSide, roughness: 0.7 });
  const poleM = new THREE.MeshStandardMaterial({ color: '#4d321c', roughness: 0.9 });
  const birdM = new THREE.MeshBasicMaterial({ color: '#2b1e14', side: THREE.DoubleSide });
  return DISCOVERIES.map((d) => {
    const g = new THREE.Group(); g.position.set(d.x, getTerrainHeight(d.x, d.z), d.z);
    const e = { id: d.id, x: d.x, z: d.z, smokePuffs: null, streamers: null, birds: null, glowRing: null };
    const cairn = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 2.4, 2.6, 6), new THREE.MeshStandardMaterial({ color: '#9c7252', roughness: 0.95 }));
    cairn.position.y = 1.2; g.add(cairn);
    if (d.clue === 'smoke') {
      e.smokePuffs = Array.from({ length: 8 }, () => {
        const p = new THREE.Mesh(new THREE.SphereGeometry(2.3, 8, 8), new THREE.MeshBasicMaterial({ color: '#fce8d4', transparent: true, opacity: 0.54, depthWrite: false }));
        g.add(p); return p;
      });
    }
    if (d.clue === 'streamers' || d.id === 'signal_kiln_4') {
      e.streamers = [];
      for (let i = 0; i < 3; i++) {
        const a = (i * Math.PI * 2) / 3 + 0.4, rad = d.id === 'signal_kiln_4' ? 8.8 : 4.8, h = d.id === 'signal_kiln_4' ? 14 : 11;
        const p = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, h, 5), poleM);
        p.position.set(Math.cos(a) * rad, h * 0.5, Math.sin(a) * rad); g.add(p);
        const s = new THREE.Shape(); s.moveTo(0, 0.68); s.lineTo(6.2, 0.14); s.lineTo(4.8, -0.05); s.lineTo(6.0, -0.58); s.lineTo(0, -0.68); s.closePath();
        const fl = new THREE.Mesh(new THREE.ShapeGeometry(s), cloth);
        fl.position.set(Math.cos(a) * rad, h - 0.85, Math.sin(a) * rad); g.add(fl); e.streamers.push(fl);
      }
    }
    if (d.clue === 'birds') {
      e.birds = Array.from({ length: 4 }, () => {
        const b = new THREE.Mesh(new THREE.ConeGeometry(0.9, 2.8, 3), birdM); b.rotation.z = Math.PI / 2; g.add(b); return b;
      });
    }
    const ring = new THREE.Mesh(new THREE.RingGeometry(4.6, 5.9, 24), new THREE.MeshBasicMaterial({ color: '#e65434', side: THREE.DoubleSide, transparent: true, opacity: 0.55 }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.4; g.add(ring); e.glowRing = ring;
    scene.add(g); return e;
  });
}
