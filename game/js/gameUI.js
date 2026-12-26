// GALEWRIGHT — Slim sunset HUD (<=18% cover footprint), Landmark Compass, 3-Mode Bar, Trade-Off Card, and Atlas.

import { REGIONS, DISCOVERIES, TASKS, TOTAL_WIND_BUDGET_KT, getLandmarkById, getTowerById } from './worldData.js';
import { computeCorridorStats } from './windField.js';
import { getTowerImpactPreview } from './windTower.js';
import { computeRouteChoices } from './taskSystem.js';
import { renderLiveMinimap, renderWindAtlas } from './worldMap.js';

const COMPASS_DIRS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];

export function createGameUI(rootEl, callbacks) {
  rootEl.innerHTML = `<div id="hud-top-bar" class="top-strip">
<div class="law-line"><span class="law-brand">GALEWRIGHT</span><span class="law-sep">·</span><div class="mode-group"><button type="button" class="m-chip" id="mode-skiff" data-mode="skiff">[1] SKIFF</button><button type="button" class="m-chip" id="mode-foot" data-mode="foot">[2] FOOT</button><button type="button" class="m-chip" id="mode-kite" data-mode="kite">[3] KITE</button></div><div class="res-group"><span class="res-lbl load">LOAD</span><div class="res-bar"><div class="res-fill load" id="ui-load-bar"></div></div><span class="res-val" id="ui-load-val">64%</span><span class="res-lbl stam">STAM</span><div class="res-bar"><div class="res-fill stam" id="ui-stam-bar"></div></div><span class="res-val" id="ui-stam-val">94%</span></div><span class="prog-line" id="ui-prog-line">DAY 1/3 · LEAD +44s</span></div>
<div class="compass-row"><span class="cmp-ticks" id="ui-compass-ticks"></span><span class="cmp-sep">|</span><span class="cmp-dists" id="ui-compass-dists"></span><span class="cmp-sep">|</span><span class="g-fast" id="ui-gauge-fast"></span><div class="split-bar"><div class="split-fast" id="ui-bar-fast"></div><div class="split-lee" id="ui-bar-lee"></div></div><span class="g-lee" id="ui-gauge-lee"></span></div>
</div>
<div id="world-callouts" class="callout-layer"></div>
<div id="hud-bottom-left" class="parchment-panel forecast-panel"><div class="fc-head"><span>CAUSAL WIND TRADE-OFF · [E] REWRITES WORLD</span></div><div class="route-list" id="ui-route-list"></div></div>
<div id="hud-bottom-right" class="parchment-panel mini-dock"><div class="map-head"><span>1:1 LIVE WIND MAP</span><button id="btn-atlas" class="mini-btn" type="button">[M] ATLAS</button></div><canvas id="minimap-canvas" width="166" height="166"></canvas><div class="map-foot"><span><b>WASD</b> · <b>F</b> Foot · <b>G</b> Kite · <b>E</b> Turn · <b>Q</b> Trim</span><button id="btn-audio" class="mini-btn" type="button">SFX</button></div></div>
<div id="hud-scope-strip" class="scope-strip">4 BIOMES · 3 MODES (SKIFF·FOOT·KITE) · 12 LANDMARKS · 4 WIND TOWERS · 12 RELICS · 16 CONTRACTS · ${TOTAL_WIND_BUDGET_KT} KT CONSERVED</div>
<div id="banner-wind-shift" class="parchment-panel shift-banner hidden"></div>
<div id="prompt-interact" class="parchment-panel interact-prompt hidden"></div>
<div id="toast-discovery" class="parchment-panel discovery-toast hidden"></div>
<div id="banner-lee-hazard" class="hazard-banner hidden"></div>
<div id="modal-atlas" class="atlas-overlay hidden"><div class="atlas-sheet parchment-panel"><div class="atlas-header"><div><h2>EXPEDITION WIND ATLAS &amp; LEDGER</h2><div class="atlas-sub" id="atlas-sub-line"></div></div><button id="btn-close-atlas" class="close-btn" type="button">[M] CLOSE</button></div><div class="atlas-body"><div class="atlas-map-wrap"><canvas id="atlas-canvas" width="520" height="520"></canvas></div><div class="atlas-side"><div id="atlas-victory" class="victory-banner hidden"></div><div class="atlas-block"><h3>CAUSAL WIND BUDGET (${TOTAL_WIND_BUDGET_KT} KT CONSERVED)</h3><div id="atlas-corridors" class="corridor-grid"></div></div><div class="atlas-block"><h3>RELICS &amp; UNMARKED DISCOVERIES (<span id="atlas-disc-num">0/12</span>)</h3><div id="atlas-relics" class="relic-tags"></div></div><div class="atlas-block"><h3>3-MODE RIG &amp; TRAVERSAL UPGRADES</h3><div id="atlas-upgrades" class="upgrade-row"></div></div><div class="atlas-block"><h3>ACTIVE RACE &amp; CONTRACTS (<span id="atlas-contract-num">0/16</span>)</h3><ul id="atlas-chronicle" class="chronicle-list"></ul></div></div></div></div></div>`;

  const q = (s) => rootEl.querySelector(s);
  const elTopBar = q('#hud-top-bar'), elScope = q('#hud-scope-strip');
  const elModeSkiff = q('#mode-skiff'), elModeFoot = q('#mode-foot'), elModeKite = q('#mode-kite');
  const elLoadBar = q('#ui-load-bar'), elLoadVal = q('#ui-load-val'), elStamBar = q('#ui-stam-bar'), elStamVal = q('#ui-stam-val');
  const elProg = q('#ui-prog-line'), elCmpTicks = q('#ui-compass-ticks'), elCmpDists = q('#ui-compass-dists');
  const elGaugeFast = q('#ui-gauge-fast'), elGaugeLee = q('#ui-gauge-lee'), elBarFast = q('#ui-bar-fast'), elBarLee = q('#ui-bar-lee');
  const elCallouts = q('#world-callouts'), elRoutes = q('#ui-route-list');
  const elShift = q('#banner-wind-shift'), elPrompt = q('#prompt-interact'), elToast = q('#toast-discovery'), elHazard = q('#banner-lee-hazard');
  const elAtlasModal = q('#modal-atlas'), elAtlasSub = q('#atlas-sub-line'), elVictory = q('#atlas-victory'), elCorridors = q('#atlas-corridors');
  const elRelics = q('#atlas-relics'), elUpgrades = q('#atlas-upgrades'), elDiscNum = q('#atlas-disc-num'), elContractNum = q('#atlas-contract-num'), elChronicle = q('#atlas-chronicle');
  const minimapCanvas = q('#minimap-canvas'), atlasCanvas = q('#atlas-canvas');

  q('#btn-atlas').addEventListener('click', () => callbacks.onToggleAtlas?.());
  q('#btn-close-atlas').addEventListener('click', () => callbacks.onToggleAtlas?.());
  q('#btn-audio').addEventListener('click', () => callbacks.onToggleAudio?.());
  [elModeSkiff, elModeFoot, elModeKite].forEach((b) => b.addEventListener('click', () => callbacks.onSwitchMode?.(b.dataset.mode)));

  function update(state, projectedCallouts = [], forceShiftBanner = false) {
    const arch = state.wind.regions.red_arch, salt = state.wind.regions.salt_basin;
    const mode = state.foot.active ? (state.foot.kiteActive ? 'kite' : 'foot') : 'skiff';

    elModeSkiff.className = `m-chip ${mode === 'skiff' ? 'active skiff' : ''}`;
    elModeFoot.className = `m-chip ${mode === 'foot' ? 'active foot' : ''}`;
    elModeKite.className = `m-chip ${mode === 'kite' ? 'active kite' : ''}`;

    const loadPct = Math.round(state.skiff.rigLoad ?? 24), stamPct = Math.round(state.foot.stamina ?? 100);
    elLoadBar.style.width = `${loadPct}%`; elLoadVal.textContent = `${loadPct}%`;
    elStamBar.style.width = `${stamPct}%`; elStamVal.textContent = `${stamPct}%`;

    const towersDone = Math.max(state.wind.shiftedTowerIds?.length ?? 0, Object.values(state.wind.towerNotches).filter((n) => n !== 0).length);
    const relicsDone = state.discovery.discoveredIds.length, contractsDone = state.task.completedIds.length;
    elProg.textContent = `DAY ${state.task.day ?? 1}/${state.task.maxDays ?? 3} · LEAD +${state.task.leadSec ?? 44}s`;

    elGaugeFast.textContent = `${arch.kt} KT`;
    elGaugeLee.textContent = `${salt.kt} KT`;
    const fastPct = Math.round((arch.kt / (arch.kt + salt.kt)) * 100);
    elBarFast.style.width = `${fastPct}%`; elBarLee.style.width = `${100 - fastPct}%`;

    const hdgRad = state.foot.active ? state.foot.heading : state.skiff.heading;
    const idx = Math.round(((((hdgRad * 180) / Math.PI) % 360 + 360) % 360) / 45) % 8;
    elCmpTicks.innerHTML = [-2, -1, 0, 1, 2].map((o) => { const lbl = COMPASS_DIRS[(idx + o + 8) % 8]; return o === 0 ? `<b>${lbl}</b>` : lbl; }).join(' · ');

    const px = state.player.x, pz = state.player.z;
    const dist = (p) => Math.round(Math.hypot(p.x - px, p.z - pz));
    elCmpDists.textContent = `◆ Red Arch ${dist(getLandmarkById('great_red_arch'))}m · Citadel ${dist(getLandmarkById('glass_citadel'))}m`;

    const routes = computeRouteChoices(state.wind, state.discovery, px, pz, state.foot.active, state.rival);
    elRoutes.innerHTML = routes.map((r, i) => `<button type="button" class="route-opt ${state.task.selectedRouteIndex === i ? 'selected' : ''}" data-idx="${i}" style="--acc:${r.accent}"><span class="route-key">${r.key}</span><span class="route-main"><strong>${r.title}</strong></span><span class="route-metric">${r.metric}</span></button>`).join('');
    elRoutes.querySelectorAll('.route-opt').forEach((btn) => btn.addEventListener('click', () => callbacks.onSelectRoute?.(Number(btn.dataset.idx))));

    const showShift = (forceShiftBanner || state.shiftBannerTimer > 0) && state.wind.lastShift?.gained;
    const showToast = state.discovery.toastTimer > 0 && state.discovery.lastToast && !state.atlasOpen;
    const showLeeHazard = !state.atlasOpen && (state.skiff.localWindStatus === 'lee_zone' || state.skiff.localWindKt <= 14);

    if (showShift && !state.atlasOpen) {
      const sh = state.wind.lastShift, g = sh.gained, d = sh.drained;
      elShift.classList.remove('hidden');
      elShift.innerHTML = `<b>TOWER #4 SHIFTED</b> · <span class="chip-fast">${g.name.toUpperCase()} ${g.beforeKt}→${g.afterKt} KT</span> / <span class="chip-lee">${d ? `${d.name.toUpperCase()} ${d.beforeKt}→${d.afterKt} KT` : ''}</span> · <span class="chip-vex">VEX STALLED</span>`;
    } else elShift.classList.add('hidden');

    if (state.foot.nearbyTowerId && !state.atlasOpen) {
      const p = getTowerImpactPreview(state.wind, state.foot.nearbyTowerId, 1);
      elPrompt.classList.remove('hidden');
      elPrompt.innerHTML = `<b>[E]</b> Turn Wheel → <span>${p.nextLabel}</span> (${p.boostName} ${p.boostBefore}→${p.boostAfter} · ${p.drainName} ${p.drainBefore}→${p.drainAfter} KT) &nbsp;<b>[G]</b> Wind-Kite &nbsp;<b>[F]</b> Remount`;
    } else if (state.foot.active && state.foot.canRemount && !state.atlasOpen) {
      elPrompt.classList.remove('hidden'); elPrompt.innerHTML = `<b>[F]</b> Remount Land-Skiff &nbsp;·&nbsp; <b>[G]</b> Deploy Wind-Kite`;
    } else elPrompt.classList.add('hidden');

    if (showToast) {
      const dt = state.discovery.lastToast;
      elToast.classList.remove('hidden');
      elToast.innerHTML = `<b>UNMARKED DISCOVERY ${relicsDone}/12</b> · ★ ${dt.name.toUpperCase()} · <span>${dt.bonus.toUpperCase()}</span>`;
    } else elToast.classList.add('hidden');

    if (showLeeHazard) {
      elHazard.classList.remove('hidden');
      elHazard.style.top = showToast ? '94px' : '64px';
      elHazard.innerHTML = `⚠ <b>LEE HAZARD</b> · SKIFF STRANDED AT ${Math.round(state.skiff.localWindKt)} KT — CONTINUE ON FOOT OR SHIFT TOWER`;
    } else elHazard.classList.add('hidden');

    elCallouts.innerHTML = (!state.atlasOpen && projectedCallouts.length)
      ? projectedCallouts.filter((c) => c.visible).map((c) => `<div class="callout-pill ${c.kind}" style="left:${Math.round(c.sx)}px;top:${Math.round(c.sy)}px">${c.text}</div>`).join('')
      : '';

    renderLiveMinimap(minimapCanvas, state);
    elAtlasModal.classList.toggle('hidden', !state.atlasOpen);
    elTopBar.classList.toggle('hidden', state.atlasOpen);
    elScope.classList.toggle('hidden', state.atlasOpen);
    q('#hud-bottom-left').classList.toggle('hidden', state.atlasOpen);
    q('#hud-bottom-right').classList.toggle('hidden', state.atlasOpen);

    if (state.atlasOpen) {
      renderWindAtlas(atlasCanvas, state);
      const stats = computeCorridorStats(state.wind);
      elAtlasSub.textContent = `1:1 Topographic Elevation · 3 MODES (SKIFF · FOOT · KITE) · DAY ${state.task.day ?? 1}/${state.task.maxDays ?? 3} · ${contractsDone}/${TASKS.length} CONTRACTS · ${relicsDone}/${DISCOVERIES.length} RELICS · ${towersDone}/4 TOWERS · ${TOTAL_WIND_BUDGET_KT} KT Conserved`;
      if (state.task.stageCleared) {
        elVictory.classList.remove('hidden');
        elVictory.innerHTML = `<div class="vic-top">★ STAGE CLEARED · GREAT RED ARCH REACHED · ${state.task.clearTimeStr ?? '02:18'} · BEAT VEX BY ${state.task.leadSec ?? 44}s</div><div class="vic-pills"><span>12/12 LANDMARKS</span><span>${towersDone}/4 TOWERS</span><span>${contractsDone}/${TASKS.length} CONTRACTS</span><span>${relicsDone}/${DISCOVERIES.length} RELICS</span><span class="vic-rank">RANK S</span></div>`;
      } else elVictory.classList.add('hidden');
      elCorridors.innerHTML = REGIONS.map((reg) => {
        const r = state.wind.regions[reg.id];
        return `<div class="corridor-card ${r.status}"><div class="cor-top"><strong>${reg.shortName}</strong><span class="cor-kt">${r.kt} KT</span></div><div class="cor-bot"><span>${r.baseKt}→${r.kt} KT</span><span class="cor-pill">${r.status === 'fast_lane' ? 'FAST LANE' : r.status === 'lee_zone' ? 'LEE DEBT' : 'STEADY'}</span></div></div>`;
      }).join('');
      const foundList = DISCOVERIES.filter((d) => state.discovery.discoveredIds.includes(d.id));
      elDiscNum.textContent = `${foundList.length}/${DISCOVERIES.length}`;
      elContractNum.textContent = `${contractsDone}/${TASKS.length}`;
      elRelics.innerHTML = foundList.map((d) => `<span class="relic-chip">★ ${d.name} (${d.bonus})</span>`).join('') + `<span class="relic-chip dim">+ ${DISCOVERIES.length - foundList.length} Unmarked Clues Remaining</span>`;
      elUpgrades.innerHTML = `<span class="upg-chip active">Clinker Runner Hull</span><span class="upg-chip active">Thermal Wind-Kite [G]</span><span class="upg-chip ${state.skiff.trimBonus > 1 ? 'active' : ''}">+8% Arch Sail Trim</span><span class="upg-chip ${state.skiff.saltBonus > 1 ? 'active' : ''}">+6% Salt Mirror Glide</span>`;
      elChronicle.innerHTML = [
        `<b>Rival Race:</b> ${state.rival?.stalled ? `Vex STALLED in Salt Basin (9 KT Lee Debt) · Player leads by +${state.task.leadSec ?? 44}s` : 'Vex advancing on Salt Basin rim'}`,
        ...state.task.chronicle,
        `<b>Contract Pool:</b> ${contractsDone}/${TASKS.length} completed · DAY ${state.task.day ?? 1}/${state.task.maxDays ?? 3} · ${stats.totalKt} KT Conserved`,
      ].map((c) => `<li>${c}</li>`).join('');
    }
  }
  return { update };
}
