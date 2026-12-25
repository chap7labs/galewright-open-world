// GALEWRIGHT — 12 authored horizon landmarks, 4 interactive Wind Towers, pines, and discovery clue rigs.

import * as THREE from '../vendor/three.module.min.js';
import { WORLD_HALF, TOWERS, DISCOVERIES, getLandmarkById } from './worldData.js';
import { getTerrainHeight } from './terrainGeometry.js';

export function buildHorizonMesas(scene, sandstoneTex) {
  const matA = new THREE.MeshStandardMaterial({ map: sandstoneTex, color: '#cb8862', roughness: 0.96 });
  const matB = new THREE.MeshStandardMaterial({ color: '#bd8560', roughness: 0.98 });
  for (let i = 0; i < 16; i++) {
    const ang = (i / 16) * Math.PI * 2 + 0.14;
    const dist = WORLD_HALF + 125 + (i % 3) * 65;
    const h = 58 + (i % 3) * 28, r = 98 + (i % 4) * 32;
    const g = new THREE.Group();
    const base = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.68, r * 1.18, h * 0.65, 9), matB);
    base.position.y = h * 0.20;
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.46, r * 0.62, h * 0.52, 8), matA);
    cap.position.y = h * 0.66;
    g.add(base, cap); g.position.set(Math.cos(ang) * dist, -10, Math.sin(ang) * dist); g.rotation.y = ang * 1.9;
    scene.add(g);
  }
}

export function buildHighlandPines(scene) {
  const trunkMat = new THREE.MeshStandardMaterial({ color: '#563922', roughness: 0.95 });
  const crownMat = new THREE.MeshStandardMaterial({ color: '#2f5236', roughness: 0.88 });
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
  const brass = new THREE.MeshStandardMaterial({ color: '#cc9334', metalness: 0.65, roughness: 0.34 });
  const darkB = new THREE.MeshStandardMaterial({ color: '#5c3c16', metalness: 0.55, roughness: 0.44 });
  const stone = new THREE.MeshStandardMaterial({ map: tex.sandstone, roughness: 0.90 });
  const salt = new THREE.MeshStandardMaterial({ color: '#f3f1e8', roughness: 0.72 });
  const glass = new THREE.MeshStandardMaterial({ color: '#60c4da', emissive: '#1e6e84', emissiveIntensity: 0.28, metalness: 0.42, roughness: 0.14 });
  const red = new THREE.MeshStandardMaterial({ color: '#c43a2e', side: THREE.DoubleSide, roughness: 0.75 });

  // Great Red Arch
  const archLm = getLandmarkById('great_red_arch');
  const archG = new THREE.Group();
  archG.position.set(archLm.x, getTerrainHeight(archLm.x, archLm.z) - 2, archLm.z);
  archG.rotation.y = -0.45;
  const span = new THREE.Mesh(new THREE.TorusGeometry(45, 11.5, 10, 28, Math.PI), stone);
  span.position.y = 14; span.scale.set(1.12, 1.30, 0.86); span.castShadow = true; archG.add(span);
  for (const sx of [-48, 48]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(10.5, 19, 38, 8), stone);
    leg.position.set(sx, 14, 0); leg.castShadow = true; archG.add(leg);
  }
  scene.add(archG);

  // Glass Citadel spires
  const citLm = getLandmarkById('glass_citadel');
  const citG = new THREE.Group();
  citG.position.set(citLm.x, getTerrainHeight(citLm.x, citLm.z) - 2, citLm.z);
  const pl = new THREE.Mesh(new THREE.CylinderGeometry(28, 38, 16, 8), salt); pl.position.y = 8; citG.add(pl);
  for (const [ox, oz, h, r] of [[0, 0, 96, 9.5], [-16, 10, 62, 6.2], [16, -8, 72, 6.8], [6, 18, 48, 5.2]]) {
    const sp = new THREE.Mesh(new THREE.ConeGeometry(r, h, 6), glass);
    sp.position.set(ox, 14 + h * 0.5, oz); sp.castShadow = true; citG.add(sp);
    const rg = new THREE.Mesh(new THREE.TorusGeometry(r * 0.92, 0.9, 6, 18), brass);
    rg.rotation.x = Math.PI / 2; rg.position.set(ox, 18 + h * 0.36, oz); citG.add(rg);
  }
  scene.add(citG);

  // Salt Amphitheater
  const ampLm = getLandmarkById('salt_amphitheater');
  const ampG = new THREE.Group(); ampG.position.set(ampLm.x, getTerrainHeight(ampLm.x, ampLm.z), ampLm.z);
  for (let k = 0; k < 3; k++) {
    const r = new THREE.Mesh(new THREE.TorusGeometry(30 - k * 8, 2.5, 8, 32), salt);
    r.rotation.x = Math.PI / 2; r.position.y = 2.4 + k * 2.2; ampG.add(r);
  }
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2;
    const fin = new THREE.Mesh(new THREE.BoxGeometry(1.6, 18, 6), brass);
    fin.position.set(Math.cos(a) * 32, 9, Math.sin(a) * 32); fin.rotation.y = -a; fin.castShadow = true; ampG.add(fin);
  }
  scene.add(ampG);

  // Broken Aqueduct, Sun-Dial Cairn, Old Ferry Mast, Whispering Spire, Signal Kiln
  const aqLm = getLandmarkById('broken_aqueduct');
  const aqG = new THREE.Group(); aqG.position.set(aqLm.x, getTerrainHeight(aqLm.x, aqLm.z), aqLm.z); aqG.rotation.y = -0.35;
  for (const k of [-2, -1, 0, 2]) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(6, 26, 7), stone); p.position.set(k * 16, 13, 0); p.castShadow = true; aqG.add(p);
  }
  const dk = new THREE.Mesh(new THREE.BoxGeometry(74, 4, 8), stone); dk.position.set(-4, 26, 0); aqG.add(dk); scene.add(aqG);

  const sdLm = getLandmarkById('sundial_cairn');
  const sdG = new THREE.Group(); sdG.position.set(sdLm.x, getTerrainHeight(sdLm.x, sdLm.z), sdLm.z);
  sdG.add(new THREE.Mesh(new THREE.CylinderGeometry(14, 16, 2.6, 16), salt));
  const gn = new THREE.Mesh(new THREE.BoxGeometry(1.8, 28, 8), brass); gn.position.y = 12; gn.rotation.z = -0.38; gn.castShadow = true; sdG.add(gn); scene.add(sdG);

  const mLm = getLandmarkById('old_ferry_mast');
  const mG = new THREE.Group(); mG.position.set(mLm.x, getTerrainHeight(mLm.x, mLm.z), mLm.z);
  const pl2 = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.5, 42, 8), darkB); pl2.position.y = 19; pl2.rotation.z = 0.22; mG.add(pl2);
  const rag = new THREE.Mesh(new THREE.PlaneGeometry(18, 9), red); rag.position.set(-3, 23, 0.5); mG.add(rag); scene.add(mG);

  const spLm = getLandmarkById('whispering_spire');
  const spG = new THREE.Group(); spG.position.set(spLm.x, getTerrainHeight(spLm.x, spLm.z), spLm.z);
  const mo = new THREE.Mesh(new THREE.CylinderGeometry(2.5, 9, 64, 6), salt); mo.position.y = 30; mo.castShadow = true; spG.add(mo);
  const ha = new THREE.Mesh(new THREE.TorusGeometry(8, 1.0, 6, 18), brass); ha.position.y = 48; spG.add(ha); scene.add(spG);

  const kLm = getLandmarkById('signal_kiln');
  const kG = new THREE.Group(); kG.position.set(kLm.x, getTerrainHeight(kLm.x, kLm.z), kLm.z);
  const hearth = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 7.6, 8.8, 9), stone); hearth.position.y = 4.2; hearth.castShadow = true; kG.add(hearth);
  const embers = new THREE.Mesh(new THREE.SphereGeometry(2.5, 8, 8), new THREE.MeshBasicMaterial({ color: '#ff8a2e' }));
  embers.position.y = 8.6; kG.add(embers); scene.add(kG);

  // 4 Interactive Brass Wind-Vane Towers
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
      const blade = new THREE.Mesh(new THREE.BoxGeometry(1.8, 12.5, 0.25), new THREE.MeshStandardMaterial({ map: tex.sailcloth, roughness: 0.7 }));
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
  return towerVisuals;
}

export function buildDiscoveryClues(scene) {
  const cloth = new THREE.MeshStandardMaterial({ color: '#d1362a', side: THREE.DoubleSide, roughness: 0.7 });
  const poleM = new THREE.MeshStandardMaterial({ color: '#4d321c', roughness: 0.9 });
  const birdM = new THREE.MeshBasicMaterial({ color: '#2b1e14', side: THREE.DoubleSide });
  return DISCOVERIES.map((d) => {
    const g = new THREE.Group(); g.position.set(d.x, getTerrainHeight(d.x, d.z), d.z);
    const e = { id: d.id, x: d.x, z: d.z, smokePuffs: null, streamers: null, birds: null, glowRing: null };
    const cairn = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 2.4, 2.6, 6), new THREE.MeshStandardMaterial({ color: '#9c7858', roughness: 0.95 }));
    cairn.position.y = 1.2; g.add(cairn);
    if (d.clue === 'smoke') {
      e.smokePuffs = Array.from({ length: 8 }, () => {
        const p = new THREE.Mesh(new THREE.SphereGeometry(2.2, 8, 8), new THREE.MeshBasicMaterial({ color: '#f3eee4', transparent: true, opacity: 0.56, depthWrite: false }));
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
    const ring = new THREE.Mesh(new THREE.RingGeometry(4.6, 5.9, 24), new THREE.MeshBasicMaterial({ color: '#d1362a', side: THREE.DoubleSide, transparent: true, opacity: 0.55 }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.4; g.add(ring); e.glowRing = ring;
    scene.add(g); return e;
  });
}
