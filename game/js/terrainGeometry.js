// GALEWRIGHT — Authoritative sculpted sunset heightfield, slope normals, warm-vs-cool biome mesh.

import * as THREE from '../vendor/three.module.min.js';
import { WORLD_HALF } from './worldData.js';

function smoothstep(e0, e1, x) { const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t); }

export function getTerrainHeight(x, z) {
  const distCenter = Math.hypot(x, z);
  let h = 6.2 + Math.sin(x * 0.0115 + z * 0.0065) * 6.8 + Math.cos(x * 0.0072 - z * 0.0122) * 4.9
    + Math.sin((x + z * 1.15) * 0.022) * 2.1 + Math.cos((x - z * 0.7) * 0.016) * 1.4;

  const archCorridor = smoothstep(130, 52, Math.hypot(x + 210, z - 105));
  h = h * (1 - archCorridor * 0.72) + 2.8 * (archCorridor * 0.72);
  h += terraced(Math.max(
    smoothstep(82, 26, Math.hypot(x + 318, z - 28)),
    smoothstep(92, 28, Math.hypot(x + 172, z - 208)) * 0.92,
    smoothstep(135, 42, Math.hypot(x + 390, z - 155)) * 1.08
  ), 36.0);

  const dSalt = Math.hypot(x - 195, z - 125) + Math.sin(Math.atan2(z - 125, x - 195) * 3.0) * 18;
  const saltBowl = smoothstep(205, 84, dSalt);
  h += Math.exp(-Math.pow((dSalt - 216) / 42, 2)) * 13.0;
  h = h * (1 - saltBowl * 0.92) + (-3.8) * (saltBowl * 0.92);

  h += smoothstep(185, 55, Math.hypot(x + 105, z + 185)) * 10.5;
  h += terraced(smoothstep(210, 82, Math.hypot(x - 175, z + 185)), 28.0);
  const t4Mask = smoothstep(82, 24, Math.hypot(x - 75, z + 95));
  h = h * (1 - t4Mask * 0.85) + Math.max(h, 4.5 + terraced(t4Mask, 23.0)) * (t4Mask * 0.85);
  const rampMask = smoothstep(52, 10, Math.hypot(x - 34, z + 56));
  h = h * (1 - rampMask * 0.45) + 9.2 * (rampMask * 0.45);

  h += terraced(smoothstep(50, 18, Math.hypot(x + 335, z - 35)), 11.5);
  h += terraced(smoothstep(50, 18, Math.hypot(x + 45, z + 315)), 10.5);
  h += terraced(smoothstep(48, 16, Math.hypot(x - 145, z - 295)), 7.5);
  const kMask = smoothstep(44, 12, Math.hypot(x - 125, z - 42));
  h = h * (1 - kMask * 0.78) + (-2.4) * (kMask * 0.78);

  const laneCut = smoothstep(72, 22, pointToSeg(x, z, 28, -32, -240, 118));
  h = h * (1 - laneCut * 0.56) + 3.0 * (laneCut * 0.56);
  h = h * (1 - saltBowl * 0.90) + (-3.8) * (saltBowl * 0.90);

  const rimStart = WORLD_HALF - 155;
  if (distCenter > rimStart) {
    const t = Math.min(1.25, (distCenter - rimStart) / 170);
    h += terraced(Math.min(1, t), 88.0 * (0.74 + 0.26 * Math.sin(Math.atan2(z, x) * 6.0 + 0.6)));
  }
  return h;
}

export function getTerrainNormal(x, z) {
  const e = 2.0, nx = getTerrainHeight(x - e, z) - getTerrainHeight(x + e, z), nz = getTerrainHeight(x, z - e) - getTerrainHeight(x, z + e);
  const len = Math.hypot(nx, 2 * e, nz) || 1;
  return { x: nx / len, y: (2 * e) / len, z: nz / len };
}

export function getBiomeWeights(x, z) {
  const y = getTerrainHeight(x, z);
  const dSalt = Math.hypot(x - 195, z - 125) + Math.sin(Math.atan2(z - 125, x - 195) * 3.0) * 18;
  return {
    salt: smoothstep(205, 88, dSalt),
    arch: smoothstep(245, 85, Math.hypot(x + 235, z - 115)),
    highland: Math.max(smoothstep(18, 28, y), smoothstep(180, 75, Math.hypot(x - 175, z + 185)) * 0.85),
    y,
  };
}

export function buildTerrainMesh(textures) {
  const geo = new THREE.PlaneGeometry(WORLD_HALF * 2, WORLD_HALF * 2, 168, 168); geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  const colArr = new Float32Array(pos.count * 3), baseCols = new Float32Array(pos.count * 3);
  const saltWeights = new Float32Array(pos.count), archWeights = new Float32Array(pos.count);
  const cOchre = new THREE.Color('#da9248'), cSand = new THREE.Color('#c65934'), cCliff = new THREE.Color('#7f2e22'), cSalt = new THREE.Color('#9ab9cf'), cHigh = new THREE.Color('#9a623c');

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i), y = getTerrainHeight(x, z); pos.setY(i, y);
    const slope = Math.max(0, Math.min(1, (1 - getTerrainNormal(x, z).y) * 4.4));
    const bw = getBiomeWeights(x, z); saltWeights[i] = bw.salt; archWeights[i] = bw.arch;
    const mix = cOchre.clone().lerp(cSand, bw.arch * 0.86).lerp(cHigh, bw.highland * 0.72).lerp(cCliff, slope * 0.76).lerp(cSalt, bw.salt * 0.94);
    mix.multiplyScalar(0.85 + Math.max(-0.14, Math.min(0.20, y * 0.0085)) + Math.sin(y * 0.55) * 0.05 - slope * 0.12);
    baseCols[i * 3] = colArr[i * 3] = mix.r; baseCols[i * 3 + 1] = colArr[i * 3 + 1] = mix.g; baseCols[i * 3 + 2] = colArr[i * 3 + 2] = mix.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colArr, 3)); geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, map: textures.terrainGrain, roughness: 0.88, metalness: 0.04 }));
  mesh.receiveShadow = true;

  const ac = document.createElement('canvas'); ac.width = ac.height = 128;
  const actx = ac.getContext('2d'), ag = actx.createRadialGradient(64, 64, 18, 64, 64, 62);
  ag.addColorStop(0, '#ffffff'); ag.addColorStop(0.72, '#d8d8d8'); ag.addColorStop(1, '#000000');
  actx.fillStyle = ag; actx.fillRect(0, 0, 128, 128);
  const saltPan = new THREE.Mesh(
    new THREE.CircleGeometry(176, 56),
    new THREE.MeshStandardMaterial({ map: textures.saltMirror, alphaMap: new THREE.CanvasTexture(ac), color: '#68d4ee', emissive: '#165874', emissiveIntensity: 0.28, roughness: 0.14, metalness: 0.38, transparent: true, opacity: 0.95 })
  );
  saltPan.rotation.x = -Math.PI / 2; saltPan.position.set(195, -2.55, 125); saltPan.receiveShadow = true;

  function updateTint(windState, preset = 'sunset') {
    const saltLee = windState.regions.salt_basin.status === 'lee_zone', archFast = windState.regions.red_arch.status === 'fast_lane';
    const attr = geo.attributes.color, cLee = new THREE.Color(preset === 'saltTwilight' ? '#70c4e2' : '#408cb8'), cFast = new THREE.Color('#ffaa3b');
    const cAlp = new THREE.Color('#4d8a42'), cTerra = new THREE.Color('#c86438'), cCool = new THREE.Color('#6a8fb0');
    for (let i = 0; i < attr.count; i++) {
      let r = baseCols[i * 3], g = baseCols[i * 3 + 1], b = baseCols[i * 3 + 2];
      if (preset === 'alpineDay') {
        const gK = (1 - saltWeights[i]) * (1 - archWeights[i] * 0.78) * 0.56;
        r = r * (1 - gK) + cAlp.r * gK; g = g * (1 - gK) + cAlp.g * gK; b = b * (1 - gK) + cAlp.b * gK;
        if (archWeights[i] > 0.1) { const tK = archWeights[i] * 0.42; r = r * (1 - tK) + cTerra.r * tK; g = g * (1 - tK) + cTerra.g * tK; b = b * (1 - tK) + cTerra.b * tK; }
      } else if (preset === 'saltTwilight') {
        const sK = 0.34 + saltWeights[i] * 0.36;
        r = r * (1 - sK) + cCool.r * sK; g = g * (1 - sK) + cCool.g * sK; b = b * (1 - sK) + cCool.b * sK;
      }
      if (saltLee && saltWeights[i] > 0.04) { const k = saltWeights[i] * 0.56; r = r * (1 - k) + cLee.r * k; g = g * (1 - k) + cLee.g * k; b = b * (1 - k) + cLee.b * k; }
      if (archFast && archWeights[i] > 0.08 && preset !== 'saltTwilight') { const k = archWeights[i] * 0.16; r = r * (1 - k) + cFast.r * k; g = g * (1 - k) + cFast.g * k; b = b * (1 - k) + cFast.b * k; }
      attr.setXYZ(i, r, g, b);
    }
    attr.needsUpdate = true;
    saltPan.material.color.set(preset === 'saltTwilight' ? '#b8f0ff' : saltLee ? '#62cbe8' : '#bce8f6');
    saltPan.material.emissiveIntensity = preset === 'saltTwilight' ? 0.36 : 0.24;
  }
  return { mesh, saltPan, updateTint };
}

function terraced(t, height) { if (t <= 0) return 0; const s = t * 3.0, idx = Math.floor(s), f = s - idx; return Math.min(1, (idx + Math.pow(f, 0.52) * 0.32 + f * 0.68) / 3.0) * height; }

function pointToSeg(px, pz, ax, az, bx, bz) {
  const vx = bx - ax, vz = bz - az, c1 = (px - ax) * vx + (pz - az) * vz;
  if (c1 <= 0) return Math.hypot(px - ax, pz - az);
  const c2 = vx * vx + vz * vz;
  if (c2 <= c1) return Math.hypot(px - bx, pz - bz);
  const t = c1 / c2;
  return Math.hypot(px - (ax + t * vx), pz - (az + t * vz));
}
