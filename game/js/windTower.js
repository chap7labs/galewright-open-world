// GALEWRIGHT — Interactive brass Wind Tower rotation, impact previews, and animation state.

import { TOWERS, getRegionById } from './worldData.js';
import { computeRegionWinds, computeLeeZone } from './windField.js';

export function createTowerStates() {
  const states = {};
  for (const t of TOWERS) {
    const a = (t.notches[0].dirDeg * Math.PI) / 180;
    states[t.id] = { id: t.id, notch: 0, currentAngleRad: a, targetAngleRad: a, wheelSpinRad: 0, pulse: 0 };
  }
  return states;
}

function buildShiftRecord(tower, notchIdx, prevRegions, nextRegions) {
  const changed = Object.keys(nextRegions)
    .filter((id) => prevRegions[id].kt !== nextRegions[id].kt)
    .map((id) => ({ id, name: nextRegions[id].shortName, beforeKt: prevRegions[id].kt, afterKt: nextRegions[id].kt, delta: nextRegions[id].kt - prevRegions[id].kt, status: nextRegions[id].status }));
  return {
    towerId: tower.id, towerName: tower.name, notchLabel: tower.notches[notchIdx].label, changed,
    gained: [...changed].sort((a, b) => b.delta - a.delta)[0] ?? null,
    drained: [...changed].sort((a, b) => a.delta - b.delta)[0] ?? null,
  };
}

export function redirectWindAtTower(windState, towerStates, towerId, step = 1) {
  const tower = TOWERS.find((t) => t.id === towerId);
  if (!tower) return null;
  const prevRegions = computeRegionWinds(windState.towerNotches);
  const nextNotch = ((windState.towerNotches[towerId] ?? 0) + step + tower.notches.length) % tower.notches.length;
  windState.towerNotches[towerId] = nextNotch;
  const nextRegions = computeRegionWinds(windState.towerNotches);
  windState.regions = nextRegions;
  windState.totalShifts += 1;
  if (windState.shiftedTowerIds && !windState.shiftedTowerIds.includes(towerId)) windState.shiftedTowerIds.push(towerId);
  windState.leeDebtTotal = computeLeeZone(windState).totalDebt;

  const ts = towerStates[towerId];
  if (ts) {
    ts.notch = nextNotch;
    ts.targetAngleRad = (tower.notches[nextNotch].dirDeg * Math.PI) / 180;
    ts.wheelSpinRad += step * Math.PI * 0.65;
    ts.pulse = 1.0;
  }
  windState.lastShift = buildShiftRecord(tower, nextNotch, prevRegions, nextRegions);
  return windState.lastShift;
}

export function setTowerNotchDirect(windState, towerStates, towerId, notchIndex) {
  const tower = TOWERS.find((t) => t.id === towerId);
  if (!tower) return null;
  const prevRegions = computeRegionWinds({ ...windState.towerNotches, [towerId]: 0 });
  const target = ((notchIndex % tower.notches.length) + tower.notches.length) % tower.notches.length;
  windState.towerNotches[towerId] = target;
  const nextRegions = computeRegionWinds(windState.towerNotches);
  windState.regions = nextRegions;
  windState.totalShifts = target === 0 ? 0 : Math.max(1, windState.totalShifts);
  if (target !== 0 && windState.shiftedTowerIds && !windState.shiftedTowerIds.includes(towerId)) windState.shiftedTowerIds.push(towerId);
  windState.leeDebtTotal = computeLeeZone(windState).totalDebt;

  const ts = towerStates[towerId];
  if (ts) {
    ts.notch = target;
    ts.currentAngleRad = (tower.notches[target].dirDeg * Math.PI) / 180;
    ts.targetAngleRad = ts.currentAngleRad;
    ts.pulse = 0.85;
  }
  windState.lastShift = buildShiftRecord(tower, target, prevRegions, nextRegions);
  return windState.lastShift;
}

export function getTowerImpactPreview(windState, towerId, step = 1) {
  const tower = TOWERS.find((t) => t.id === towerId);
  if (!tower) return null;
  const nextNotch = ((windState.towerNotches[towerId] ?? 0) + step + tower.notches.length) % tower.notches.length;
  const simRegions = computeRegionWinds({ ...windState.towerNotches, [towerId]: nextNotch });
  const n = tower.notches[nextNotch];
  const boostReg = getRegionById(n.boostRegion), drainReg = getRegionById(n.drainRegion);
  return {
    towerName: tower.name, nextLabel: n.label,
    boostName: boostReg.shortName, boostBefore: windState.regions[boostReg.id].kt, boostAfter: simRegions[boostReg.id].kt,
    drainName: drainReg.shortName, drainBefore: windState.regions[drainReg.id].kt, drainAfter: simRegions[drainReg.id].kt,
  };
}

export function updateTowerAnimation(towerStates, dt) {
  for (const ts of Object.values(towerStates)) {
    let diff = ts.targetAngleRad - ts.currentAngleRad;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    ts.currentAngleRad += diff * Math.min(1, dt * 4.2);
    ts.pulse = Math.max(0, ts.pulse - dt * 0.7);
  }
}
