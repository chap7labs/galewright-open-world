// GALEWRIGHT — Authoritative sculpted sunset heightfield, slope normals, warm-vs-cool biome mesh.

import * as THREE from '../vendor/three.module.min.js';
import { WORLD_HALF } from './worldData.js';

function smoothstep(e0, e1, x) {
  const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
}

// Single deterministic heightfield shared by 3D mesh, skiff & rival physics, foot climbing, landmarks, and Atlas contours.
export function getTerrainHeight(x, z) {
  const distCenter = Math.hypot(x, z);

  // Wind-carved sunset dunes with sweeping diagonal ridge relief
  const duneA = Math.sin(x * 0.0115 + z * 0.0065) * 6.8;
  const duneB = Math.cos(x * 0.0072 - z * 0.0122) * 4.9;
  const ripple = Math.sin((x + z * 1.15) * 0.022) * 2.1 + Math.cos((x - z * 0.7) * 0.016) * 1.4;
  let h = 6.2 + duneA + duneB + ripple;

  // 1. Red-Rock Canyon (SW): carved pass flanked by stepped terracotta canyon walls
  const archCorridor = smoothstep(130, 52, Math.hypot(x + 210, z - 105));
  h = h * (1 - archCorridor * 0.72) + 2.8 * (archCorridor * 0.72);
  const wL = smoothstep(82, 26, Math.hypot(x + 318, z - 28));
  const wR = smoothstep(92, 28, Math.hypot(x + 172, z - 208));
  const wBack = smoothstep(135, 42, Math.hypot(x + 390, z - 155));
  h += terraced(Math.max(wL, wR * 0.92, wBack * 1.08), 36.0);

  // 2. Sunken Salt Basin (SE): organic depressed salt-mirror pan with soft terraced rim
  const dSalt = Math.hypot(x - 195, z - 125) + Math.sin(Math.atan2(z - 125, x - 195) * 3.0) * 18;
  const saltBowl = smoothstep(205, 84, dSalt);
  const saltRim = Math.exp(-Math.pow((dSalt - 216) / 42, 2)) * 13.0;
  h += saltRim;
  h = h * (1 - saltBowl * 0.92) + (-3.8) * (saltBowl * 0.92);

  // 3. Golden Steppe (NW): elevated swells rising beneath Glass Citadel
  h += smoothstep(185, 55, Math.hypot(x + 105, z + 185)) * 10.5;

  // 4. Highland Pine Mesas / Vane Ridge (NE): commanding plateau + Tower #4 overlook prow
  h += terraced(smoothstep(210, 82, Math.hypot(x - 175, z + 185)), 28.0);
  const t4Mask = smoothstep(82, 24, Math.hypot(x - 75, z + 95));
  h = h * (1 - t4Mask * 0.85) + Math.max(h, 4.5 + terraced(t4Mask, 23.0)) * (t4Mask * 0.85);
  const rampMask = smoothstep(52, 10, Math.hypot(x - 34, z + 56));
  h = h * (1 - rampMask * 0.45) + 9.2 * (rampMask * 0.45);

  // Grounded tower & Signal Kiln terraces
  h += terraced(smoothstep(50, 18, Math.hypot(x + 335, z - 35)), 11.5);
  h += terraced(smoothstep(50, 18, Math.hypot(x + 45, z + 315)), 10.5);
  h += terraced(smoothstep(48, 16, Math.hypot(x - 145, z - 295)), 7.5);
  const kMask = smoothstep(44, 12, Math.hypot(x - 125, z - 42));
  h = h * (1 - kMask * 0.78) + (-2.4) * (kMask * 0.78);

  // Smooth central fast-lane pass leading straight into Great Red Arch
  const laneCut = smoothstep(72, 22, pointToSeg(x, z, 28, -32, -240, 118));
  h = h * (1 - laneCut * 0.56) + 3.0 * (laneCut * 0.56);

  // Keep sunken Salt Basin floor cleanly below the surrounding rim (-3.8m)
  h = h * (1 - saltBowl * 0.90) + (-3.8) * (saltBowl * 0.90);

  // Flat-topped stepped outer amphitheater rim for dramatic sunset skyline
  const rimStart = WORLD_HALF - 155;
  if (distCenter > rimStart) {
    const t = Math.min(1.25, (distCenter - rimStart) / 170);
    const wave = 0.74 + 0.26 * Math.sin(Math.atan2(z, x) * 6.0 + 0.6);
    h += terraced(Math.min(1, t), 88.0 * wave);
  }
  return h;
}

export function getTerrainNormal(x, z) {
  const e = 2.0;
  const nx = getTerrainHeight(x - e, z) - getTerrainHeight(x + e, z);
  const ny = 2 * e;
  const nz = getTerrainHeight(x, z - e) - getTerrainHeight(x, z + e);
  const len = Math.hypot(nx, ny, nz) || 1;
  return { x: nx / len, y: ny / len, z: nz / len };
}

export function getBiomeWeights(x, z) {
  const y = getTerrainHeight(x, z);
  const dSalt = Math.hypot(x - 195, z - 125) + Math.sin(Math.atan2(z - 125, x - 195) * 3.0) * 18;
  const salt = smoothstep(205, 88, dSalt);
  const arch = smoothstep(245, 85, Math.hypot(x + 235, z - 115));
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

  // Warm sunset ochre/terracotta palette vs cool twilight slate Salt Basin (ZERO olive mud!)
  const cOchre = new THREE.Color('#da9248');
  const cSand = new THREE.Color('#c65934');
  const cCliff = new THREE.Color('#7f2e22');
  const cSalt = new THREE.Color('#9ab9cf');
  const cHigh = new THREE.Color('#9a623c');

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    const y = getTerrainHeight(x, z);
    pos.setY(i, y);

    const n = getTerrainNormal(x, z);
    const slope = Math.max(0, Math.min(1, (1 - n.y) * 4.4));
    const bw = getBiomeWeights(x, z);
    saltWeights[i] = bw.salt;
    archWeights[i] = bw.arch;

    // Warm strata banding on slopes + sunlit ochre ridges
    const strata = Math.sin(y * 0.55) * 0.05;
    const mix = cOchre.clone()
      .lerp(cSand, bw.arch * 0.86)
      .lerp(cHigh, bw.highland * 0.72)
      .lerp(cCliff, slope * 0.76)
      .lerp(cSalt, bw.salt * 0.94);
    const reliefShade = 0.85 + Math.max(-0.14, Math.min(0.20, y * 0.0085)) + strata - slope * 0.12;
    mix.multiplyScalar(reliefShade);

    baseCols[i * 3] = mix.r; baseCols[i * 3 + 1] = mix.g; baseCols[i * 3 + 2] = mix.b;
    colArr[i * 3] = mix.r; colArr[i * 3 + 1] = mix.g; colArr[i * 3 + 2] = mix.b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colArr, 3));
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, map: textures.terrainGrain, roughness: 0.88, metalness: 0.04 }));
  mesh.receiveShadow = true;

  // Soft-feathered shimmering crystalline twilight salt-mirror flat (NO hard polygonal lake edge!)
  const alphaCanvas = document.createElement('canvas');
  alphaCanvas.width = 128; alphaCanvas.height = 128;
  const actx = alphaCanvas.getContext('2d');
  const ag = actx.createRadialGradient(64, 64, 18, 64, 64, 62);
  ag.addColorStop(0, '#ffffff'); ag.addColorStop(0.72, '#d8d8d8'); ag.addColorStop(1, '#000000');
  actx.fillStyle = ag; actx.fillRect(0, 0, 128, 128);
  const alphaTex = new THREE.CanvasTexture(alphaCanvas);

  const saltPan = new THREE.Mesh(
    new THREE.CircleGeometry(176, 56),
    new THREE.MeshStandardMaterial({
      map: textures.saltMirror,
      alphaMap: alphaTex,
      color: '#a8cbe0',
      roughness: 0.16,
      metalness: 0.42,
      transparent: true,
      opacity: 0.92,
    })
  );
  saltPan.rotation.x = -Math.PI / 2;
  saltPan.position.set(195, -2.55, 125);
  saltPan.receiveShadow = true;

  function updateTint(windState) {
    const saltLee = windState.regions.salt_basin.status === 'lee_zone';
    const archFast = windState.regions.red_arch.status === 'fast_lane';
    const attr = geo.attributes.color;
    const cLee = new THREE.Color('#34587e');
    const cFast = new THREE.Color('#ffaa3b');
    for (let i = 0; i < attr.count; i++) {
      let r = baseCols[i * 3], g = baseCols[i * 3 + 1], b = baseCols[i * 3 + 2];
      const sw = saltWeights[i];
      if (saltLee && sw > 0.04) {
        const k = sw * 0.56;
        r = r * (1 - k) + cLee.r * k; g = g * (1 - k) + cLee.g * k; b = b * (1 - k) + cLee.b * k;
      }
      const aw = archWeights[i];
      if (archFast && aw > 0.08) {
        const k = aw * 0.16;
        r = r * (1 - k) + cFast.r * k; g = g * (1 - k) + cFast.g * k; b = b * (1 - k) + cFast.b * k;
      }
      attr.setXYZ(i, r, g, b);
    }
    attr.needsUpdate = true;
    saltPan.material.color.set(saltLee ? '#7da6cc' : '#dcebf4');
  }

  return { mesh, saltPan, updateTint };
}

function terraced(t, height) {
  if (t <= 0) return 0;
  const s = t * 3.0, idx = Math.floor(s), f = s - idx;
  return Math.min(1, (idx + Math.pow(f, 0.52) * 0.32 + f * 0.68) / 3.0) * height;
}

function pointToSeg(px, pz, ax, az, bx, bz) {
  const vx = bx - ax, vz = bz - az, c1 = (px - ax) * vx + (pz - az) * vz;
  if (c1 <= 0) return Math.hypot(px - ax, pz - az);
  const c2 = vx * vx + vz * vz;
  if (c2 <= c1) return Math.hypot(px - bx, pz - bz);
  const t = c1 / c2;
  return Math.hypot(px - (ax + t * vx), pz - (az + t * vz));
}
