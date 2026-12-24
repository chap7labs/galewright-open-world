// GALEWRIGHT — 3-archetype task engine, live 3-way Route Choice Card, and Expedition Chronicle.

import { TASKS, DISCOVERIES, getLandmarkById, getTowerById } from './worldData.js';
import { computeLeeZone } from './windField.js';

export function createTaskState() {
  return {
    activeTaskId: 'task_courier_arch',
    completedIds: [],
    selectedRouteIndex: 0,
    chronicle: [
      'Entered Golden Grass Steppe on balanced 30-36 KT crosswinds.',
    ],
    courierTimer: 75,
    cargoIntegrity: 100,
  };
}

export function getActiveTask(taskState) {
  return TASKS.find((t) => t.id === taskState.activeTaskId) ?? TASKS[0];
}

export function computeRouteChoices(windState, discoveryState, playerX, playerZ, footActive) {
  const arch = windState.regions.red_arch;
  const lee = computeLeeZone(windState);

  // Route 1: Ride current strongest wind lane (Great Red Arch Fast Lane)
  const archLm = getLandmarkById('great_red_arch');
  const distArch = Math.round(Math.hypot(archLm.x - playerX, archLm.z - playerZ));
  const route1 = {
    key: '1',
    kind: 'fast_lane',
    title: `Ride ${arch.status === 'fast_lane' ? 'Fast Lane' : 'Draft'} → Red Arch`,
    metric: `${arch.kt} KT · ${distArch}m`,
    detail: arch.status === 'fast_lane' ? 'High heel, fast courier pace' : 'Turn Tower #4 for boost',
    target: { x: archLm.x, z: archLm.z },
    accent: '#d97c1e',
  };

  // Route 2: Divert off-route toward nearest unmarked smoke plume / streamer clue
  const undiscovered = DISCOVERIES.filter((d) => !discoveryState.discoveredIds.includes(d.id));
  const clueTarget = undiscovered.find((d) => d.id === 'signal_kiln_4')
    ?? [...undiscovered].sort((a, b) => Math.hypot(a.x - playerX, a.z - playerZ) - Math.hypot(b.x - playerX, b.z - playerZ))[0]
    ?? DISCOVERIES[0];
  const distClue = Math.round(Math.hypot(clueTarget.x - playerX, clueTarget.z - playerZ));
  const route2 = {
    key: '2',
    kind: 'discovery',
    title: `Divert to Unmarked ${clueTarget.clueLabel}`,
    metric: `${distClue}m off-route`,
    detail: 'Not marked on Atlas yet',
    target: { x: clueTarget.x, z: clueTarget.z },
    accent: '#b63b32',
  };

  // Route 3: Anchor & climb Tower #4 to reshape wind and manage Lee Debt
  const t4 = getTowerById('tower_4');
  const distT4 = Math.round(Math.hypot(t4.x - playerX, t4.z - playerZ));
  const route3 = {
    key: '3',
    kind: 'tower',
    title: footActive ? 'Turn Tower #4 Wheel [E]' : 'Anchor & Climb Tower #4 [F]',
    metric: `${lee.region.shortName} ${lee.region.kt} KT · ${distT4}m`,
    detail: lee.hasActiveLee ? `Shift ${lee.region.shortName} Lee Debt` : 'Redirect wind corridor',
    target: { x: t4.x, z: t4.z },
    accent: '#2a4f6e',
  };

  return [route1, route2, route3];
}

export function recordExpeditionStep(taskState, entryText) {
  if (!entryText) return;
  if (taskState.chronicle[taskState.chronicle.length - 1] === entryText) return;
  taskState.chronicle.push(entryText);
  if (taskState.chronicle.length > 8) taskState.chronicle.shift();
}

export function updateTaskProgress(taskState, playerX, playerZ, windState, discoveryState, dt) {
  const active = getActiveTask(taskState);
  if (!active || taskState.completedIds.includes(active.id)) return;

  if (active.type === 'courier') {
    const lm = getLandmarkById(active.targetId);
    taskState.courierTimer = Math.max(0, taskState.courierTimer - dt);
    if (Math.hypot(playerX - lm.x, playerZ - lm.z) < 42) {
      taskState.completedIds.push(active.id);
      recordExpeditionStep(taskState, `Completed courier: ${active.title}.`);
      advanceNextTask(taskState);
    }
  } else if (active.type === 'survey') {
    if (discoveryState.discoveredIds.includes(active.targetId)) {
      taskState.completedIds.push(active.id);
      recordExpeditionStep(taskState, `Survey logged: ${active.title}.`);
      advanceNextTask(taskState);
    }
  } else if (active.type === 'wind_shaping') {
    if ((windState.towerNotches[active.targetId] ?? 0) !== 0) {
      taskState.completedIds.push(active.id);
      recordExpeditionStep(taskState, `Wind reshaped: ${active.title}.`);
      advanceNextTask(taskState);
    }
  }
}

function advanceNextTask(taskState) {
  const next = TASKS.find((t) => !taskState.completedIds.includes(t.id));
  if (next) {
    taskState.activeTaskId = next.id;
    taskState.courierTimer = next.timeLimit ?? 80;
  }
}
