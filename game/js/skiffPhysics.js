// GALEWRIGHT — Land-skiff sail aerodynamics, chassis heel/tilt, terrain glide, and wake.

import { WORLD_HALF, getRegionAt } from './worldData.js';
import { getTerrainHeight, getTerrainNormal } from './terrainGeometry.js';
import { sampleWindAt } from './windField.js';

export function createSkiffState(x = 32, z = 4, heading = Math.PI * 1.18) {
  return {
    x,
    y: getTerrainHeight(x, z),
    z,
    vx: 0,
    vz: 0,
    speed: 0,
    heading,
    angularVel: 0,
    sailTrimRad: 0.35,
    autoTrim: true,
    heelRad: 0,
    pitchRad: 0,
    sailBillow: 0.5,
    localWindKt: 30,
    localWindStatus: 'steady',
    localWindDirRad: Math.PI,
    regionId: getRegionAt(x, z).id,
    anchored: false,
    wakeTimer: 0,
    trimBonus: 1.0,
    saltBonus: 1.0,
  };
}

export function updateSkiffSailForce(skiff, windState, input, dt) {
  const wind = sampleWindAt(skiff.x, skiff.z, windState);
  skiff.localWindKt = wind.kt;
  skiff.localWindStatus = wind.status;
  skiff.localWindDirRad = wind.dirRad;

  if (skiff.anchored) {
    skiff.sailBillow += (0.08 - skiff.sailBillow) * Math.min(1, dt * 4);
    return { fx: 0, fz: 0, lateral: 0, efficiency: 0, wind };
  }

  // Forward unit vector of skiff
  const fwdX = Math.sin(skiff.heading);
  const fwdZ = Math.cos(skiff.heading);
  const rightX = Math.cos(skiff.heading);
  const rightZ = -Math.sin(skiff.heading);

  // Relative angle between wind flow and skiff heading
  const dotWind = wind.nx * fwdX + wind.nz * fwdZ;
  const crossWind = wind.nx * rightX + wind.nz * rightZ;

  // Manual or auto sail trim
  if (!skiff.autoTrim) {
    if (input.trimLeft) skiff.sailTrimRad -= dt * 1.35;
    if (input.trimRight) skiff.sailTrimRad += dt * 1.35;
    skiff.sailTrimRad = Math.max(-1.05, Math.min(1.05, skiff.sailTrimRad));
  } else {
    const idealTrim = Math.max(-0.85, Math.min(0.85, -crossWind * 0.72));
    skiff.sailTrimRad += (idealTrim - skiff.sailTrimRad) * Math.min(1, dt * 3.5);
  }

  // Polar sail efficiency: broad reach & tailwind shine, dead-headwind loses lift unless tacking.
  const reachFactor = 0.58 + 0.42 * Math.abs(crossWind) + Math.max(0, dotWind) * 0.36;
  const headPenalty = dotWind < -0.78 ? 0.42 : 1.0;
  const efficiency = Math.max(0.28, Math.min(1.28, reachFactor * headPenalty)) * skiff.trimBonus;

  // Drive force reacts sharply to Fast Lane vs Lee Zone!
  const throttle = (input.forward ? 1.0 : input.back ? -0.45 : 0.25);
  const region = getRegionAt(skiff.x, skiff.z);
  const terrainBonus = region.terrainType === 'salt' ? 1.18 * skiff.saltBonus : 1.0;
  const stallFactor = wind.kt <= 14 ? 0.22 : wind.kt >= 42 ? 1.32 : 0.85;
  const thrust = throttle * wind.kt * efficiency * stallFactor * terrainBonus * 0.96;

  // Slight steering drift + wind lateral push creating authentic heel
  const lateral = crossWind * wind.kt * (0.45 + Math.abs(throttle) * 0.35);
  skiff.sailBillow += (Math.min(1.25, (wind.kt / 42) * efficiency) - skiff.sailBillow) * Math.min(1, dt * 5);

  return {
    fx: fwdX * thrust + wind.nx * wind.kt * 0.09,
    fz: fwdZ * thrust + wind.nz * wind.kt * 0.09,
    lateral,
    efficiency,
    wind,
  };
}

export function integrateSkiffHeel(skiff, lateralForce, speed, dt) {
  const maxHeel = 0.40;
  const normal = getTerrainNormal(skiff.x, skiff.z);
  const rightX = Math.cos(skiff.heading);
  const rightZ = -Math.sin(skiff.heading);
  const sideSlope = normal.x * rightX + normal.z * rightZ;

  const targetHeel = skiff.anchored
    ? Math.max(-0.22, Math.min(0.22, sideSlope * 0.85 + Math.sin(skiff.localWindDirRad - skiff.heading) * 0.03))
    : Math.max(-maxHeel, Math.min(maxHeel, sideSlope * 0.65 + lateralForce * 0.015 + skiff.angularVel * speed * 0.008));
  skiff.heelRad += (targetHeel - skiff.heelRad) * Math.min(1, dt * 5.2);

  const fwdX = Math.sin(skiff.heading);
  const fwdZ = Math.cos(skiff.heading);
  const slopeDot = normal.x * fwdX + normal.z * fwdZ;
  const targetPitch = Math.max(-0.32, Math.min(0.32, -slopeDot * 1.05));
  skiff.pitchRad += (targetPitch - skiff.pitchRad) * Math.min(1, dt * 7.0);
  return slopeDot;
}

export function stepSkiffMotion(skiff, windState, input, dt) {
  const sail = updateSkiffSailForce(skiff, windState, input, dt);

  if (skiff.anchored) {
    skiff.vx *= Math.pow(0.05, dt);
    skiff.vz *= Math.pow(0.05, dt);
    skiff.speed = Math.hypot(skiff.vx, skiff.vz);
    skiff.angularVel = 0;
    skiff.y = getTerrainHeight(skiff.x, skiff.z);
    integrateSkiffHeel(skiff, 0, 0, dt);
    return sail;
  }

  const steerInput = (input.left ? 1 : 0) - (input.right ? 1 : 0);
  const steerRate = 1.65;
  skiff.angularVel += (steerInput * steerRate - skiff.angularVel) * Math.min(1, dt * 7.5);
  skiff.heading += skiff.angularVel * dt * (0.65 + Math.min(0.65, skiff.speed / 24));

  const region = getRegionAt(skiff.x, skiff.z);
  skiff.regionId = region.id;

  // Slope gravity: real uphill drag & downhill glide momentum
  const normal = getTerrainNormal(skiff.x, skiff.z);
  const slopeGravity = 34.0;
  skiff.vx += (sail.fx + normal.x * slopeGravity) * dt;
  skiff.vz += (sail.fz + normal.z * slopeGravity) * dt;

  // Keel / skate grip suppresses sideways slide slightly while keeping thrilling drift
  const fwdX = Math.sin(skiff.heading);
  const fwdZ = Math.cos(skiff.heading);
  const rightX = Math.cos(skiff.heading);
  const rightZ = -Math.sin(skiff.heading);

  const fwdVel = skiff.vx * fwdX + skiff.vz * fwdZ;
  const latVel = skiff.vx * rightX + skiff.vz * rightZ;
  const latDamp = Math.pow(0.16, dt);
  const fwdDrag = Math.pow(region.friction * 0.42, dt);

  const nextFwd = fwdVel * fwdDrag;
  const nextLat = latVel * latDamp;
  skiff.vx = fwdX * nextFwd + rightX * nextLat;
  skiff.vz = fwdZ * nextFwd + rightZ * nextLat;

  const maxSpeed = skiff.localWindStatus === 'fast_lane' ? 42 : skiff.localWindStatus === 'lee_zone' ? 11 : 28;
  const spd = Math.hypot(skiff.vx, skiff.vz);
  if (spd > maxSpeed) {
    skiff.vx = (skiff.vx / spd) * maxSpeed;
    skiff.vz = (skiff.vz / spd) * maxSpeed;
  }

  skiff.x = Math.max(-WORLD_HALF + 35, Math.min(WORLD_HALF - 35, skiff.x + skiff.vx * dt));
  skiff.z = Math.max(-WORLD_HALF + 35, Math.min(WORLD_HALF - 35, skiff.z + skiff.vz * dt));
  skiff.y = getTerrainHeight(skiff.x, skiff.z);
  skiff.speed = Math.hypot(skiff.vx, skiff.vz);

  integrateSkiffHeel(skiff, sail.lateral, skiff.speed, dt);
  skiff.wakeTimer += dt * (skiff.speed > 4 ? 1 : 0);
  return sail;
}

// Autonomous Rival VEX sailing the exact same conserved 124 KT wind field via the Salt Basin rim.
export function createRivalState(x = 128, z = 148) {
  return {
    name: 'VEX',
    x, y: getTerrainHeight(x, z), z,
    vx: 0, vz: 0, speed: 0,
    heading: Math.PI * 1.48,
    heelRad: 0, pitchRad: 0, sailTrimRad: 0.12, sailBillow: 0.25,
    localWindKt: 32, localWindStatus: 'steady', stalled: false,
    waypoints: [{ x: 145, z: 165 }, { x: 80, z: 145 }, { x: -45, z: 130 }, { x: -245, z: 120 }],
    wpIndex: 1,
    track: [{ x: 255, z: 195 }, { x: 195, z: 155 }, { x: 128, z: 148 }],
  };
}

export function stepRivalSkiff(rival, windState, dt) {
  const wind = sampleWindAt(rival.x, rival.z, windState);
  rival.localWindKt = wind.kt;
  rival.localWindStatus = wind.status;
  rival.stalled = wind.kt <= 16 || windState.regions.salt_basin.status === 'lee_zone' && Math.hypot(rival.x - 195, rival.z - 125) < 165;

  const wp = rival.waypoints[rival.wpIndex] ?? rival.waypoints[rival.waypoints.length - 1];
  const dx = wp.x - rival.x, dz = wp.z - rival.z;
  if (Math.hypot(dx, dz) < 28 && rival.wpIndex < rival.waypoints.length - 1) rival.wpIndex++;
  const targetH = Math.atan2(dx, dz);
  let diff = targetH - rival.heading;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  rival.heading += diff * Math.min(1, dt * 2.4);

  const targetSpd = rival.stalled ? 3.8 : Math.min(26, wind.kt * 0.62);
  rival.speed += (targetSpd - rival.speed) * Math.min(1, dt * 3.0);
  rival.vx = Math.sin(rival.heading) * rival.speed;
  rival.vz = Math.cos(rival.heading) * rival.speed;
  rival.x = Math.max(-WORLD_HALF + 35, Math.min(WORLD_HALF - 35, rival.x + rival.vx * dt));
  rival.z = Math.max(-WORLD_HALF + 35, Math.min(WORLD_HALF - 35, rival.z + rival.vz * dt));
  rival.y = getTerrainHeight(rival.x, rival.z);
  rival.sailBillow += ((rival.stalled ? 0.14 : Math.min(1.15, wind.kt / 38)) - rival.sailBillow) * Math.min(1, dt * 4);
  rival.heelRad = rival.stalled ? 0.03 : -0.18;
  const n = getTerrainNormal(rival.x, rival.z);
  rival.pitchRad = -(n.x * Math.sin(rival.heading) + n.z * Math.cos(rival.heading)) * 0.85;
  return wind;
}
