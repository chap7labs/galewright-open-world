// GALEWRIGHT — Authoritative world geometry, regions, landmarks, towers, discoveries, and tasks.

export const WORLD_HALF = 640;
export const TOTAL_WIND_BUDGET_KT = 124;

export const REGIONS = [
  {
    id: 'red_arch',
    name: 'Red-Rock Canyon',
    shortName: 'Red Arch',
    center: { x: -245, z: 120 },
    radius: 260,
    terrainType: 'sandstone',
    friction: 0.96,
    baseWindKt: 36,
    baseDirDeg: 222,
    tintHex: '#d47144',
    mapHex: '#d98e62',
    description: 'Terracotta mesa walls carved by dry gales.',
  },
  {
    id: 'glass_citadel',
    name: 'Golden Grass Steppe',
    shortName: 'Glass Citadel',
    center: { x: -165, z: -215 },
    radius: 265,
    terrainType: 'grass',
    friction: 0.94,
    baseWindKt: 30,
    baseDirDeg: 205,
    tintHex: '#d9b252',
    mapHex: '#e3c874',
    description: 'Sun-warmed ochre plains leading to the brass-glass spires.',
  },
  {
    id: 'salt_basin',
    name: 'Pale Salt Flats',
    shortName: 'Salt Basin',
    center: { x: 235, z: 155 },
    radius: 270,
    terrainType: 'salt',
    friction: 0.985,
    baseWindKt: 32,
    baseDirDeg: 140,
    tintHex: '#eae4d5',
    mapHex: '#ece8dc',
    description: 'Shimmering ivory pan that freezes into hush under lee debt.',
  },
  {
    id: 'vane_ridge',
    name: 'Highland Pine Mesas',
    shortName: 'Vane Ridge',
    center: { x: 180, z: -200 },
    radius: 245,
    terrainType: 'highland',
    friction: 0.92,
    baseWindKt: 26,
    baseDirDeg: 248,
    tintHex: '#8d7d52',
    mapHex: '#b3a378',
    description: 'High ochre escarpments crowned by twisted pines and brass vanes.',
  },
];

export const LANDMARKS = [
  { id: 'great_red_arch', name: 'Great Red Arch', region: 'red_arch', x: -245, z: 120, height: 68, kind: 'arch', mapLabel: true },
  { id: 'signal_kiln', name: 'Signal Kiln', region: 'red_arch', x: -125, z: 48, height: 22, kind: 'kiln', mapLabel: false },
  { id: 'broken_aqueduct', name: 'Broken Aqueduct', region: 'red_arch', x: -190, z: 270, height: 34, kind: 'aqueduct', mapLabel: true },
  { id: 'glass_citadel', name: 'Glass Citadel', region: 'glass_citadel', x: -185, z: -255, height: 88, kind: 'citadel', mapLabel: true },
  { id: 'sundial_cairn', name: 'Sun-Dial Cairn', region: 'glass_citadel', x: -65, z: -155, height: 28, kind: 'sundial', mapLabel: true },
  { id: 'old_ferry_mast', name: 'Old Ferry Mast', region: 'glass_citadel', x: -325, z: -135, height: 42, kind: 'mast', mapLabel: true },
  { id: 'salt_amphitheater', name: 'Salt Amphitheater', region: 'salt_basin', x: 255, z: 195, height: 26, kind: 'amphitheater', mapLabel: true },
  { id: 'whispering_spire', name: 'Whispering Spire', region: 'salt_basin', x: 340, z: -15, height: 64, kind: 'spire', mapLabel: true },
  { id: 'tower_1', name: 'Arch Tower #1', region: 'red_arch', x: -335, z: 35, height: 36, kind: 'tower', mapLabel: true },
  { id: 'tower_2', name: 'Citadel Tower #2', region: 'glass_citadel', x: -45, z: -315, height: 36, kind: 'tower', mapLabel: true },
  { id: 'tower_3', name: 'Salt Tower #3', region: 'salt_basin', x: 145, z: 295, height: 36, kind: 'tower', mapLabel: true },
  { id: 'tower_4', name: 'Vane Ridge Tower #4', region: 'vane_ridge', x: 75, z: -95, height: 40, kind: 'tower', mapLabel: true },
];

// Each tower redistributes wind FROM donorRegion TO targetRegion according to its notch (0..3).
// Total budget stays strictly conserved at 124 KT.
export const TOWERS = [
  {
    id: 'tower_1',
    number: 1,
    name: 'Arch Tower #1',
    region: 'red_arch',
    x: -335,
    z: 35,
    baseRadius: 16,
    deckHeight: 9.5,
    rampAngle: 0.35,
    notches: [
      { label: 'Neutral', boostRegion: 'red_arch', drainRegion: 'salt_basin', delta: 0, dirDeg: 220 },
      { label: 'Glass Draft', boostRegion: 'glass_citadel', drainRegion: 'red_arch', delta: 12, dirDeg: 20 },
      { label: 'Salt Surge', boostRegion: 'salt_basin', drainRegion: 'vane_ridge', delta: 14, dirDeg: 105 },
      { label: 'Canyon Gale', boostRegion: 'red_arch', drainRegion: 'glass_citadel', delta: 14, dirDeg: 235 },
    ],
  },
  {
    id: 'tower_2',
    number: 2,
    name: 'Citadel Tower #2',
    region: 'glass_citadel',
    x: -45,
    z: -315,
    baseRadius: 16,
    deckHeight: 9.5,
    rampAngle: 1.55,
    notches: [
      { label: 'Neutral', boostRegion: 'glass_citadel', drainRegion: 'vane_ridge', delta: 0, dirDeg: 205 },
      { label: 'Steppe Express', boostRegion: 'glass_citadel', drainRegion: 'salt_basin', delta: 15, dirDeg: 215 },
      { label: 'Ridge Lift', boostRegion: 'vane_ridge', drainRegion: 'red_arch', delta: 13, dirDeg: 85 },
      { label: 'Arch Crosswind', boostRegion: 'red_arch', drainRegion: 'vane_ridge', delta: 12, dirDeg: 245 },
    ],
  },
  {
    id: 'tower_3',
    number: 3,
    name: 'Salt Tower #3',
    region: 'salt_basin',
    x: 145,
    z: 295,
    baseRadius: 16,
    deckHeight: 9.5,
    rampAngle: -1.8,
    notches: [
      { label: 'Neutral', boostRegion: 'salt_basin', drainRegion: 'red_arch', delta: 0, dirDeg: 140 },
      { label: 'Salt Race', boostRegion: 'salt_basin', drainRegion: 'red_arch', delta: 16, dirDeg: 62 },
      { label: 'Ridge Feed', boostRegion: 'vane_ridge', drainRegion: 'salt_basin', delta: 15, dirDeg: 355 },
      { label: 'Arch Tail', boostRegion: 'red_arch', drainRegion: 'glass_citadel', delta: 11, dirDeg: 265 },
    ],
  },
  {
    id: 'tower_4',
    number: 4,
    name: 'Vane Ridge Tower #4',
    region: 'vane_ridge',
    x: 75,
    z: -95,
    baseRadius: 20,
    deckHeight: 11.0,
    rampAngle: 2.35,
    notches: [
      { label: 'Balanced Basin', boostRegion: 'red_arch', drainRegion: 'salt_basin', delta: 0, dirDeg: 222 },
      { label: 'Red Arch Fast Lane', boostRegion: 'red_arch', drainRegion: 'salt_basin', delta: 16, dirDeg: 228 },
      { label: 'Salt Pan Express', boostRegion: 'salt_basin', drainRegion: 'red_arch', delta: 18, dirDeg: 128 },
      { label: 'Citadel Slipstream', boostRegion: 'glass_citadel', drainRegion: 'salt_basin', delta: 17, dirDeg: 300 },
    ],
  },
];

// Unmarked hidden discoveries — NEVER pre-marked as unlocked GPS pins on the map.
export const DISCOVERIES = [
  { id: 'signal_kiln_4', name: 'Signal Kiln #4', region: 'red_arch', x: -125, z: 48, clue: 'smoke', clueLabel: 'Smoke Plume', note: 'Old courier brazier. Logs show red smoke once signaled calm debt.', bonus: '+8% Arch Trim', requiresLeeOrTower: false },
  { id: 'red_streamer_cache', name: 'Ribbon Cairn', region: 'red_arch', x: -295, z: 185, clue: 'streamers', clueLabel: 'Red Streamers', note: 'Woven pennant cache hung beneath the south arch lee.', bonus: 'Survey Entry', requiresLeeOrTower: true },
  { id: 'canyon_roost', name: 'Kestrel Ledge', region: 'red_arch', x: -175, z: 245, clue: 'birds', clueLabel: 'Circling Birds', note: 'Thermal updraft above the Broken Aqueduct piers.', bonus: 'Updraft Lore', requiresLeeOrTower: false },
  { id: 'silt_well', name: 'Ochre Cistern', region: 'red_arch', x: -395, z: 155, clue: 'smoke', clueLabel: 'Low Haze', note: 'Carved stone cistern sheltered from the western scour.', bonus: 'Survey Entry', requiresLeeOrTower: true },
  { id: 'brass_compass_pit', name: 'Surveyor Camp', region: 'glass_citadel', x: -110, z: -205, clue: 'streamers', clueLabel: 'Red Streamers', note: 'Faded brass alidade pointing straight at Tower #2.', bonus: 'Route Shortcut', requiresLeeOrTower: false },
  { id: 'wind_harp_post', name: 'Steppe Wind-Harp', region: 'glass_citadel', x: -255, z: -210, clue: 'birds', clueLabel: 'Circling Birds', note: 'Strung bronze wires sing sharper whenever Citadel wind exceeds 38 KT.', bonus: 'Acoustic Clue', requiresLeeOrTower: false },
  { id: 'ferry_logbox', name: 'Sunken Logbox', region: 'glass_citadel', x: -325, z: -135, clue: 'smoke', clueLabel: 'Drift Smoke', note: 'Brass manifest naming four balanced valleys before the towers.', bonus: 'World Lore', requiresLeeOrTower: true },
  { id: 'salt_echo_bowl', name: 'Resonator Altar', region: 'salt_basin', x: 255, z: 195, clue: 'birds', clueLabel: 'Circling Birds', note: 'Walkable only when calm debt hushes the salt spray.', bonus: 'Calm Relic', requiresLeeOrTower: true },
  { id: 'brine_mirror', name: 'Brine Mirror Camp', region: 'salt_basin', x: 185, z: 65, clue: 'streamers', clueLabel: 'Red Streamers', note: 'Surveyors mark flat salt speed lines with dyed linen strips.', bonus: '+6% Salt Glide', requiresLeeOrTower: false },
  { id: 'spire_reliquary', name: 'Whispering Alcove', region: 'salt_basin', x: 330, z: -10, clue: 'smoke', clueLabel: 'Incense Smoke', note: 'A limestone niche humming with redirected ridge air.', bonus: 'Survey Entry', requiresLeeOrTower: false },
  { id: 'ridge_hermitage', name: 'Vane-Keeper Hut', region: 'vane_ridge', x: 190, z: -175, clue: 'smoke', clueLabel: 'Chimney Smoke', note: 'Ledger confirms: every knot gained steals a knot elsewhere.', bonus: 'Tower Blueprint', requiresLeeOrTower: false },
  { id: 'pine_overlook', name: 'Bent-Pine Shrine', region: 'vane_ridge', x: 295, z: -265, clue: 'streamers', clueLabel: 'Red Streamers', note: 'Prayer strips permanently bent toward the Salt Amphitheater.', bonus: 'World Lore', requiresLeeOrTower: false },
];

// 3 distinct archetypes across 14 authored task instances.
export const TASKS = [
  // Archetype 1: Wind-Shaping / Tower Turning (4)
  { id: 'task_shape_4', type: 'wind_shaping', title: 'Shape the Arch Fast Lane', targetId: 'tower_4', region: 'vane_ridge', desc: 'Dismount at Tower #4 and redirect wind to Red Arch.' },
  { id: 'task_shape_1', type: 'wind_shaping', title: 'Vent Canyon Scour', targetId: 'tower_1', region: 'red_arch', desc: 'Turn Arch Tower #1 to clear a return draft.' },
  { id: 'task_shape_2', type: 'wind_shaping', title: 'Open Citadel Slipstream', targetId: 'tower_2', region: 'glass_citadel', desc: 'Angle Tower #2 to feed the northern steppe.' },
  { id: 'task_shape_3', type: 'wind_shaping', title: 'Relieve Salt Calm Debt', targetId: 'tower_3', region: 'salt_basin', desc: 'Restore flow to the Amphitheater via Tower #3.' },
  // Archetype 2: Express Wind-Courier (6)
  { id: 'task_courier_arch', type: 'courier', title: 'Brass Seals to Red Arch', targetId: 'great_red_arch', region: 'red_arch', timeLimit: 75, minWindKt: 42, desc: 'Ride a Fast Lane to Great Red Arch before seals warp.' },
  { id: 'task_courier_citadel', type: 'courier', title: 'Glass Lenses to Citadel', targetId: 'glass_citadel', region: 'glass_citadel', timeLimit: 85, minWindKt: 32, desc: 'Deliver optics across the Golden Grass Steppe.' },
  { id: 'task_courier_salt', type: 'courier', title: 'Resonance Mail to Basin', targetId: 'salt_amphitheater', region: 'salt_basin', timeLimit: 90, minWindKt: 26, desc: 'Cross the Salt Flats—beware calm debt stalls.' },
  { id: 'task_courier_aqueduct', type: 'courier', title: 'Mortar Satchel to Viaduct', targetId: 'broken_aqueduct', region: 'red_arch', timeLimit: 80, minWindKt: 30, desc: 'Thread the canyon edge to Broken Aqueduct.' },
  { id: 'task_courier_mast', type: 'courier', title: 'Linen Bolt to Ferry Mast', targetId: 'old_ferry_mast', region: 'glass_citadel', timeLimit: 95, minWindKt: 28, desc: 'Haul spare sailcloth to the northern mast.' },
  { id: 'task_courier_spire', type: 'courier', title: 'Tuning Fork to Spire', targetId: 'whispering_spire', region: 'salt_basin', timeLimit: 90, minWindKt: 28, desc: 'Reach the eastern monolith before slack tide.' },
  // Archetype 3: Unmarked Horizon Survey (4)
  { id: 'task_survey_kiln', type: 'survey', title: 'Trace the Distant Smoke Plume', targetId: 'signal_kiln_4', region: 'red_arch', desc: 'Follow rising smoke near the Red Arch trail.' },
  { id: 'task_survey_camp', type: 'survey', title: 'Inspect Red Streamers', targetId: 'brass_compass_pit', region: 'glass_citadel', desc: 'Divert off-route to fluttering cloth markers.' },
  { id: 'task_survey_echo', type: 'survey', title: 'Follow Circling Salt Birds', targetId: 'salt_echo_bowl', region: 'salt_basin', desc: 'Enter the amphitheater on foot during calm air.' },
  { id: 'task_survey_hut', type: 'survey', title: 'Log the Ridge Chimney', targetId: 'ridge_hermitage', region: 'vane_ridge', desc: 'Climb the pine plateau to trace chimney smoke.' },
];

export function getRegionById(id) {
  return REGIONS.find((r) => r.id === id) ?? REGIONS[0];
}

export function getLandmarkById(id) {
  return LANDMARKS.find((l) => l.id === id) ?? LANDMARKS[0];
}

export function getTowerById(id) {
  return TOWERS.find((t) => t.id === id) ?? TOWERS[0];
}

// Smooth deterministic heightfield shared identically by physics, renderer, and 1:1 map.
export function getTerrainHeight(x, z) {
  const distCenter = Math.hypot(x, z);
  const dunes =
    Math.sin(x * 0.0082) * Math.cos(z * 0.0074) * 3.8 +
    Math.sin((x + z) * 0.0155) * 1.45 +
    Math.cos((x - z * 0.8) * 0.011) * 1.1;

  // Pale Salt Basin depression (very flat gleaming pan)
  const dSalt = Math.hypot(x - 235, z - 155);
  const saltMask = Math.max(0, Math.min(1, 1 - (dSalt - 95) / 145));

  // Red-Rock Canyon warm rolling floor with flanking western mesa bump
  const dArch = Math.hypot(x + 245, z - 120);
  const archFlat = Math.max(0, Math.min(1, 1 - (dArch - 55) / 80));

  // Highland Pine Mesas elevated plateau (NE)
  const dRidge = Math.hypot(x - 195, z + 215);
  const ridgeLift = Math.max(0, Math.min(1, 1 - (dRidge - 70) / 185)) * 16.5;

  // Scenic terracotta spur under Tower #4 (75, -95)
  const dT4 = Math.hypot(x - 75, z + 95);
  const t4Pad = smoothstep(54, 18, dT4) * 12.2;

  // Gentle pads under the other 3 towers
  const dT1 = Math.hypot(x + 335, z - 35);
  const t1Pad = smoothstep(46, 15, dT1) * 8.5;
  const dT2 = Math.hypot(x + 45, z + 315);
  const t2Pad = smoothstep(46, 15, dT2) * 8.2;
  const dT3 = Math.hypot(x - 145, z - 295);
  const t3Pad = smoothstep(46, 15, dT3) * 6.0;

  // Outer steppe amphitheater rim for dramatic horizon silhouettes
  const rimStart = WORLD_HALF - 110;
  const rim = distCenter > rimStart ? Math.pow((distCenter - rimStart) / 180, 1.8) * 58 : 0;

  let h = 2.8 + dunes + ridgeLift + t4Pad + t1Pad + t2Pad + t3Pad + rim;
  h = h * (1 - saltMask * 0.86) + 0.55 * (saltMask * 0.86);
  h = h * (1 - archFlat * 0.55) + 2.4 * (archFlat * 0.55);

  // Subtle mound under Signal Kiln (-125, 48)
  const dKiln = Math.hypot(x + 125, z - 48);
  h += smoothstep(32, 8, dKiln) * 4.4;

  // Keep central fast-lane valley smooth and exhilarating to sail
  const dValley = Math.hypot(x + 40, z - 10);
  if (dValley < 110) {
    const v = 1 - dValley / 110;
    h = h * (1 - v * 0.45) + 2.6 * (v * 0.45);
  }
  return h;
}

export function getRegionAt(x, z) {
  let best = REGIONS[0];
  let bestDist = Infinity;
  for (const r of REGIONS) {
    const d = Math.hypot(x - r.center.x, z - r.center.z);
    if (d < bestDist) {
      bestDist = d;
      best = r;
    }
  }
  return best;
}

export function getTerrainSlopeNormal(x, z) {
  const e = 2.0;
  const hL = getTerrainHeight(x - e, z);
  const hR = getTerrainHeight(x + e, z);
  const hD = getTerrainHeight(x, z - e);
  const hU = getTerrainHeight(x, z + e);
  const nx = hL - hR;
  const ny = 2 * e;
  const nz = hD - hU;
  const len = Math.hypot(nx, ny, nz) || 1;
  return { x: nx / len, y: ny / len, z: nz / len };
}

function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}
