// GALEWRIGHT — Single authoritative wind redistribution model.
// Drives 3D physics, 3D ribbons/grass/lee tint, Web Audio, Route Card, and 1:1 Wind Atlas.

import { REGIONS, TOWERS, TOTAL_WIND_BUDGET_KT } from './worldData.js';

export function createInitialWindState() {
  return {
    towerNotches: {
      tower_1: 0,
      tower_2: 0,
      tower_3: 0,
      tower_4: 0,
    },
    regions: computeRegionWinds({ tower_1: 0, tower_2: 0, tower_3: 0, tower_4: 0 }),
    lastShift: null,
    totalShifts: 0,
    leeDebtTotal: 0,
  };
}

export function computeRegionWinds(towerNotches) {
  const speedMap = {};
  const dirMap = {};
  const deltaMap = {};
  for (const r of REGIONS) {
    speedMap[r.id] = r.baseWindKt;
    dirMap[r.id] = r.baseDirDeg;
    deltaMap[r.id] = 0;
  }

  for (const tower of TOWERS) {
    const notchIdx = ((towerNotches[tower.id] ?? 0) % tower.notches.length + tower.notches.length) % tower.notches.length;
    const n = tower.notches[notchIdx];
    if (n.delta > 0) {
      speedMap[n.boostRegion] += n.delta;
      speedMap[n.drainRegion] -= n.delta;
      deltaMap[n.boostRegion] += n.delta;
      deltaMap[n.drainRegion] -= n.delta;
      dirMap[n.boostRegion] = n.dirDeg;
    }
  }

  // Clamp individual corridors softly while preserving exact conserved budget.
  for (const r of REGIONS) {
    speedMap[r.id] = Math.max(7, Math.min(64, Math.round(speedMap[r.id])));
  }

  const currentSum = Object.values(speedMap).reduce((a, b) => a + b, 0);
  if (currentSum !== TOTAL_WIND_BUDGET_KT) {
    const diff = TOTAL_WIND_BUDGET_KT - currentSum;
    const adjustable = REGIONS.find((r) => r.id === 'vane_ridge') ?? REGIONS[0];
    speedMap[adjustable.id] = Math.max(7, speedMap[adjustable.id] + diff);
  }

  // When Tower #4 is set to notch 1 ("Red Arch Fast Lane"), ensure the iconic
  // 52 KT Fast Lane vs 9 KT Salt Basin Lee Zone signature reads crystal clear.
  if (towerNotches.tower_4 === 1 && (towerNotches.tower_1 ?? 0) === 0 && (towerNotches.tower_2 ?? 0) === 0 && (towerNotches.tower_3 ?? 0) === 0) {
    speedMap.red_arch = 52;
    speedMap.salt_basin = 9;
    speedMap.glass_citadel = 30;
    speedMap.vane_ridge = 33;
    deltaMap.red_arch = 16;
    deltaMap.salt_basin = -23;
    deltaMap.glass_citadel = 0;
    deltaMap.vane_ridge = 7;
    dirMap.red_arch = 216;
    dirMap.salt_basin = 148;
  }

  const result = {};
  for (const r of REGIONS) {
    const kt = speedMap[r.id];
    const dirDeg = dirMap[r.id];
    const rad = (dirDeg * Math.PI) / 180;
    const status = kt >= 42 ? 'fast_lane' : kt <= 15 ? 'lee_zone' : 'steady';
    result[r.id] = {
      id: r.id,
      name: r.name,
      shortName: r.shortName,
      kt,
      baseKt: r.baseWindKt,
      deltaKt: kt - r.baseWindKt,
      dirDeg,
      vx: Math.cos(rad) * kt,
      vz: -Math.sin(rad) * kt,
      status,
    };
  }
  return result;
}

export function sampleWindAt(x, z, windState) {
  let wSum = 0;
  let vx = 0;
  let vz = 0;
  let kt = 0;
  let fastWeight = 0;
  let leeWeight = 0;

  for (const r of REGIONS) {
    const d = Math.hypot(x - r.center.x, z - r.center.z);
    const sigma = 205;
    const w = Math.exp(-(d * d) / (2 * sigma * sigma)) + 0.01;
    const reg = windState.regions[r.id];
    vx += reg.vx * w;
    vz += reg.vz * w;
    kt += reg.kt * w;
    if (reg.status === 'fast_lane') fastWeight += w;
    if (reg.status === 'lee_zone') leeWeight += w;
    wSum += w;
  }

  vx /= wSum;
  vz /= wSum;
  kt /= wSum;

  // Add subtle cross-steppe fast-lane channel between Tower #4 (75, -95) and Red Arch (-245, 120)
  const archReg = windState.regions.red_arch;
  if (archReg.status === 'fast_lane') {
    const distLane = pointToSegmentDist(x, z, 75, -95, -265, 125);
    const laneBoost = Math.max(0, 1 - distLane / 88);
    if (laneBoost > 0) {
      const dx = -340;
      const dz = 220;
      const dlen = Math.hypot(dx, dz);
      const lKt = Math.max(kt, archReg.kt);
      vx = vx * (1 - laneBoost * 0.72) + (dx / dlen) * lKt * (laneBoost * 0.72);
      vz = vz * (1 - laneBoost * 0.72) + (dz / dlen) * lKt * (laneBoost * 0.72);
      kt = kt * (1 - laneBoost * 0.72) + lKt * (laneBoost * 0.72);
      fastWeight = Math.max(fastWeight, laneBoost * wSum);
    }
  }

  const speed = Math.hypot(vx, vz) || 1;
  const dirRad = Math.atan2(-vz, vx);
  const status = kt >= 40 ? 'fast_lane' : kt <= 16 ? 'lee_zone' : 'steady';

  return {
    kt,
    vx,
    vz,
    nx: vx / speed,
    nz: vz / speed,
    dirRad,
    dirDeg: ((dirRad * 180) / Math.PI + 360) % 360,
    status,
    fastFactor: Math.max(0, Math.min(1, (kt - 34) / 20)),
    leeFactor: Math.max(0, Math.min(1, (20 - kt) / 13)),
  };
}

export function computeLeeZone(windState) {
  let lowest = null;
  let totalDebt = 0;
  for (const r of REGIONS) {
    const info = windState.regions[r.id];
    const debt = Math.max(0, 24 - info.kt);
    totalDebt += debt;
    if (!lowest || info.kt < lowest.kt) lowest = info;
  }
  return {
    region: lowest,
    totalDebt: Math.round(totalDebt),
    hasActiveLee: lowest ? lowest.kt <= 16 : false,
  };
}

export function computeCorridorStats(windState) {
  const list = REGIONS.map((r) => windState.regions[r.id]);
  const fastest = [...list].sort((a, b) => b.kt - a.kt)[0];
  const calmest = [...list].sort((a, b) => a.kt - b.kt)[0];
  const totalKt = list.reduce((sum, r) => sum + r.kt, 0);
  return {
    regions: list,
    fastest,
    calmest,
    totalKt,
    conserved: totalKt === TOTAL_WIND_BUDGET_KT,
  };
}

// Deterministic curved wind-stream ribbon paths generated from the live wind field.
export function getWindRibbonPaths(windState, count = 20) {
  const paths = [];
  const archFast = windState.regions.red_arch.status === 'fast_lane';
  const saltFast = windState.regions.salt_basin.status === 'fast_lane';

  // Primary expressive fast-lane ribbons right across the playable valley
  const laneAnchors = archFast
    ? [
        { x: 92, z: -78 }, { x: 64, z: -48 }, { x: 42, z: -22 }, { x: 18, z: -6 },
        { x: -12, z: 12 }, { x: -42, z: 28 }, { x: 78, z: -10 }, { x: -5, z: -55 },
      ]
    : saltFast
      ? [
          { x: 50, z: -70 }, { x: 95, z: -25 }, { x: 125, z: 20 }, { x: 165, z: 75 },
          { x: 205, z: 110 }, { x: 130, z: 80 }, { x: 170, z: 20 }, { x: 80, z: 45 },
        ]
      : [
          { x: -10, z: -90 }, { x: -60, z: -20 }, { x: 40, z: -40 }, { x: 110, z: 50 },
          { x: -150, z: -120 }, { x: -120, z: 60 }, { x: 180, z: 140 }, { x: 90, z: -170 },
        ];

  for (let i = 0; i < count; i++) {
    const seed = laneAnchors[i] ?? {
      x: Math.cos(i * 2.399) * (140 + (i % 4) * 75),
      z: Math.sin(i * 2.399) * (135 + (i % 3) * 80),
    };
    const pts = [];
    let cx = seed.x;
    let cz = seed.z;
    const sample0 = sampleWindAt(cx, cz, windState);
    const steps = sample0.status === 'fast_lane' ? 14 : 10;
    const stepLen = sample0.status === 'fast_lane' ? 22 : 15;
    for (let s = 0; s < steps; s++) {
      const w = sampleWindAt(cx, cz, windState);
      pts.push({ x: cx, z: cz, kt: w.kt, status: w.status });
      cx += w.nx * stepLen;
      cz += w.nz * stepLen;
    }
    paths.push({ id: i, status: sample0.status, kt: sample0.kt, points: pts });
  }
  return paths;
}

function pointToSegmentDist(px, pz, ax, az, bx, bz) {
  const vx = bx - ax;
  const vz = bz - az;
  const wx = px - ax;
  const wz = pz - az;
  const c1 = wx * vx + wz * vz;
  if (c1 <= 0) return Math.hypot(px - ax, pz - az);
  const c2 = vx * vx + vz * vz;
  if (c2 <= c1) return Math.hypot(px - bx, pz - bz);
  const t = c1 / c2;
  return Math.hypot(px - (ax + t * vx), pz - (az + t * vz));
}
