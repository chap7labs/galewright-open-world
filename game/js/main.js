// GALEWRIGHT — Main loop, input bindings, live callout anchors, and 3-biome ?shot=1..4 hooks.

import { getTowerById, DISCOVERIES } from './worldData.js';
import { getTerrainHeight } from './terrainGeometry.js';
import { createInitialWindState, sampleWindAt } from './windField.js';
import { createTowerStates, setTowerNotchDirect, updateTowerAnimation } from './windTower.js';
import { createSkiffState, stepSkiffMotion } from './skiffPhysics.js';
import { createFootState, dismountSkiff, remountSkiff, stepFootCharacter, interactNearby } from './footTraversal.js';
import { createDiscoveryState, checkEnvironmentalClues, discoverUnmarkedSite } from './discoverySystem.js';
import { createTaskState, computeRouteChoices, recordExpeditionStep, updateTaskProgress } from './taskSystem.js';
import { createCameraState, updateAdventureCamera } from './cameraController.js';
import { buildSteppeWorld } from './worldRenderer.js';
import { createWindAudio } from './windAudio.js';
import { createGameUI } from './gameUI.js';

const params = new URLSearchParams(window.location.search);
const shotMode = params.get('shot');
const container = document.getElementById('viewport');
const uiRoot = document.getElementById('ui-root');
const world = buildSteppeWorld(container);
const audio = createWindAudio();

const state = {
  wind: createInitialWindState(),
  towers: createTowerStates(),
  skiff: createSkiffState(16, 12, Math.PI * 1.24),
  foot: createFootState(16, 12),
  discovery: createDiscoveryState(),
  task: createTaskState(),
  camera: createCameraState(),
  player: { x: 16, z: 12 },
  routeTarget: null,
  atlasOpen: false,
  shiftBannerTimer: 0,
  forceShiftBanner: false,
  simTime: 0,
};

const input = { forward: false, back: false, left: false, right: false, trimLeft: false, trimRight: false, jump: false, sprint: false, cameraYaw: 0 };

const ui = createGameUI(uiRoot, {
  onToggleAtlas: () => { state.atlasOpen = !state.atlasOpen; },
  onSelectRoute: (idx) => selectRoute(idx),
  onToggleAudio: () => { audio.unlock(); audio.toggleMute(); },
});

function selectRoute(idx) {
  state.task.selectedRouteIndex = idx;
  const routes = computeRouteChoices(state.wind, state.discovery, state.player.x, state.player.z, state.foot.active);
  state.routeTarget = routes[idx]?.target ?? null;
}

function handleTowerInteract(dir = 1) {
  audio.unlock();
  const res = interactNearby(state.foot, state.skiff, state.wind, state.towers, dir);
  if (!res) return;
  if (res.kind === 'tower_turn' && res.shift) {
    audio.playTowerRatchet();
    state.shiftBannerTimer = 6.5;
    if (res.shift.gained && res.shift.drained) {
      recordExpeditionStep(state.task, `${res.shift.towerName}: ${res.shift.gained.name} ${res.shift.gained.beforeKt}→${res.shift.gained.afterKt} KT (drained ${res.shift.drained.name} to ${res.shift.drained.afterKt} KT).`);
    }
    state.wind.regions = { ...state.wind.regions };
  } else if (res.kind === 'remount') audio.playSailSnap();
}

window.addEventListener('keydown', (e) => {
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
  audio.unlock();
  if (e.code === 'KeyW' || e.code === 'ArrowUp') input.forward = true;
  if (e.code === 'KeyS' || e.code === 'ArrowDown') input.back = true;
  if (e.code === 'KeyA' || e.code === 'ArrowLeft') input.left = true;
  if (e.code === 'KeyD' || e.code === 'ArrowRight') input.right = true;
  if (e.code === 'KeyQ') input.trimLeft = true;
  if (e.code === 'KeyE' && !e.repeat) { if (state.foot.active) handleTowerInteract(1); else input.trimRight = true; }
  if (e.code === 'Space') input.jump = true;
  if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') input.sprint = true;
  if (e.code === 'KeyF' && !e.repeat) { if (state.foot.active) remountSkiff(state.skiff, state.foot); else dismountSkiff(state.skiff, state.foot); audio.playSailSnap(); }
  if (e.code === 'KeyM' && !e.repeat) state.atlasOpen = !state.atlasOpen;
  if (e.code === 'Digit1') selectRoute(0);
  if (e.code === 'Digit2') selectRoute(1);
  if (e.code === 'Digit3') selectRoute(2);
});
window.addEventListener('keyup', (e) => {
  if (e.code === 'KeyW' || e.code === 'ArrowUp') input.forward = false;
  if (e.code === 'KeyS' || e.code === 'ArrowDown') input.back = false;
  if (e.code === 'KeyA' || e.code === 'ArrowLeft') input.left = false;
  if (e.code === 'KeyD' || e.code === 'ArrowRight') input.right = false;
  if (e.code === 'KeyQ') input.trimLeft = false;
  if (e.code === 'KeyE') input.trimRight = false;
  if (e.code === 'Space') input.jump = false;
  if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') input.sprint = false;
});

let dragging = false, lastX = 0, lastY = 0;
container.addEventListener('mousedown', (e) => { audio.unlock(); dragging = true; lastX = e.clientX; lastY = e.clientY; });
window.addEventListener('mouseup', () => { dragging = false; });
window.addEventListener('mousemove', (e) => {
  if (!dragging) return;
  state.camera.yawOffset -= (e.clientX - lastX) * 0.006;
  state.camera.pitchOffset = Math.max(-0.25, Math.min(0.65, state.camera.pitchOffset + (e.clientY - lastY) * 0.004));
  lastX = e.clientX; lastY = e.clientY;
});
window.addEventListener('resize', () => world.resize());

// Live deterministic 3-biome showcase states for ?shot=1..4
function applyShotState(shot) {
  if (!shot) return;
  setTowerNotchDirect(state.wind, state.towers, 'tower_4', 1);
  recordExpeditionStep(state.task, 'Tower #4 turned: Red Arch 36→52 KT Fast Lane.');
  recordExpeditionStep(state.task, 'Lee Debt accepted: Salt Basin dropped 32→9 KT.');
  state.simTime = 12.4;

  if (shot === '1') {
    // Biome 1: Red-Rock Canyon Vista — Sculpted skiff hero foreground, Great Red Arch left, Glass Citadel center, Salt Basin Lee Zone right!
    state.skiff.x = -16; state.skiff.z = 278;
    state.skiff.y = getTerrainHeight(-16, 278);
    state.skiff.heading = Math.PI * 1.40;
    state.skiff.speed = 32; state.skiff.heelRad = -0.26; state.skiff.pitchRad = -0.04;
    state.skiff.sailTrimRad = 0.42; state.skiff.sailBillow = 1.24;
    state.skiff.localWindKt = 52; state.skiff.localWindStatus = 'fast_lane'; state.skiff.regionId = 'red_arch';
    state.foot.active = false;
    state.player.x = state.skiff.x; state.player.z = state.skiff.z;
    state.routeTarget = { x: -245, z: 120 };
    state.camera.override = { pos: { x: 8, y: 44, z: 368 }, look: { x: -28, y: 12, z: 118 }, fov: 66 };
  } else if (shot === '2') {
    // Biome 2: Highland Pine Mesa (Vane Ridge) — Pines, Tower #4 wheel, anchored skiff down slope, Glass Citadel & Red Arch!
    const t4 = getTowerById('tower_4');
    const deckY = getTerrainHeight(t4.x, t4.z) + t4.deckHeight;
    state.skiff.x = 18; state.skiff.z = -68; state.skiff.y = getTerrainHeight(18, -68);
    state.skiff.heading = Math.PI * 1.22; state.skiff.anchored = true; state.skiff.sailBillow = 0.16;
    state.foot.active = true; state.foot.x = t4.x - 2.3; state.foot.z = t4.z + 4.3; state.foot.y = deckY;
    state.foot.heading = Math.PI * 0.52; state.foot.pushAnim = 0.95; state.foot.nearbyTowerId = 'tower_4';
    state.player.x = state.foot.x; state.player.z = state.foot.z;
    state.forceShiftBanner = true; state.shiftBannerTimer = 999; state.routeTarget = { x: -245, z: 120 };
    state.camera.override = { pos: { x: t4.x + 17, y: deckY + 8.5, z: t4.z + 20 }, look: { x: t4.x - 41, y: deckY - 4.5, z: t4.z + 9 }, fov: 64 };
  } else if (shot === '3') {
    // Biome 3: Salt Basin & Glass Citadel Rim — White-cyan crystalline salt pan, Glass Citadel spires, Signal Kiln #4!
    for (const id of ['red_streamer_cache', 'brass_compass_pit', 'brine_mirror', 'signal_kiln_4']) {
      discoverUnmarkedSite(state.discovery, id, state.skiff);
    }
    const kiln = DISCOVERIES.find((d) => d.id === 'signal_kiln_4');
    state.discovery.toastTimer = 999;
    recordExpeditionStep(state.task, 'Discovered Signal Kiln #4 on Salt Basin rim via smoke plume.');
    state.skiff.x = kiln.x + 22; state.skiff.z = kiln.z + 18; state.skiff.y = getTerrainHeight(kiln.x + 22, kiln.z + 18);
    state.skiff.heading = Math.PI * 1.1; state.skiff.anchored = true; state.skiff.sailBillow = 0.12;
    state.skiff.localWindKt = 9; state.skiff.localWindStatus = 'lee_zone'; state.skiff.regionId = 'salt_basin';
    state.foot.active = true; state.foot.x = kiln.x - 10.5; state.foot.z = kiln.z + 10.5;
    state.foot.y = getTerrainHeight(state.foot.x, state.foot.z); state.foot.heading = Math.PI * 0.72;
    state.player.x = state.foot.x; state.player.z = state.foot.z;
    state.task.activeTaskId = 'task_survey_kiln'; state.routeTarget = { x: kiln.x, z: kiln.z };
    state.camera.override = { pos: { x: kiln.x + 42, y: state.foot.y + 13.5, z: kiln.z + 56 }, look: { x: kiln.x - 14, y: state.foot.y + 15.5, z: kiln.z - 40 }, fov: 58 };
  } else if (shot === '4') {
    for (const id of ['red_streamer_cache', 'brass_compass_pit', 'brine_mirror', 'signal_kiln_4']) {
      discoverUnmarkedSite(state.discovery, id, state.skiff);
    }
    state.wind.totalShifts = 2;
    state.discovery.toastTimer = 0;
    recordExpeditionStep(state.task, 'Logged Signal Kiln #4 (+8% Arch Trim) & 3 unmarked caches.');
    recordExpeditionStep(state.task, 'Fast Lane held to Great Red Arch; Salt Basin left hushed.');
    state.skiff.x = -52; state.skiff.z = 36; state.skiff.y = getTerrainHeight(-52, 36);
    state.player.x = state.skiff.x; state.player.z = state.skiff.z;
    state.routeTarget = { x: -245, z: 120 }; state.atlasOpen = true;
    state.camera.override = { pos: { x: 4, y: 21, z: 238 }, look: { x: -34, y: 15, z: 58 }, fov: 62 };
  }
}

function buildCalloutDefs() {
  if (shotMode !== '1' && state.wind.regions.red_arch.status !== 'fast_lane') return [];
  if (shotMode === '2' || shotMode === '3' || shotMode === '4') return [];
  const kiln = DISCOVERIES.find((d) => d.id === 'signal_kiln_4');
  const distKiln = Math.round(Math.hypot(kiln.x - state.player.x, kiln.z - state.player.z));
  return [
    { kind: 'fast', text: `FAST LANE · ${state.wind.regions.red_arch.kt} KT`, x: -138, y: getTerrainHeight(-138, 165) + 18, z: 165 },
    { kind: 'lee', text: `LEE DEBT · ${state.wind.regions.salt_basin.kt} KT (FOOT ONLY)`, x: 138, y: getTerrainHeight(138, 152) + 22, z: 152 },
    { kind: 'smoke', text: `UNMARKED SMOKE · ${distKiln}M`, x: kiln.x, y: getTerrainHeight(kiln.x, kiln.z) + 46, z: kiln.z },
  ];
}

selectRoute(0);
if (shotMode) applyShotState(shotMode);

window.__GALEWRIGHT__ = {
  getState: () => ({ shotMode, footActive: state.foot.active, atlasOpen: state.atlasOpen, windRegions: state.wind.regions, discoveredCount: state.discovery.discoveredIds.length, totalShifts: state.wind.totalShifts, skiffSpeed: state.skiff.speed, player: state.player }),
  triggerTowerShift: (towerId = 'tower_4', notch = 1) => { setTowerNotchDirect(state.wind, state.towers, towerId, notch); state.shiftBannerTimer = 6.5; },
};

let lastTs = performance.now();
function loop(ts) {
  const rawDt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
  lastTs = ts;
  const dt = shotMode ? 0.0 : rawDt;
  state.simTime += shotMode ? 0.016 : rawDt;

  if (!shotMode && !state.atlasOpen) {
    input.cameraYaw = state.camera.yaw;
    if (state.foot.active) {
      stepFootCharacter(state.foot, state.skiff, input, dt);
      state.player.x = state.foot.x; state.player.z = state.foot.z;
      const w = sampleWindAt(state.foot.x, state.foot.z, state.wind);
      state.skiff.localWindKt = w.kt; state.skiff.localWindStatus = w.status;
    } else {
      stepSkiffMotion(state.skiff, state.wind, input, dt);
      state.player.x = state.skiff.x; state.player.z = state.skiff.z;
    }
    const prev = state.discovery.discoveredIds.length;
    checkEnvironmentalClues(state.discovery, state.player.x, state.player.z, state.skiff, dt);
    if (state.discovery.discoveredIds.length > prev && state.discovery.lastToast) {
      audio.playDiscoveryChime();
      recordExpeditionStep(state.task, `Discovered unmarked ${state.discovery.lastToast.name}.`);
    }
    updateTaskProgress(state.task, state.player.x, state.player.z, state.wind, state.discovery, dt);
    updateTowerAnimation(state.towers, dt);
    if (state.shiftBannerTimer > 0) state.shiftBannerTimer = Math.max(0, state.shiftBannerTimer - dt);
    audio.updateWindBed(state.skiff.localWindKt, state.skiff.speed);
  } else if (shotMode) updateTowerAnimation(state.towers, 0.016);

  updateAdventureCamera(world.camera, state.camera, state.skiff, state.foot, shotMode ? 1 : rawDt);
  world.updateWorld(state, state.simTime, shotMode ? 0.016 : rawDt);
  world.render();
  ui.update(state, world.projectCallouts(buildCalloutDefs()), state.forceShiftBanner);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
