// GALEWRIGHT — 3-archetype task engine, Causal Wind Forecast, race clock, and Expedition Chronicle.

import { TASKS, DISCOVERIES, getLandmarkById, getTowerById } from './worldData.js';
import { computeLeeZone } from './windField.js';

export function createTaskState() {
  return {
    activeTaskId: 'task_courier_arch',
    completedIds: [],
    selectedRouteIndex: 0,
    chronicle: ['Entered Golden Steppe racing Rival Vex toward Great Red Arch.'],
    day: 1, maxDays: 3, leadSec: 44, stageCleared: false, clearTimeStr: '02:18',
    raceClockSec: 222, courierTimer: 75,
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
  const aqLm = getLandmarkById('broken_aqueduct');
  const t4 = getTowerById('tower_4');

  return [
    {
      key: '1', kind: 'fast_lane',
      title: `SKIFF · FAST LANE ${arch.kt} KT`,
      metric: arch.status === 'fast_lane' ? 'Outpace Vex · Saves 44s' : 'Shift Tower #4 First',
      target: { x: archLm.x, z: archLm.z }, accent: '#e08420',
    },
    {
      key: '2', kind: 'tower',
      title: `FOOT · DRAIN SALT ${salt.kt} KT`,
      metric: rival?.stalled || lee.hasActiveLee ? 'Strands Vex in Lee · Shift Tower #4' : 'Steal Wind from Salt',
      target: { x: t4.x, z: t4.z }, accent: '#346894',
    },
    {
      key: '3', kind: 'kite',
      title: `KITE · UPDRAFT GLIDE`,
      metric: `Soar Broken Aqueduct · +8% Sail Trim`,
      target: { x: aqLm.x, z: aqLm.z }, accent: '#238a80',
    },
  ];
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
      if (active.id === 'task_courier_arch') {
        taskState.stageCleared = true;
        const el = Math.max(1, Math.round(222 - taskState.raceClockSec));
        taskState.clearTimeStr = `${String(Math.floor(el / 60)).padStart(2, '0')}:${String(el % 60).padStart(2, '0')}`;
      }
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
