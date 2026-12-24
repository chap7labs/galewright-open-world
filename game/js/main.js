// GALEWRIGHT — Main loop, input controller, authoritative state wiring, and ?shot=1..4 hooks.

import { getTerrainHeight, getTowerById, DISCOVERIES } from './worldData.js';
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
  skiff: createSkiffState(36, -16, Math.PI * 1.32),
  foot: createFootState(36, -16),
  discovery: createDiscoveryState(),
  task: createTaskState(),
  camera: createCameraState(),
  player: { x: 36, z: -16 },
  routeTarget: null,
  atlasOpen: false,
  shiftBannerTimer: 0,
  forceShiftBanner: false,
  simTime: 0,
};

const input = {
  forward: false,
  back: false,
  left: false,
  right: false,
  trimLeft: false,
  trimRight: false,
  jump: false,
  sprint: false,
  cameraYaw: 0,
};

const ui = createGameUI(uiRoot, {
  onToggleAtlas: () => {
    state.atlasOpen = !state.atlasOpen;
    ui.update(state, state.forceShiftBanner);
  },
  onSelectRoute: (idx) => selectRoute(idx),
  onToggleAudio: () => {
    audio.unlock();
    audio.toggleMute();
  },
});

function selectRoute(idx) {
  state.task.selectedRouteIndex = idx;
  const routes = computeRouteChoices(state.wind, state.discovery, state.player.x, state.player.z, state.foot.active);
  state.routeTarget = routes[idx]?.target ?? null;
  ui.update(state, state.forceShiftBanner);
}

function handleTowerInteract(dir = 1) {
  audio.unlock();
  const res = interactNearby(state.foot, state.skiff, state.wind, state.towers, dir);
  if (!res) return;
  if (res.kind === 'tower_turn' && res.shift) {
    audio.playTowerRatchet();
    state.shiftBannerTimer = 6.5;
    if (res.shift.gained && res.shift.drained) {
      recordExpeditionStep(
        state.task,
        `${res.shift.towerName}: ${res.shift.gained.name} ${res.shift.gained.beforeKt}→${res.shift.gained.afterKt} KT (drained ${res.shift.drained.name} to ${res.shift.drained.afterKt} KT).`
      );
    }
    state.wind.regions = { ...state.wind.regions };
  } else if (res.kind === 'remount') {
    audio.playSailSnap();
  }
}

window.addEventListener('keydown', (e) => {
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
    e.preventDefault();
  }
  audio.unlock();
  if (e.code === 'KeyW' || e.code === 'ArrowUp') input.forward = true;
  if (e.code === 'KeyS' || e.code === 'ArrowDown') input.back = true;
  if (e.code === 'KeyA' || e.code === 'ArrowLeft') input.left = true;
  if (e.code === 'KeyD' || e.code === 'ArrowRight') input.right = true;
  if (e.code === 'KeyQ') input.trimLeft = true;
  if (e.code === 'KeyE' && !e.repeat) {
    if (state.foot.active) handleTowerInteract(1);
    else input.trimRight = true;
  }
  if (e.code === 'Space') input.jump = true;
  if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') input.sprint = true;
  if (e.code === 'KeyF' && !e.repeat) {
    if (state.foot.active) remountSkiff(state.skiff, state.foot);
    else dismountSkiff(state.skiff, state.foot);
    audio.playSailSnap();
  }
  if (e.code === 'KeyM' && !e.repeat) {
    state.atlasOpen = !state.atlasOpen;
  }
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

let dragging = false;
let lastMouseX = 0;
let lastMouseY = 0;
container.addEventListener('mousedown', (e) => {
  audio.unlock();
  dragging = true;
  lastMouseX = e.clientX;
  lastMouseY = e.clientY;
});
window.addEventListener('mouseup', () => { dragging = false; });
window.addEventListener('mousemove', (e) => {
  if (!dragging) return;
  const dx = e.clientX - lastMouseX;
  const dy = e.clientY - lastMouseY;
  lastMouseX = e.clientX;
  lastMouseY = e.clientY;
  state.camera.yawOffset -= dx * 0.006;
  state.camera.pitchOffset = Math.max(-0.25, Math.min(0.65, state.camera.pitchOffset + dy * 0.004));
});

window.addEventListener('resize', () => world.resize());

// Deterministic live-state setup for ?shot=1..4 screenshot capture (real engine renders!).
function applyShotState(shot) {
  if (!shot) return;

  // All 4 shots share the same authoritative Tower #4 redistribution event!
  setTowerNotchDirect(state.wind, state.towers, 'tower_4', 1);
  recordExpeditionStep(state.task, 'Tower #4 turned: Red Arch 36→52 KT Fast Lane.');
  recordExpeditionStep(state.task, 'Lee Debt accepted: Salt Basin dropped 32→9 KT.');
  state.simTime = 12.4;

  if (shot === '1') {
    // Cover: Heroic uncropped heeling skiff sailing SW into blazing 52 KT Fast Lane, Great Red Arch + Signal Kiln smoke + Salt Basin visible!
    state.skiff.x = 12;
    state.skiff.z = 8;
    state.skiff.y = getTerrainHeight(12, 8);
    state.skiff.heading = Math.PI * 1.24;
    state.skiff.speed = 31;
    state.skiff.heelRad = -0.25;
    state.skiff.sailTrimRad = 0.38;
    state.skiff.sailBillow = 1.22;
    state.skiff.localWindKt = 52;
    state.skiff.localWindStatus = 'fast_lane';
    state.skiff.regionId = 'red_arch';
    state.skiff.anchored = false;
    state.foot.active = false;
    state.player.x = state.skiff.x;
    state.player.z = state.skiff.z;
    state.routeTarget = { x: -245, z: 120 };
    state.camera.override = {
      pos: { x: 46, y: 15, z: -24 },
      look: { x: -135, y: 16, z: 74 },
      fov: 60,
    };
  } else if (shot === '2') {
    // On-Foot Mechanical Proof: Explorer clearly visible beside Tower #4 brass wheel, skiff anchored below, shift banner!
    const t4 = getTowerById('tower_4');
    const deckY = getTerrainHeight(t4.x, t4.z) + t4.deckHeight;
    state.skiff.x = 22;
    state.skiff.z = -50;
    state.skiff.y = getTerrainHeight(22, -50);
    state.skiff.heading = Math.PI * 1.28;
    state.skiff.anchored = true;
    state.skiff.sailBillow = 0.14;
    state.foot.active = true;
    state.foot.x = t4.x - 2.3;
    state.foot.z = t4.z + 4.3;
    state.foot.y = deckY;
    state.foot.heading = Math.PI * 0.55;
    state.foot.pushAnim = 0.95;
    state.foot.nearbyTowerId = 'tower_4';
    state.foot.onTowerDeck = true;
    state.player.x = state.foot.x;
    state.player.z = state.foot.z;
    state.forceShiftBanner = true;
    state.shiftBannerTimer = 999;
    state.routeTarget = { x: -245, z: 120 };
    state.camera.override = {
      pos: { x: t4.x + 8.0, y: deckY + 6.4, z: t4.z + 13.8 },
      look: { x: t4.x - 20, y: deckY - 1.2, z: t4.z + 12 },
      fov: 60,
    };
  } else if (shot === '3') {
    // Unmarked Discovery Proof: Explorer at Signal Kiln #4 traced by smoke plume & red streamers, uncropped skiff parked mid-left!
    const kiln = DISCOVERIES.find((d) => d.id === 'signal_kiln_4');
    discoverUnmarkedSite(state.discovery, kiln.id, state.skiff);
    state.discovery.toastTimer = 999;
    recordExpeditionStep(state.task, 'Discovered unmarked Signal Kiln #4 via smoke plume.');
    state.skiff.x = kiln.x - 14;
    state.skiff.z = kiln.z + 18;
    state.skiff.y = getTerrainHeight(state.skiff.x, state.skiff.z);
    state.skiff.heading = Math.PI * 0.88;
    state.skiff.anchored = true;
    state.skiff.sailBillow = 0.25;
    state.foot.active = true;
    state.foot.x = kiln.x + 6.5;
    state.foot.z = kiln.z + 3.2;
    state.foot.y = getTerrainHeight(state.foot.x, state.foot.z);
    state.foot.heading = Math.PI * 1.48;
    state.foot.nearbyDiscoveryId = kiln.id;
    state.player.x = state.foot.x;
    state.player.z = state.foot.z;
    state.task.activeTaskId = 'task_survey_kiln';
    state.routeTarget = { x: kiln.x, z: kiln.z };
    state.camera.override = {
      pos: { x: kiln.x + 20, y: state.foot.y + 10.5, z: kiln.z + 38 },
      look: { x: kiln.x - 6, y: state.foot.y + 5.5, z: kiln.z + 2 },
      fov: 58,
    };
  } else if (shot === '4') {
    // Wind Atlas & Expedition Chronicle Proof
    const kiln = DISCOVERIES.find((d) => d.id === 'signal_kiln_4');
    discoverUnmarkedSite(state.discovery, kiln.id, state.skiff);
    state.discovery.toastTimer = 0;
    recordExpeditionStep(state.task, 'Diverted off-route: logged Signal Kiln #4 via smoke plume.');
    recordExpeditionStep(state.task, 'Fast Lane held to Great Red Arch; Salt Basin left hushed.');
    state.skiff.x = -55;
    state.skiff.z = 26;
    state.skiff.y = getTerrainHeight(-55, 26);
    state.skiff.heading = Math.PI * 1.25;
    state.player.x = state.skiff.x;
    state.player.z = state.skiff.z;
    state.routeTarget = { x: -245, z: 120 };
    state.atlasOpen = true;
    state.camera.override = {
      pos: { x: 86, y: 26, z: -68 },
      look: { x: -110, y: 12, z: 68 },
      fov: 58,
    };
  }
}

// Initial default route line
selectRoute(0);
if (shotMode) applyShotState(shotMode);

// Expose minimal read-only state hook for automated QA assertions
window.__GALEWRIGHT__ = {
  getState: () => ({
    shotMode,
    footActive: state.foot.active,
    atlasOpen: state.atlasOpen,
    windRegions: state.wind.regions,
    discoveredCount: state.discovery.discoveredIds.length,
    totalShifts: state.wind.totalShifts,
    skiffSpeed: state.skiff.speed,
    player: state.player,
  }),
  triggerTowerShift: (towerId = 'tower_4', notch = 1) => {
    setTowerNotchDirect(state.wind, state.towers, towerId, notch);
    state.shiftBannerTimer = 6.5;
    ui.update(state, state.forceShiftBanner);
  },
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
      state.player.x = state.foot.x;
      state.player.z = state.foot.z;
      const wHere = sampleWindAt(state.foot.x, state.foot.z, state.wind);
      state.skiff.localWindKt = wHere.kt;
      state.skiff.localWindStatus = wHere.status;
    } else {
      stepSkiffMotion(state.skiff, state.wind, input, dt);
      state.player.x = state.skiff.x;
      state.player.z = state.skiff.z;
    }

    const prevDisc = state.discovery.discoveredIds.length;
    checkEnvironmentalClues(state.discovery, state.player.x, state.player.z, state.skiff, dt);
    if (state.discovery.discoveredIds.length > prevDisc && state.discovery.lastToast) {
      audio.playDiscoveryChime();
      recordExpeditionStep(state.task, `Discovered unmarked ${state.discovery.lastToast.name}.`);
    }

    updateTaskProgress(state.task, state.player.x, state.player.z, state.wind, state.discovery, dt);
    updateTowerAnimation(state.towers, dt);
    if (state.shiftBannerTimer > 0) state.shiftBannerTimer = Math.max(0, state.shiftBannerTimer - dt);
    audio.updateWindBed(state.skiff.localWindKt, state.skiff.speed);
  } else if (shotMode) {
    // Keep visual ribbons/wind animated slightly while keeping exact posed shot geometry
    updateTowerAnimation(state.towers, 0.016);
  }

  updateAdventureCamera(world.camera, state.camera, state.skiff, state.foot, shotMode ? 1 : rawDt);
  world.updateWorld(state, state.simTime, shotMode ? 0.016 : rawDt);
  world.render();
  ui.update(state, state.forceShiftBanner);
  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);
