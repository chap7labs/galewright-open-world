// GALEWRIGHT — Monumental sunset landmarks, Glass Citadel fortress, aqueduct outpost, waystones, and towers.

import * as THREE from '../vendor/three.module.min.js';
import { WORLD_HALF, TOWERS, DISCOVERIES, getLandmarkById } from './worldData.js';
import { getTerrainHeight } from './terrainGeometry.js';

const std = (o) => new THREE.MeshStandardMaterial(o);
const bas = (o) => new THREE.MeshBasicMaterial(o);
const put = (p, geo, mat, x = 0, y = 0, z = 0, cast = false) => {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); if (cast) m.castShadow = true; p.add(m); return m;
};

export function buildHorizonMesas(scene, sandstoneTex) {
  const cliff = std({ map: sandstoneTex, color: '#ba5a38', roughness: 0.94 }), shelf = std({ color: '#9c442c', roughness: 0.96 });
  for (let i = 0; i < 16; i++) {
    const ang = (i / 16) * Math.PI * 2 + 0.18, dist = WORLD_HALF + 105 + (i % 3) * 58, h = 68 + (i % 3) * 26, r = 92 + (i % 4) * 28;
    const g = new THREE.Group(); g.position.set(Math.cos(ang) * dist, -12, Math.sin(ang) * dist); g.rotation.y = ang * 1.7;
    put(g, new THREE.CylinderGeometry(r * 0.92, r * 1.15, h * 0.38, 7), shelf, 0, h * 0.16, 0);
    put(g, new THREE.CylinderGeometry(r * 0.68, r * 0.80, h * 0.36, 7), cliff, 0, h * 0.50, 0);
    put(g, new THREE.CylinderGeometry(r * 0.56, r * 0.62, h * 0.24, 6), cliff, 0, h * 0.78, 0);
    scene.add(g);
  }
}

export function buildHighlandPines(scene) {
  const trunk = std({ color: '#5c3a22', roughness: 0.95 }), crown = std({ color: '#2e824c', roughness: 0.84 }), pts = [];
  for (let i = 0; i < 42; i++) { const a = i * 2.1, r = 34 + (i % 8) * 20; pts.push([175 + Math.cos(a) * r, -185 + Math.sin(a) * r]); }
  for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2; if (a > 2.0 && a < 3.0) continue; pts.push([75 + Math.cos(a) * (32 + (i % 3) * 11), -95 + Math.sin(a) * (32 + (i % 3) * 11)]); }
  for (const [x, z] of pts) {
    const g = new THREE.Group(); g.position.set(x, getTerrainHeight(x, z) - 0.5, z);
    put(g, new THREE.CylinderGeometry(0.48, 0.82, 7.2, 6), trunk, 0, 3.5, 0);
    for (let k = 0; k < 3; k++) put(g, new THREE.ConeGeometry(4.8 - k * 1.15, 7.2 - k * 1.1, 6), crown, k * 0.42, 6.8 + k * 3.8, -k * 0.25, true);
    scene.add(g);
  }
}

export function renderLandmarks(scene, tex) {
  const brass = std({ color: '#e6ad44', metalness: 0.66, roughness: 0.26 }), darkB = std({ color: '#8a6236', metalness: 0.42, roughness: 0.48 });
  const stone = std({ map: tex.sandstone, roughness: 0.86 }), salt = std({ color: '#f2f0ea', roughness: 0.62 });
  const glass = std({ color: '#86f0ff', emissive: '#38a6be', emissiveIntensity: 0.56, metalness: 0.42, roughness: 0.08 });
  const red = std({ color: '#c43628', side: THREE.DoubleSide, roughness: 0.72 });
  const mkG = (id, yOff = 0) => { const l = getLandmarkById(id), g = new THREE.Group(); g.position.set(l.x, getTerrainHeight(l.x, l.z) + yOff, l.z); scene.add(g); return g; };

  // 1. Great Red Arch + Spinning Brass Turbine Crown + Molten-Gold Wind-Cataracts
  const archG = mkG('great_red_arch', -2); archG.rotation.y = -0.35;
  const span = put(archG, new THREE.TorusGeometry(52, 12.5, 10, 32, Math.PI), stone, 0, 18, 0, true); span.scale.set(1.12, 1.32, 0.88);
  for (const sx of [-55, 55]) {
    put(archG, new THREE.CylinderGeometry(12, 22, 46, 8), stone, sx, 18, 0, true);
    put(archG, new THREE.CylinderGeometry(0.4, 0.55, 22, 6), darkB, sx * 0.88, 44, 8);
    put(archG, new THREE.PlaneGeometry(14, 4.2), red, sx * 0.88 + 6.5, 51, 8);
  }
  put(archG, new THREE.CylinderGeometry(5.5, 8.5, 12, 8), darkB, 0, 96, 0);
  const archTurbine = new THREE.Group(); archTurbine.position.set(0, 106, 6);
  put(archTurbine, new THREE.TorusGeometry(15.5, 1.1, 8, 28), brass);
  for (let b = 0; b < 6; b++) {
    const a = (b * Math.PI) / 3;
    put(archTurbine, new THREE.BoxGeometry(2.4, 30, 0.5), brass).rotation.z = a;
    put(archTurbine, new THREE.ConeGeometry(2.6, 5.5, 6), red, Math.sin(a) * 15.5, Math.cos(a) * 15.5, 0.8).rotation.z = a;
  }
  archG.add(archTurbine);
  const cataracts = [];
  for (let c = 0; c < 5; c++) {
    const ox = (c - 2) * 14, curve = new THREE.CatmullRomCurve3([new THREE.Vector3(ox, 74 - Math.abs(ox) * 0.35, -45), new THREE.Vector3(ox * 0.85, 42, -5), new THREE.Vector3(ox * 0.9, 16, 48), new THREE.Vector3(ox * 1.15, 8, 115)]);
    cataracts.push(put(archG, new THREE.TubeGeometry(curve, 24, 1.25 - Math.abs(c - 2) * 0.16, 6, false), bas({ color: c % 2 === 0 ? '#ffe184' : '#ffaa33', transparent: true, opacity: 0.66, depthWrite: false })));
  }

  // 2. Multi-Tiered Glass Citadel Skyline Fortress + Outer Bastion, Twin Watch-Spires, Causeway & Sky-Beacon
  const citG = mkG('glass_citadel', -2);
  put(citG, new THREE.CylinderGeometry(32, 46, 18, 8), salt, 0, 9, 0);
  put(citG, new THREE.TorusGeometry(35, 1.4, 6, 24), brass, 0, 18, 0).rotation.x = Math.PI / 2;
  put(citG, new THREE.CylinderGeometry(54, 58, 14, 12, 1, true), std({ map: tex.sandstone, roughness: 0.86, side: THREE.DoubleSide }), 0, 7, 0);
  for (let m = 0; m < 12; m++) { const a = (m / 12) * Math.PI * 2; put(citG, new THREE.BoxGeometry(8, 5, 4), salt, Math.cos(a) * 54, 15.5, Math.sin(a) * 54).rotation.y = -a; }
  for (const [wx, wz] of [[-58, 12], [58, -6]]) {
    put(citG, new THREE.CylinderGeometry(6.5, 9, 28, 8), salt, wx, 14, wz, true);
    put(citG, new THREE.ConeGeometry(6.2, 46, 6), glass, wx, 48, wz, true);
    put(citG, new THREE.BoxGeometry(28, 3.2, 5.2), stone, wx * 0.68, 16, wz * 0.68);
  }
  for (let p = 0; p < 4; p++) put(citG, new THREE.BoxGeometry(5.5, 16, 5.5), stone, 0, 7, 56 + p * 18, true);
  put(citG, new THREE.BoxGeometry(10, 2.8, 72), salt, 0, 14.5, 82);
  for (const [ox, oz, h, r] of [[0, 0, 124, 9.2], [-18, 10, 84, 5.8], [19, -8, 94, 6.2], [7, 20, 64, 4.8], [-11, -16, 72, 5.0]]) {
    put(citG, new THREE.ConeGeometry(r, h, 6), glass, ox, 16 + h * 0.5, oz, true);
    put(citG, new THREE.TorusGeometry(r * 0.94, 0.95, 6, 18), brass, ox, 20 + h * 0.38, oz).rotation.x = Math.PI / 2;
    put(citG, new THREE.OctahedronGeometry(r * 0.36, 0), brass, ox, 17 + h, oz);
  }
  put(citG, new THREE.CylinderGeometry(1.8, 5.2, 260, 12, 1, true), bas({ color: '#9cf6ff', transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false, fog: false }), 0, 248, 0);

  // 2B. Flanking Right-Ridge Multi-Arch Aqueduct & Spinning Wind-Mill Outpost
  const outG = new THREE.Group(); outG.position.set(118, getTerrainHeight(118, -32) - 2, -32); outG.rotation.y = 0.25;
  for (let k = -2; k <= 2; k++) {
    put(outG, new THREE.BoxGeometry(4.8, 28, 6.2), stone, k * 16, 13, 0, true);
    if (k < 2) put(outG, new THREE.TorusGeometry(8, 2.1, 6, 14, Math.PI), stone, k * 16 + 8, 21, 0);
  }
  put(outG, new THREE.BoxGeometry(74, 3.2, 7.2), stone, 0, 28, 0);
  put(outG, new THREE.CylinderGeometry(5.5, 8.2, 26, 8), stone, 22, 40, 0, true);
  put(outG, new THREE.ConeGeometry(6.4, 7.5, 8), brass, 22, 56, 0);
  const outpostRotor = new THREE.Group(); outpostRotor.position.set(22, 47, 6.6);
  const sailMat = std({ map: tex.sailcloth, roughness: 0.62 });
  for (let b = 0; b < 4; b++) { const a = (b * Math.PI) / 2; put(outpostRotor, new THREE.BoxGeometry(2.4, 24, 0.35), sailMat, Math.sin(a) * 11, Math.cos(a) * 11, 0).rotation.z = a; }
  outG.add(outpostRotor); scene.add(outG);

  // 3. Fast-Lane Waystones, Arched Wind-Ribs, Rock Outcrops & Survey Pennants
  const trailVanes = [];
  [[-54, 212], [-96, 184], [-136, 158], [-176, 142], [-22, 162], [-84, 118]].forEach(([wx, wz], idx) => {
    const wg = new THREE.Group(); wg.position.set(wx, getTerrainHeight(wx, wz) - 0.6, wz); wg.rotation.y = -0.45;
    if (idx % 2 === 0) put(wg, new THREE.TorusGeometry(8.5, 1.35, 6, 16, Math.PI), stone, 0, 3.5, 0, true);
    else put(wg, new THREE.CylinderGeometry(1.1, 2.2, 14, 6), stone, 0, 7, 0, true);
    const vane = new THREE.Group(); vane.position.set(0, 14.5, 0);
    put(vane, new THREE.BoxGeometry(0.4, 3.2, 7.5), brass); put(vane, new THREE.PlaneGeometry(5.5, 1.6), red);
    wg.add(vane); trailVanes.push(vane); scene.add(wg);
  });
  const rockGeo = new THREE.DodecahedronGeometry(1, 0), goldCloth = std({ color: '#ffbc3a', side: THREE.DoubleSide, roughness: 0.6 });
  [[-74, 254, 9.5, 5.2], [56, 246, 9.2, 4.8], [-112, 222, 13, 7.6], [84, 204, 8.2, 4.5], [-44, 286, 5.8, 3.2], [38, 286, 6.2, 3.4], [-94, 146, 11, 6.5], [18, 134, 8.5, 4.8]].forEach(([rx, rz, rw, rh], i) => {
    const rk = put(scene, rockGeo, stone, rx, getTerrainHeight(rx, rz) + rh * 0.25, rz, true);
    rk.scale.set(rw, rh, rw * 0.78); rk.rotation.set(0.15, i * 1.1, 0.08); rk.receiveShadow = true;
  });
  [[-36, 246], [-72, 206], [16, 218], [-16, 178], [44, 166]].forEach(([px, pz], i) => {
    const g = new THREE.Group(); g.position.set(px, getTerrainHeight(px, pz), pz);
    put(g, new THREE.CylinderGeometry(0.22, 0.36, 12, 6), darkB, 0, 6, 0, true);
    put(g, new THREE.OctahedronGeometry(0.65, 0), brass, 0, 12.2, 0);
    put(g, new THREE.PlaneGeometry(6.8, 2.1), i % 2 === 0 ? red : goldCloth, -3.2, 10.6, 0).rotation.y = 0.3;
    scene.add(g);
  });

  // 4. Regional Landmarks
  const ampG = mkG('salt_amphitheater');
  for (let k = 0; k < 3; k++) put(ampG, new THREE.TorusGeometry(30 - k * 8, 2.5, 8, 32), salt, 0, 2.4 + k * 2.2, 0).rotation.x = Math.PI / 2;
  for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2; put(ampG, new THREE.BoxGeometry(1.6, 18, 6), brass, Math.cos(a) * 32, 9, Math.sin(a) * 32).rotation.y = -a; }
  const aqG = mkG('broken_aqueduct'); aqG.rotation.y = -0.35;
  for (const k of [-2, -1, 0, 2]) put(aqG, new THREE.BoxGeometry(6, 26, 7), stone, k * 16, 13, 0, true);
  put(aqG, new THREE.BoxGeometry(74, 4, 8), stone, -4, 26, 0);
  const sdG = mkG('sundial_cairn'); put(sdG, new THREE.CylinderGeometry(14, 16, 2.6, 16), salt); put(sdG, new THREE.BoxGeometry(1.8, 28, 8), brass, 0, 12, 0).rotation.z = -0.38;
  const mG = mkG('old_ferry_mast'); put(mG, new THREE.CylinderGeometry(0.9, 1.5, 42, 8), darkB, 0, 19, 0).rotation.z = 0.22; put(mG, new THREE.PlaneGeometry(18, 9), red, -3, 23, 0.5);
  const spG = mkG('whispering_spire'); put(spG, new THREE.CylinderGeometry(2.5, 9, 68, 6), salt, 0, 32, 0, true); put(spG, new THREE.TorusGeometry(8.5, 1.1, 6, 18), brass, 0, 50, 0);
  const kG = mkG('signal_kiln'); put(kG, new THREE.CylinderGeometry(4.6, 7.6, 8.8, 9), stone, 0, 4.2, 0, true); put(kG, new THREE.SphereGeometry(2.8, 10, 10), bas({ color: '#ffba42' }), 0, 8.6, 0);
  const kl = new THREE.PointLight('#ff922b', 5.5, 85); kl.position.set(0, 12, 0); kG.add(kl);

  // 5. Four Interactive Brass Wind-Vane Towers
  const towerVisuals = {};
  for (const t of TOWERS) {
    const tg = new THREE.Group(); tg.position.set(t.x, getTerrainHeight(t.x, t.z), t.z);
    put(tg, new THREE.CylinderGeometry(8.6, t.baseRadius, t.deckHeight, 10), stone, 0, t.deckHeight * 0.5, 0, true).receiveShadow = true;
    for (let s = 0; s < 16; s++) {
      const f = s / 15, a = t.rampAngle + f * Math.PI * 1.45, rad = t.baseRadius * 0.86 - f * 5.2;
      put(tg, new THREE.BoxGeometry(4.6, 1.4, 3.2), stone, Math.cos(a) * rad, f * t.deckHeight - 0.3, Math.sin(a) * rad).rotation.y = -a;
    }
    put(tg, new THREE.CylinderGeometry(8.9, 8.9, 1.0, 12), darkB, 0, t.deckHeight, 0).receiveShadow = true;
    put(tg, new THREE.CylinderGeometry(0.45, 0.72, 2.8, 8), darkB, 0, t.deckHeight + 1.4, 3.8);
    const wheel = new THREE.Group(); wheel.position.set(0, t.deckHeight + 2.8, 4.3);
    put(wheel, new THREE.TorusGeometry(2.15, 0.29, 8, 20), brass);
    for (let sp = 0; sp < 4; sp++) put(wheel, new THREE.BoxGeometry(5.0, 0.28, 0.28), brass).rotation.z = (sp * Math.PI) / 4;
    tg.add(wheel);
    put(tg, new THREE.CylinderGeometry(0.60, 0.90, 26, 8), brass, -1.8, t.deckHeight + 13, -2.0, true);
    const vanePivot = new THREE.Group(); vanePivot.position.set(-1.8, t.deckHeight + 23, -2.0);
    put(vanePivot, new THREE.BoxGeometry(0.6, 8.5, 16), red, 0, 0, -9);
    const rotor = new THREE.Group(); rotor.position.z = 4.2;
    for (let b = 0; b < 4; b++) { const a = (b * Math.PI) / 2; put(rotor, new THREE.BoxGeometry(1.8, 12.5, 0.25), sailMat, Math.sin(a) * 5.2, Math.cos(a) * 5.2, 0).rotation.z = a; }
    vanePivot.add(rotor); tg.add(vanePivot);
    const pennant = put(tg, new THREE.PlaneGeometry(11, 3.2), red, -1.8, t.deckHeight + 29, -5.5);
    const beaconRing = put(tg, new THREE.RingGeometry(t.baseRadius + 1.5, t.baseRadius + 4.2, 28), bas({ color: '#ffab2e', side: THREE.DoubleSide, transparent: true, opacity: 0.3 }), 0, 0.6, 0);
    beaconRing.rotation.x = -Math.PI / 2;
    scene.add(tg); towerVisuals[t.id] = { root: tg, vanePivot, rotor, wheel, pennant, beaconRing };
  }
  return { towerVisuals, archTurbine, cataracts, trailVanes, outpostRotor };
}

export function buildDiscoveryClues(scene) {
  const cloth = std({ color: '#d43628', side: THREE.DoubleSide, roughness: 0.7 }), poleM = std({ color: '#4d321c', roughness: 0.9 }), birdM = bas({ color: '#2b1e14', side: THREE.DoubleSide }), cairnM = std({ color: '#9c7252', roughness: 0.95 });
  return DISCOVERIES.map((d) => {
    const g = new THREE.Group(); g.position.set(d.x, getTerrainHeight(d.x, d.z), d.z);
    const e = { id: d.id, x: d.x, z: d.z, smokePuffs: null, streamers: null, birds: null, glowRing: null };
    put(g, new THREE.CylinderGeometry(1.4, 2.4, 2.6, 6), cairnM, 0, 1.2, 0);
    if (d.clue === 'smoke') e.smokePuffs = Array.from({ length: 8 }, () => put(g, new THREE.SphereGeometry(2.3, 8, 8), bas({ color: '#fce8d4', transparent: true, opacity: 0.54, depthWrite: false })));
    if (d.clue === 'streamers' || d.id === 'signal_kiln_4') {
      e.streamers = [];
      for (let i = 0; i < 3; i++) {
        const a = (i * Math.PI * 2) / 3 + 0.4, rad = d.id === 'signal_kiln_4' ? 8.8 : 4.8, h = d.id === 'signal_kiln_4' ? 14 : 11;
        put(g, new THREE.CylinderGeometry(0.16, 0.24, h, 5), poleM, Math.cos(a) * rad, h * 0.5, Math.sin(a) * rad);
        const s = new THREE.Shape(); s.moveTo(0, 0.68); s.lineTo(6.2, 0.14); s.lineTo(4.8, -0.05); s.lineTo(6.0, -0.58); s.lineTo(0, -0.68); s.closePath();
        e.streamers.push(put(g, new THREE.ShapeGeometry(s), cloth, Math.cos(a) * rad, h - 0.85, Math.sin(a) * rad));
      }
    }
    if (d.clue === 'birds') e.birds = Array.from({ length: 4 }, () => { const b = put(g, new THREE.ConeGeometry(0.9, 2.8, 3), birdM); b.rotation.z = Math.PI / 2; return b; });
    const ring = put(g, new THREE.RingGeometry(4.6, 5.9, 24), bas({ color: '#e65434', side: THREE.DoubleSide, transparent: true, opacity: 0.55 }), 0, 0.4, 0);
    ring.rotation.x = -Math.PI / 2; e.glowRing = ring; scene.add(g); return e;
  });
}
