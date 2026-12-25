// GALEWRIGHT — Authoritative sculpted heightfield, slope normals, biome weights, and 3D terrain mesh.

import * as THREE from '../vendor/three.module.min.js';
import { WORLD_HALF } from './worldData.js';

function smoothstep(e0, e1, x) {
  const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
}

// Single deterministic heightfield shared across 3D mesh, skiff physics, foot climbing, landmarks, and 1:1 Atlas contours.
export function getTerrainHeight(x, z) {
  const distCenter = Math.hypot(x, z);

  // Rolling wind-carved golden steppe dunes with strong diagonal ridge relief
  const duneA = Math.sin(x * 0.0115 + z * 0.0065) * 6.8;
  const duneB = Math.cos(x * 0.0072 - z * 0.0122) * 4.9;
  const ripple = Math.sin((x + z * 1.15) * 0.022) * 2.1 + Math.cos((x - z * 0.7) * 0.016) * 1.4;
  let h = 6.2 + duneA + duneB + ripple;

  // 1. Red-Rock Canyon (SW): carved corridor floor flanked by dramatic stepped terracotta canyon walls!
  const dArchFloor = Math.hypot(x + 210, z - 105);
  const archCorridor = smoothstep(130, 52, dArchFloor);
  h = h * (1 - archCorridor * 0.72) + 2.8 * (archCorridor * 0.72);

  // Stepped sandstone canyon walls flanking North-West & South-West of Great Red Arch (-245, 120)
  const wL = smoothstep(82, 26, Math.hypot(x + 318, z - 28));
  const wR = smoothstep(92, 28, Math.hypot(x + 172, z - 208));
  const wBack = smoothstep(135, 42, Math.hypot(x + 390, z - 155));
  h += terraced(Math.max(wL, wR * 0.92, wBack * 1.08), 34.0);

  // 2. Pale Salt Basin (SE): visibly sunken crystalline depression ringed by crisp cliff rim!
  const dSalt = Math.hypot(x - 195, z - 125);
  const saltBowl = smoothstep(195, 86, dSalt);
  const saltRim = Math.exp(-Math.pow((dSalt - 210) / 38, 2)) * 13.5;
  h += saltRim;
  h = h * (1 - saltBowl * 0.92) + (-3.8) * (saltBowl * 0.92);

  // 3. Golden Grass Steppe (NW): elevated rolling swells rising beneath Glass Citadel
  const dCitadel = Math.hypot(x + 105, z + 185);
  const citLift = smoothstep(185, 55, dCitadel) * 9.5;
  h += citLift;

  // 4. Highland Pine Mesas / Vane Ridge (NE): commanding elevated plateau with sculpted prow under Tower #4
  const dRidge = Math.hypot(x - 175, z + 185);
  const ridgePlateau = terraced(smoothstep(210, 82, dRidge), 28.0);
  h += ridgePlateau;

  // Dramatic terracotta overlook prow under Tower #4 (75, -95) rising ~27m above Salt Basin!
  const dT4 = Math.hypot(x - 75, z + 95);
  const t4Mask = smoothstep(82, 24, dT4);
  const t4Height = 4.5 + terraced(t4Mask, 23.0);
  h = h * (1 - t4Mask * 0.85) + Math.max(h, t4Height) * (t4Mask * 0.85);
  // Carve readable switchback descent ramp SW of Tower #4 so anchored skiff sits cleanly down the slope
  const rampMask = smoothstep(52, 10, Math.hypot(x - 34, z + 56));
  h = h * (1 - rampMask * 0.45) + 9.2 * (rampMask * 0.45);

  // Grounded flat pads under Towers #1–#3 and Signal Kiln #4
  const dT1 = Math.hypot(x + 335, z - 35);
  h += terraced(smoothstep(50, 18, dT1), 11.5);
  const dT2 = Math.hypot(x + 45, z + 315);
  h += terraced(smoothstep(50, 18, dT2), 10.5);
  const dT3 = Math.hypot(x - 145, z - 295);
  h += terraced(smoothstep(48, 16, dT3), 7.5);
  // Signal Kiln #4 low terrace on crystalline Salt Basin rim (125, 42)
  const dKiln = Math.hypot(x - 125, z - 42);
  h = h * (1 - smoothstep(44, 12, dKiln) * 0.78) + (-2.4) * (smoothstep(44, 12, dKiln) * 0.78);

  // Smooth central fast-lane trough carving a thrilling valley straight toward Great Red Arch (starts SW of Tower #4)
  const laneDist = pointToSeg(x, z, 28, -32, -240, 118);
  const laneCut = smoothstep(68, 22, laneDist);
  h = h * (1 - laneCut * 0.55) + 3.2 * (laneCut * 0.55);

  // Keep sunken crystalline Salt Basin floor strictly flat & below the surrounding rim (-3.8m)
  h = h * (1 - saltBowl * 0.90) + (-3.8) * (saltBowl * 0.90);

  // Layered outer amphitheater mountains for horizon parallax
  const rimStart = WORLD_HALF - 155;
  if (distCenter > rimStart) {
    const t = (distCenter - rimStart) / 170;
    const ridgeWave = 0.72 + 0.28 * Math.sin(Math.atan2(z, x) * 7.0 + 0.8);
    h += Math.pow(t, 1.65) * 86.0 * ridgeWave;
  }

  return h;
}

export function getTerrainNormal(x, z) {
  const e = 2.0;
  const hL = getTerrainHeight(x - e, z);
  const hR = getTerrainHeight(x + e, z);
  const hD = getTerrainHeight(x, z - e);
  const hU = getTerrainHeight(x, z + e);
  const nx = hL - hR;
  const ny = 2 * e;
  const nz = hD - hU;
  const len = Math.hypot(nx, ny, nz) || 1;
  return { x: nx / len, y: ny / len, z: nz / len };
}

export function getBiomeWeights(x, z) {
  const y = getTerrainHeight(x, z);
  const salt = smoothstep(205, 86, Math.hypot(x - 195, z - 125));
  const arch = smoothstep(235, 85, Math.hypot(x + 235, z - 115));
  const highland = Math.max(smoothstep(18, 28, y), smoothstep(180, 75, Math.hypot(x - 175, z + 185)) * 0.85);
  return { salt, arch, highland, y };
}

export function buildTerrainMesh(textures) {
  const geo = new THREE.PlaneGeometry(WORLD_HALF * 2, WORLD_HALF * 2, 168, 168);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  const colArr = new Float32Array(pos.count * 3);
  const baseCols = new Float32Array(pos.count * 3);
  const saltWeights = new Float32Array(pos.count);
  const archWeights = new Float32Array(pos.count);

  const cGrass = new THREE.Color('#d9b04a');
  const cSand = new THREE.Color('#c8683a');
  const cCliff = new THREE.Color('#8e4328');
  const cSalt = new THREE.Color('#edf4f6');
  const cHigh = new THREE.Color('#8f7f4c');

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const y = getTerrainHeight(x, z);
    pos.setY(i, y);

    const n = getTerrainNormal(x, z);
    const slope = Math.max(0, Math.min(1, (1 - n.y) * 4.2));
    const bw = getBiomeWeights(x, z);
    saltWeights[i] = bw.salt;
    archWeights[i] = bw.arch;

    const mix = cGrass.clone()
      .lerp(cSand, bw.arch * 0.88)
      .lerp(cHigh, bw.highland * 0.72)
      .lerp(cCliff, slope * 0.72)
      .lerp(cSalt, bw.salt * 0.96);

    // Sunlit ridge highlights vs richer cool-tinted trough depth for crisp sculpted parallax
    const reliefShade = 0.86 + Math.max(-0.14, Math.min(0.18, y * 0.008)) - slope * 0.14;
    mix.multiplyScalar(reliefShade);

    baseCols[i * 3] = mix.r;
    baseCols[i * 3 + 1] = mix.g;
    baseCols[i * 3 + 2] = mix.b;
    colArr[i * 3] = mix.r;
    colArr[i * 3 + 1] = mix.g;
    colArr[i * 3 + 2] = mix.b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colArr, 3));
  geo.computeVertexNormals();

  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    map: textures.terrainGrain,
    roughness: 0.90,
    metalness: 0.03,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;

  // Separate crystalline hexagonal salt crust overlay seated flush inside the sunken basin!
  const saltPan = new THREE.Mesh(
    new THREE.CircleGeometry(156, 48),
    new THREE.MeshStandardMaterial({
      map: textures.saltCrust,
      color: '#e6f2f6',
      roughness: 0.35,
      metalness: 0.18,
      transparent: true,
      opacity: 0.78,
    })
  );
  saltPan.rotation.x = -Math.PI / 2;
  saltPan.position.set(195, -2.55, 125);
  saltPan.receiveShadow = true;

  function updateTint(windState) {
    const saltLee = windState.regions.salt_basin.status === 'lee_zone';
    const archFast = windState.regions.red_arch.status === 'fast_lane';
    const attr = geo.attributes.color;
    const cLee = new THREE.Color('#446d91');
    const cFast = new THREE.Color('#f0a238');
    for (let i = 0; i < attr.count; i++) {
      let r = baseCols[i * 3], g = baseCols[i * 3 + 1], b = baseCols[i * 3 + 2];
      const sw = saltWeights[i];
      if (saltLee && sw > 0.05) {
        const k = sw * 0.48;
        r = r * (1 - k) + cLee.r * k;
        g = g * (1 - k) + cLee.g * k;
        b = b * (1 - k) + cLee.b * k;
      }
      const aw = archWeights[i];
      if (archFast && aw > 0.08) {
        const k = aw * 0.13;
        r = r * (1 - k) + cFast.r * k;
        g = g * (1 - k) + cFast.g * k;
        b = b * (1 - k) + cFast.b * k;
      }
      attr.setXYZ(i, r, g, b);
    }
    attr.needsUpdate = true;
    saltPan.material.color.set(saltLee ? '#b8d1e4' : '#f4fafc');
    saltPan.material.opacity = saltLee ? 0.88 : 0.72;
  }

  return { mesh, saltPan, updateTint };
}

function terraced(t, height) {
  if (t <= 0) return 0;
  // Soft 3-step mesa banding so ridges read clearly in sunlit cross-lighting
  const s = t * 3.0;
  const idx = Math.floor(s);
  const f = s - idx;
  const stepped = (idx + Math.pow(f, 0.55) * 0.35 + f * 0.65) / 3.0;
  return Math.min(1, stepped) * height;
}

function pointToSeg(px, pz, ax, az, bx, bz) {
  const vx = bx - ax, vz = bz - az;
  const c1 = (px - ax) * vx + (pz - az) * vz;
  if (c1 <= 0) return Math.hypot(px - ax, pz - az);
  const c2 = vx * vx + vz * vz;
  if (c2 <= c1) return Math.hypot(px - bx, pz - bz);
  const t = c1 / c2;
  return Math.hypot(px - (ax + t * vx), pz - (az + t * vz));
}
