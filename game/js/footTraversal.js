// GALEWRIGHT — Seamless dismount/remount, animated explorer foot traversal, and tower wheel interaction.

import { TOWERS, DISCOVERIES, WORLD_HALF } from './worldData.js';
import { getTerrainHeight } from './terrainGeometry.js';
import { redirectWindAtTower } from './windTower.js';

export function createFootState(x = 32, z = 4) {
  return {
    active: false, x, y: getTerrainHeight(x, z), z, vy: 0, heading: 0, speed: 0,
    grounded: true, walkCycle: 0, pushAnim: 0, stamina: 100, kiteActive: false, kiteLift: 0,
    nearbyTowerId: null, nearbyDiscoveryId: null, canRemount: false, onTowerDeck: false,
  };
}

export function dismountSkiff(skiff, foot) {
  if (foot.active) return false;
  skiff.anchored = true; foot.active = true; foot.kiteActive = false;
  foot.x = skiff.x + Math.cos(skiff.heading) * 3.8;
  foot.z = skiff.z - Math.sin(skiff.heading) * 3.8;
  foot.y = getTerrainHeight(foot.x, foot.z);
  foot.vy = 0; foot.heading = skiff.heading; foot.grounded = true;
  return true;
}

export function remountSkiff(skiff, foot) {
  if (!foot.active) return false;
  if (Math.hypot(foot.x - skiff.x, foot.z - skiff.z) > 10.5) return false;
  foot.active = false; foot.kiteActive = false; skiff.anchored = false;
  return true;
}

export function getSurfaceHeightWithTowers(x, z, currentY = 0) {
  let ground = getTerrainHeight(x, z);
  let onDeck = false;
  for (const t of TOWERS) {
    const dx = x - t.x;
    const dz = z - t.z;
    const dist = Math.hypot(dx, dz);
    const baseY = getTerrainHeight(t.x, t.z);
    const deckY = baseY + t.deckHeight;
    // Tower upper platform
    if (dist <= 7.8 && currentY >= deckY - 3.2) {
      ground = Math.max(ground, deckY);
      onDeck = true;
    } else if (dist >= 6.8 && dist <= t.baseRadius + 2.5) {
      // Spiral stone ramp leading seamlessly onto the wheel deck
      let ang = Math.atan2(dz, dx) - t.rampAngle;
      while (ang < 0) ang += Math.PI * 2;
      while (ang > Math.PI * 2) ang -= Math.PI * 2;
      const frac = Math.min(1, ang / (Math.PI * 1.45));
      const rampY = baseY + frac * t.deckHeight;
      if (Math.abs(currentY - rampY) < 4.0 || ang < 0.65) {
        ground = Math.max(ground, rampY);
      }
    }
  }
  return { ground, onDeck };
}

export function stepFootCharacter(foot, skiff, input, dt) {
  if (!foot.active) {
    foot.x = skiff.x; foot.y = skiff.y + 1.2; foot.z = skiff.z; foot.heading = skiff.heading;
    foot.speed = 0; foot.canRemount = false; foot.nearbyTowerId = null; foot.kiteActive = false;
    foot.stamina = Math.min(100, foot.stamina + 18 * dt);
    return;
  }

  let moveX = 0;
  let moveZ = 0;
  if (input.forward) moveZ += 1;
  if (input.back) moveZ -= 1;
  if (input.left) moveX += 1;
  if (input.right) moveX -= 1;

  // Move relative to current camera yaw if provided, else world axes
  const camYaw = input.cameraYaw ?? 0;
  const fX = Math.sin(camYaw);
  const fZ = Math.cos(camYaw);
  const rX = Math.cos(camYaw);
  const rZ = -Math.sin(camYaw);

  let wx = fX * moveZ + rX * moveX;
  let wz = fZ * moveZ + rZ * moveX;
  const mLen = Math.hypot(wx, wz);

  const runSpeed = input.sprint ? 16.5 : 11.2;
  if (mLen > 0.01) {
    wx /= mLen;
    wz /= mLen;
    foot.x = Math.max(-WORLD_HALF + 20, Math.min(WORLD_HALF - 20, foot.x + wx * runSpeed * dt));
    foot.z = Math.max(-WORLD_HALF + 20, Math.min(WORLD_HALF - 20, foot.z + wz * runSpeed * dt));
    const targetH = Math.atan2(wx, wz);
    let diff = targetH - foot.heading;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    foot.heading += diff * Math.min(1, dt * 10);
    foot.speed = runSpeed;
    foot.walkCycle += dt * (input.sprint ? 11.5 : 8.5);
  } else {
    foot.speed *= Math.pow(0.01, dt);
  }

  // Gravity & jumping / climbing
  if (input.jump && foot.grounded) {
    foot.vy = 11.8;
    foot.grounded = false;
  }
  foot.vy -= 28 * dt;
  foot.y += foot.vy * dt;

  const surf = getSurfaceHeightWithTowers(foot.x, foot.z, foot.y);
  foot.onTowerDeck = surf.onDeck;
  if (foot.y <= surf.ground) {
    foot.y = surf.ground; foot.vy = 0; foot.grounded = true;
    const drain = (input.sprint && mLen > 0.01) ? -7 : 22;
    foot.stamina = Math.max(0, Math.min(100, foot.stamina + drain * dt));
  }

  foot.pushAnim = Math.max(0, foot.pushAnim - dt * 1.6);
  foot.canRemount = Math.hypot(foot.x - skiff.x, foot.z - skiff.z) <= 10.5;

  // Check nearby Wind Tower wheel
  foot.nearbyTowerId = null;
  for (const t of TOWERS) {
    if (Math.hypot(foot.x - t.x, foot.z - t.z) <= 18) {
      foot.nearbyTowerId = t.id;
      break;
    }
  }

  // Check nearby unmarked discovery
  foot.nearbyDiscoveryId = null;
  for (const d of DISCOVERIES) {
    if (Math.hypot(foot.x - d.x, foot.z - d.z) <= 22) {
      foot.nearbyDiscoveryId = d.id;
      break;
    }
  }
}

export function interactNearby(foot, skiff, windState, towerStates, direction = 1) {
  if (foot.nearbyTowerId) {
    foot.pushAnim = 1.0;
    return {
      kind: 'tower_turn',
      shift: redirectWindAtTower(windState, towerStates, foot.nearbyTowerId, direction),
    };
  }
  if (foot.active && foot.canRemount) {
    remountSkiff(skiff, foot);
    return { kind: 'remount' };
  }
  return null;
}
