// GALEWRIGHT — Low-horizon adventure chase camera, explorer shoulder cam, and mouse orbit.

import { getTerrainHeight } from './terrainGeometry.js';

export function createCameraState() {
  return {
    yawOffset: 0,
    pitchOffset: 0,
    currentPos: { x: 40, y: 16, z: 32 },
    currentLook: { x: -40, y: 7, z: 10 },
    yaw: Math.PI,
    fov: 56,
    override: null,
  };
}

export function updateAdventureCamera(camera, camState, skiff, foot, dt) {
  if (camState.override) {
    camera.position.set(camState.override.pos.x, camState.override.pos.y, camState.override.pos.z);
    camera.lookAt(camState.override.look.x, camState.override.look.y, camState.override.look.z);
    camera.fov = camState.override.fov ?? 58;
    camera.updateProjectionMatrix();
    return;
  }

  let targetPos;
  let targetLook;
  let targetFov = 56;

  if (foot.active) {
    const yaw = foot.heading + camState.yawOffset;
    camState.yaw = yaw;
    const dist = foot.kiteActive ? 15.5 : 11.5;
    const height = (foot.kiteActive ? 6.2 : 4.6) + camState.pitchOffset * 6;
    targetPos = { x: foot.x - Math.sin(yaw) * dist, y: foot.y + height, z: foot.z - Math.cos(yaw) * dist };
    targetLook = { x: foot.x + Math.sin(yaw) * 16, y: foot.y + (foot.kiteActive ? 3.2 : 2.4), z: foot.z + Math.cos(yaw) * 16 };
    targetFov = foot.kiteActive ? 62 : 55;
  } else {
    const yaw = skiff.heading + camState.yawOffset;
    camState.yaw = yaw;
    const fastKick = skiff.localWindStatus === 'fast_lane' ? 6.5 : 0;
    const dist = 21 + Math.min(6, skiff.speed * 0.12);
    const height = 8.4 + camState.pitchOffset * 10;
    targetPos = { x: skiff.x - Math.sin(yaw) * dist, y: skiff.y + height, z: skiff.z - Math.cos(yaw) * dist };
    targetLook = { x: skiff.x + Math.sin(yaw) * 28, y: skiff.y + 4.4, z: skiff.z + Math.cos(yaw) * 28 };
    targetFov = 56 + fastKick;
  }

  const floorY = getTerrainHeight(targetPos.x, targetPos.z) + 2.4;
  if (targetPos.y < floorY) targetPos.y = floorY;

  const alpha = Math.min(1, dt * 6.0);
  camState.currentPos.x += (targetPos.x - camState.currentPos.x) * alpha;
  camState.currentPos.y += (targetPos.y - camState.currentPos.y) * alpha;
  camState.currentPos.z += (targetPos.z - camState.currentPos.z) * alpha;

  camState.currentLook.x += (targetLook.x - camState.currentLook.x) * alpha;
  camState.currentLook.y += (targetLook.y - camState.currentLook.y) * alpha;
  camState.currentLook.z += (targetLook.z - camState.currentLook.z) * alpha;

  camera.position.set(camState.currentPos.x, camState.currentPos.y, camState.currentPos.z);
  camera.lookAt(camState.currentLook.x, camState.currentLook.y, camState.currentLook.z);

  camState.fov += (targetFov - camState.fov) * Math.min(1, dt * 4);
  if (Math.abs(camera.fov - camState.fov) > 0.05) {
    camera.fov = camState.fov;
    camera.updateProjectionMatrix();
  }
}
