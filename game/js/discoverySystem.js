// GALEWRIGHT — Unmarked discovery state, environmental clue detection, and Atlas chronicle.

import { DISCOVERIES } from './worldData.js';

export function createDiscoveryState() {
  return {
    discoveredIds: [],
    lastToast: null,
    toastTimer: 0,
  };
}

export function discoverUnmarkedSite(discoveryState, siteId, skiff = null) {
  if (discoveryState.discoveredIds.includes(siteId)) return null;
  const site = DISCOVERIES.find((d) => d.id === siteId);
  if (!site) return null;

  discoveryState.discoveredIds.push(siteId);
  if (skiff) {
    if (site.id === 'signal_kiln_4') skiff.trimBonus = 1.08;
    if (site.id === 'brine_mirror') skiff.saltBonus = 1.06;
  }

  discoveryState.lastToast = {
    id: site.id,
    name: site.name,
    clueLabel: site.clueLabel,
    note: site.note,
    bonus: site.bonus,
  };
  discoveryState.toastTimer = 6.5;
  return discoveryState.lastToast;
}

export function checkEnvironmentalClues(discoveryState, playerX, playerZ, skiff, dt = 0.016) {
  if (discoveryState.toastTimer > 0) {
    discoveryState.toastTimer = Math.max(0, discoveryState.toastTimer - dt);
  }

  let nearestClue = null;
  let nearestDist = Infinity;

  for (const site of DISCOVERIES) {
    const dist = Math.hypot(playerX - site.x, playerZ - site.z);
    if (!discoveryState.discoveredIds.includes(site.id)) {
      if (dist <= 21) {
        discoverUnmarkedSite(discoveryState, site.id, skiff);
      } else if (dist < 220 && dist < nearestDist) {
        nearestDist = dist;
        nearestClue = {
          id: site.id,
          name: site.name,
          clue: site.clue,
          clueLabel: site.clueLabel,
          dist: Math.round(dist),
          x: site.x,
          z: site.z,
        };
      }
    }
  }
  return nearestClue;
}

export function getDiscoveryLog(discoveryState) {
  return DISCOVERIES.map((site) => ({
    ...site,
    discovered: discoveryState.discoveredIds.includes(site.id),
  }));
}
