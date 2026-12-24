// GALEWRIGHT — Interactive brass Wind Tower rotation, impact previews, and animation state.

import { TOWERS, getRegionById } from './worldData.js';
import { computeRegionWinds, computeLeeZone } from './windField.js';

export function createTowerStates() {
  const states = {};
  for (const t of TOWERS) {
    states[t.id] = {
      id: t.id,
      notch: 0,
      currentAngleRad: (t.notches[0].dirDeg * Math.PI) / 180,
      targetAngleRad: (t.notches[0].dirDeg * Math.PI) / 180,
      wheelSpinRad: 0,
      pulse: 0,
    };
  }
  return states;
}

export function redirectWindAtTower(windState, towerStates, towerId, step = 1) {
  const tower = TOWERS.find((t) => t.id === towerId);
  if (!tower) return null;

  const prevRegions = computeRegionWinds(windState.towerNotches);
  const currentNotch = windState.towerNotches[towerId] ?? 0;
  const nextNotch = (currentNotch + step + tower.notches.length) % tower.notches.length;

  windState.towerNotches[towerId] = nextNotch;
  const nextRegions = computeRegionWinds(windState.towerNotches);
  windState.regions = nextRegions;
  windState.totalShifts += 1;

  const leeInfo = computeLeeZone(windState);
  windState.leeDebtTotal = leeInfo.totalDebt;

  const ts = towerStates[towerId];
  if (ts) {
    ts.notch = nextNotch;
    ts.targetAngleRad = (tower.notches[nextNotch].dirDeg * Math.PI) / 180;
    ts.wheelSpinRad += step * Math.PI * 0.65;
    ts.pulse = 1.0;
  }

  const changed = [];
  for (const id of Object.keys(nextRegions)) {
    const before = prevRegions[id];
    const after = nextRegions[id];
    if (before.kt !== after.kt) {
      changed.push({
        id,
        name: after.shortName,
        beforeKt: before.kt,
        afterKt: after.kt,
        delta: after.kt - before.kt,
        status: after.status,
      });
    }
  }

  const shiftRecord = {
    towerId,
    towerName: tower.name,
    notchLabel: tower.notches[nextNotch].label,
    changed,
    gained: [...changed].sort((a, b) => b.delta - a.delta)[0] ?? null,
    drained: [...changed].sort((a, b) => a.delta - b.delta)[0] ?? null,
  };
  windState.lastShift = shiftRecord;
  return shiftRecord;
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
  const leeInfo = computeLeeZone(windState);
  windState.leeDebtTotal = leeInfo.totalDebt;

  const ts = towerStates[towerId];
  if (ts) {
    ts.notch = target;
    ts.currentAngleRad = (tower.notches[target].dirDeg * Math.PI) / 180;
    ts.targetAngleRad = ts.currentAngleRad;
    ts.pulse = 0.85;
  }

  const changed = Object.keys(nextRegions)
    .filter((id) => prevRegions[id].kt !== nextRegions[id].kt)
    .map((id) => ({
      id,
      name: nextRegions[id].shortName,
      beforeKt: prevRegions[id].kt,
      afterKt: nextRegions[id].kt,
      delta: nextRegions[id].kt - prevRegions[id].kt,
      status: nextRegions[id].status,
    }));

  const shiftRecord = {
    towerId,
    towerName: tower.name,
    notchLabel: tower.notches[target].label,
    changed,
    gained: [...changed].sort((a, b) => b.delta - a.delta)[0] ?? null,
    drained: [...changed].sort((a, b) => a.delta - b.delta)[0] ?? null,
  };
  windState.lastShift = shiftRecord;
  return shiftRecord;
}

export function getTowerImpactPreview(windState, towerId, step = 1) {
  const tower = TOWERS.find((t) => t.id === towerId);
  if (!tower) return null;
  const nextNotch = ((windState.towerNotches[towerId] ?? 0) + step + tower.notches.length) % tower.notches.length;
  const simNotches = { ...windState.towerNotches, [towerId]: nextNotch };
  const simRegions = computeRegionWinds(simNotches);
  const notch = tower.notches[nextNotch];
  const boostReg = getRegionById(notch.boostRegion);
  const drainReg = getRegionById(notch.drainRegion);
  return {
    towerName: tower.name,
    nextLabel: notch.label,
    boostName: boostReg.shortName,
    boostBefore: windState.regions[boostReg.id].kt,
    boostAfter: simRegions[boostReg.id].kt,
    drainName: drainReg.shortName,
    drainBefore: windState.regions[drainReg.id].kt,
    drainAfter: simRegions[drainReg.id].kt,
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
