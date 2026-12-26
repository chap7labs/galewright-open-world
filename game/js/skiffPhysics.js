// GALEWRIGHT — Land-skiff aerodynamics, rigLoad, Thermal Wind-Kite glider, and Rival VEX.

import { WORLD_HALF, getRegionAt } from './worldData.js';
import { getTerrainHeight, getTerrainNormal } from './terrainGeometry.js';
import { sampleWindAt } from './windField.js';

export function createSkiffState(x = 32, z = 4, heading = Math.PI * 1.18) {
  return {
    x, y: getTerrainHeight(x, z), z, vx: 0, vz: 0, speed: 0, heading, angularVel: 0,
    sailTrimRad: 0.35, autoTrim: true, heelRad: 0, pitchRad: 0, sailBillow: 0.5,
    localWindKt: 30, localWindStatus: 'steady', localWindDirRad: Math.PI,
    regionId: getRegionAt(x, z).id, anchored: false, wakeTimer: 0, rigLoad: 24, trimBonus: 1.0, saltBonus: 1.0,
  };
}

export function updateSkiffSailForce(skiff, windState, input, dt) {
  const wind = sampleWindAt(skiff.x, skiff.z, windState);
  skiff.localWindKt = wind.kt; skiff.localWindStatus = wind.status; skiff.localWindDirRad = wind.dirRad;
  if (skiff.anchored) {
    skiff.sailBillow += (0.08 - skiff.sailBillow) * Math.min(1, dt * 4);
    return { fx: 0, fz: 0, lateral: 0, efficiency: 0, wind };
  }
  const fwdX = Math.sin(skiff.heading), fwdZ = Math.cos(skiff.heading);
  const rightX = Math.cos(skiff.heading), rightZ = -Math.sin(skiff.heading);
  const dotWind = wind.nx * fwdX + wind.nz * fwdZ, crossWind = wind.nx * rightX + wind.nz * rightZ;

  if (!skiff.autoTrim) {
    if (input.trimLeft) skiff.sailTrimRad -= dt * 1.35;
    if (input.trimRight) skiff.sailTrimRad += dt * 1.35;
    skiff.sailTrimRad = Math.max(-1.05, Math.min(1.05, skiff.sailTrimRad));
  } else {
    const ideal = Math.max(-0.85, Math.min(0.85, -crossWind * 0.72));
    skiff.sailTrimRad += (ideal - skiff.sailTrimRad) * Math.min(1, dt * 3.5);
  }
  const efficiency = Math.max(0.28, Math.min(1.28, (0.58 + 0.42 * Math.abs(crossWind) + Math.max(0, dotWind) * 0.36) * (dotWind < -0.78 ? 0.42 : 1))) * skiff.trimBonus;
  const throttle = input.forward ? 1.0 : input.back ? -0.45 : 0.25;
  const region = getRegionAt(skiff.x, skiff.z);
  const terrainBonus = region.terrainType === 'salt' ? 1.18 * skiff.saltBonus : 1.0;
  const stallFactor = wind.kt <= 14 ? 0.22 : wind.kt >= 42 ? 1.32 : 0.85;
  const thrust = throttle * wind.kt * efficiency * stallFactor * terrainBonus * 0.96;
  const lateral = crossWind * wind.kt * (0.45 + Math.abs(throttle) * 0.35);
  skiff.sailBillow += (Math.min(1.25, (wind.kt / 42) * efficiency) - skiff.sailBillow) * Math.min(1, dt * 5);
  return { fx: fwdX * thrust + wind.nx * wind.kt * 0.09, fz: fwdZ * thrust + wind.nz * wind.kt * 0.09, lateral, efficiency, wind };
}

export function integrateSkiffHeel(skiff, lateralForce, speed, dt) {
  const normal = getTerrainNormal(skiff.x, skiff.z);
  const fwdX = Math.sin(skiff.heading), fwdZ = Math.cos(skiff.heading);
  const sideSlope = normal.x * Math.cos(skiff.heading) - normal.z * Math.sin(skiff.heading);
  const targetHeel = skiff.anchored
    ? Math.max(-0.22, Math.min(0.22, sideSlope * 0.85 + Math.sin(skiff.localWindDirRad - skiff.heading) * 0.03))
    : Math.max(-0.40, Math.min(0.40, sideSlope * 0.65 + lateralForce * 0.015 + skiff.angularVel * speed * 0.008));
  skiff.heelRad += (targetHeel - skiff.heelRad) * Math.min(1, dt * 5.2);
  const slopeDot = normal.x * fwdX + normal.z * fwdZ;
  skiff.pitchRad += (Math.max(-0.32, Math.min(0.32, -slopeDot * 1.05)) - skiff.pitchRad) * Math.min(1, dt * 7.0);
  return slopeDot;
}

export function stepSkiffMotion(skiff, windState, input, dt) {
  const sail = updateSkiffSailForce(skiff, windState, input, dt);
  if (skiff.anchored) {
    skiff.vx *= Math.pow(0.05, dt); skiff.vz *= Math.pow(0.05, dt);
    skiff.speed = Math.hypot(skiff.vx, skiff.vz); skiff.angularVel = 0;
    skiff.rigLoad = Math.max(8, skiff.rigLoad - 16 * dt);
    skiff.y = getTerrainHeight(skiff.x, skiff.z); integrateSkiffHeel(skiff, 0, 0, dt);
    return sail;
  }
  const steer = (input.left ? 1 : 0) - (input.right ? 1 : 0);
  skiff.angularVel += (steer * 1.65 - skiff.angularVel) * Math.min(1, dt * 7.5);
  skiff.heading += skiff.angularVel * dt * (0.65 + Math.min(0.65, skiff.speed / 24));
  const region = getRegionAt(skiff.x, skiff.z); skiff.regionId = region.id;
  const normal = getTerrainNormal(skiff.x, skiff.z);
  skiff.vx += (sail.fx + normal.x * 34) * dt; skiff.vz += (sail.fz + normal.z * 34) * dt;

  const fwdX = Math.sin(skiff.heading), fwdZ = Math.cos(skiff.heading), rightX = Math.cos(skiff.heading), rightZ = -Math.sin(skiff.heading);
  const nextFwd = (skiff.vx * fwdX + skiff.vz * fwdZ) * Math.pow(region.friction * 0.42, dt);
  const nextLat = (skiff.vx * rightX + skiff.vz * rightZ) * Math.pow(0.16, dt);
  skiff.vx = fwdX * nextFwd + rightX * nextLat; skiff.vz = fwdZ * nextFwd + rightZ * nextLat;

  const maxSpeed = (skiff.localWindStatus === 'fast_lane' ? 42 : skiff.localWindStatus === 'lee_zone' ? 11 : 28) * (skiff.rigLoad > 85 ? 0.94 : 1);
  const spd = Math.hypot(skiff.vx, skiff.vz);
  if (spd > maxSpeed) { skiff.vx = (skiff.vx / spd) * maxSpeed; skiff.vz = (skiff.vz / spd) * maxSpeed; }

  const loadDelta = (input.trimLeft ? -26 : 0) + (sail.wind.kt >= 40 ? (sail.wind.kt - 34) * 0.48 : -14);
  skiff.rigLoad = Math.max(0, Math.min(100, skiff.rigLoad + loadDelta * dt));
  skiff.x = Math.max(-WORLD_HALF + 35, Math.min(WORLD_HALF - 35, skiff.x + skiff.vx * dt));
  skiff.z = Math.max(-WORLD_HALF + 35, Math.min(WORLD_HALF - 35, skiff.z + skiff.vz * dt));
  skiff.y = getTerrainHeight(skiff.x, skiff.z); skiff.speed = Math.hypot(skiff.vx, skiff.vz);
  integrateSkiffHeel(skiff, sail.lateral, skiff.speed, dt);
  skiff.wakeTimer += dt * (skiff.speed > 4 ? 1 : 0);
  return sail;
}

// 3rd Traversal Mode: Thermal Wind-Kite Glider ([G] KITE) — rides >=30 KT updrafts & spends Stamina.
export function canDeployKite(foot, windState) {
  if (!foot.active || foot.stamina < 18) return false;
  return sampleWindAt(foot.x, foot.z, windState).kt >= 30 || !foot.grounded || foot.onTowerDeck;
}

export function toggleWindKite(foot, windState) {
  if (foot.kiteActive) { foot.kiteActive = false; foot.kiteLift = 0; return false; }
  if (!canDeployKite(foot, windState)) return false;
  foot.kiteActive = true; foot.grounded = false; foot.vy = Math.max(foot.vy, 9.5);
  return true;
}

export function stepKiteGlide(foot, windState, input, dt, getSurfaceFn) {
  const wind = sampleWindAt(foot.x, foot.z, windState);
  foot.heading += ((input.left ? 1 : 0) - (input.right ? 1 : 0)) * 1.9 * dt;
  const gSpd = Math.max(14, Math.min(28, 13 + wind.kt * 0.28 + (input.forward ? 3.5 : 0)));
  const vx = Math.sin(foot.heading) * gSpd + wind.nx * wind.kt * 0.14;
  const vz = Math.cos(foot.heading) * gSpd + wind.nz * wind.kt * 0.14;
  foot.x = Math.max(-WORLD_HALF + 20, Math.min(WORLD_HALF - 20, foot.x + vx * dt));
  foot.z = Math.max(-WORLD_HALF + 20, Math.min(WORLD_HALF - 20, foot.z + vz * dt));
  foot.speed = Math.hypot(vx, vz);

  const updraft = wind.kt >= 30 ? (wind.kt - 26) * 0.44 : -5.2;
  foot.kiteLift = updraft;
  foot.vy = Math.max(-9.5, Math.min(8.5, foot.vy + (updraft - 7.8) * dt));
  foot.y += foot.vy * dt;
  foot.stamina = Math.max(0, foot.stamina - 14.5 * dt);

  const surf = getSurfaceFn ? getSurfaceFn(foot.x, foot.z, foot.y) : { ground: getTerrainHeight(foot.x, foot.z), onDeck: false };
  foot.onTowerDeck = surf.onDeck;
  if (foot.y <= surf.ground || foot.stamina <= 0) {
    if (foot.y <= surf.ground) { foot.y = surf.ground; foot.vy = 0; foot.grounded = true; }
    foot.kiteActive = false; foot.kiteLift = 0;
  }
  return wind;
}

// Autonomous Rival VEX sailing the exact same conserved 124 KT wind field via the Salt Basin rim.
export function createRivalState(x = 128, z = 148) {
  return {
    name: 'VEX', x, y: getTerrainHeight(x, z), z, vx: 0, vz: 0, speed: 0, heading: Math.PI * 1.48,
    heelRad: 0, pitchRad: 0, sailTrimRad: 0.12, sailBillow: 0.25, localWindKt: 32, localWindStatus: 'steady', stalled: false,
    waypoints: [{ x: 145, z: 165 }, { x: 80, z: 145 }, { x: -45, z: 130 }, { x: -245, z: 120 }], wpIndex: 1,
    track: [{ x: 255, z: 195 }, { x: 195, z: 155 }, { x: 128, z: 148 }],
  };
}

export function stepRivalSkiff(rival, windState, dt) {
  const wind = sampleWindAt(rival.x, rival.z, windState);
  rival.localWindKt = wind.kt; rival.localWindStatus = wind.status;
  rival.stalled = wind.kt <= 16 || (windState.regions.salt_basin.status === 'lee_zone' && Math.hypot(rival.x - 195, rival.z - 125) < 165);
  const wp = rival.waypoints[rival.wpIndex] ?? rival.waypoints[rival.waypoints.length - 1];
  const dx = wp.x - rival.x, dz = wp.z - rival.z;
  if (Math.hypot(dx, dz) < 28 && rival.wpIndex < rival.waypoints.length - 1) rival.wpIndex++;
  let diff = Math.atan2(dx, dz) - rival.heading;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  rival.heading += diff * Math.min(1, dt * 2.4);
  rival.speed += ((rival.stalled ? 3.8 : Math.min(26, wind.kt * 0.62)) - rival.speed) * Math.min(1, dt * 3.0);
  rival.vx = Math.sin(rival.heading) * rival.speed; rival.vz = Math.cos(rival.heading) * rival.speed;
  rival.x = Math.max(-WORLD_HALF + 35, Math.min(WORLD_HALF - 35, rival.x + rival.vx * dt));
  rival.z = Math.max(-WORLD_HALF + 35, Math.min(WORLD_HALF - 35, rival.z + rival.vz * dt));
  rival.y = getTerrainHeight(rival.x, rival.z);
  rival.sailBillow += ((rival.stalled ? 0.14 : Math.min(1.15, wind.kt / 38)) - rival.sailBillow) * Math.min(1, dt * 4);
  rival.heelRad = rival.stalled ? 0.03 : -0.18;
  const n = getTerrainNormal(rival.x, rival.z);
  rival.pitchRad = -(n.x * Math.sin(rival.heading) + n.z * Math.cos(rival.heading)) * 0.85;
  return wind;
}
