// GALEWRIGHT — 3-archetype task engine, Causal Wind Forecast, race clock, and Expedition Chronicle.

import { TASKS, DISCOVERIES, getLandmarkById, getTowerById } from './worldData.js';
import { computeLeeZone } from './windField.js';

export function createTaskState() {
  return {
    activeTaskId: 'task_courier_arch',
    completedIds: [],
    selectedRouteIndex: 0,
    chronicle: ['Entered Golden Steppe racing Rival Vex toward Great Red Arch.'],
    raceClockSec: 222,
    courierTimer: 75,
  };
}

export function getActiveTask(taskState) {
  return TASKS.find((t) => t.id === taskState.activeTaskId) ?? TASKS[0];
}

export function computeRouteChoices(windState, discoveryState, playerX, playerZ, footActive, rival = null) {
  const arch = windState.regions.red_arch;
  const salt = windState.regions.salt_basin;
  const lee = computeLeeZone(windState);

  const archLm = getLandmarkById('great_red_arch');
  const t4 = getTowerById('tower_4');
  const undiscovered = DISCOVERIES.filter((d) => !discoveryState.discoveredIds.includes(d.id));
  const clueTarget = undiscovered.find((d) => d.id === 'signal_kiln_4')
    ?? [...undiscovered].sort((a, b) => Math.hypot(a.x - playerX, a.z - playerZ) - Math.hypot(b.x - playerX, b.z - playerZ))[0]
    ?? DISCOVERIES[0];

  const route1 = {
    key: '1',
    kind: 'fast_lane',
    title: `RIDE FAST LANE · ${arch.kt} KT`,
    metric: arch.status === 'fast_lane' ? 'Outpace Vex · Saves 44s' : 'Shift Tower #4 First',
    target: { x: archLm.x, z: archLm.z },
    accent: '#e08420',
  };

  const route2 = {
    key: '2',
    kind: 'tower',
    title: footActive ? `TURN TOWER #4 · ${salt.kt} KT` : `DRAIN SALT BASIN · ${salt.kt} KT`,
    metric: rival?.stalled || lee.hasActiveLee ? 'Strands Vex in Lee · Foot Climb' : 'Steal Wind from Salt',
    target: { x: t4.x, z: t4.z },
    accent: '#346894',
  };

  const route3 = {
    key: '3',
    kind: 'discovery',
    title: `TRACE UNMARKED SMOKE`,
    metric: `Hidden Kiln · +8% Sail Trim`,
    target: { x: clueTarget.x, z: clueTarget.z },
    accent: '#c43e32',
  };

  return [route1, route2, route3];
}

export function recordExpeditionStep(taskState, entryText) {
  if (!entryText || taskState.chronicle[taskState.chronicle.length - 1] === entryText) return;
  taskState.chronicle.push(entryText);
  if (taskState.chronicle.length > 6) taskState.chronicle.shift();
}

export function updateTaskProgress(taskState, playerX, playerZ, windState, discoveryState, dt) {
  taskState.raceClockSec = Math.max(0, taskState.raceClockSec - dt);
  const active = getActiveTask(taskState);
  if (!active || taskState.completedIds.includes(active.id)) return;

  if (active.type === 'courier') {
    const lm = getLandmarkById(active.targetId);
    taskState.courierTimer = Math.max(0, taskState.courierTimer - dt);
    if (Math.hypot(playerX - lm.x, playerZ - lm.z) < 42) {
      taskState.completedIds.push(active.id);
      recordExpeditionStep(taskState, `Completed race leg: ${active.title}.`);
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
      recordExpeditionStep(taskState, `Wind shifted: ${active.title}.`);
      advanceNextTask(taskState);
    }
  }
}

function advanceNextTask(taskState) {
  const next = TASKS.find((t) => !taskState.completedIds.includes(t.id));
  if (next) { taskState.activeTaskId = next.id; taskState.courierTimer = next.timeLimit ?? 80; }
}
