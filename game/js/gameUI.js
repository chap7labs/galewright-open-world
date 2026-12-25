// GALEWRIGHT — Ultra-slim sunset HUD (<=18% cover footprint), Causal Wind-Split Gauge, Forecast Card, and Atlas.

import { REGIONS, DISCOVERIES, TASKS, TOTAL_WIND_BUDGET_KT } from './worldData.js';
import { computeCorridorStats } from './windField.js';
import { getTowerImpactPreview } from './windTower.js';
import { computeRouteChoices } from './taskSystem.js';
import { renderLiveMinimap, renderWindAtlas } from './worldMap.js';

export function createGameUI(rootEl, callbacks) {
  rootEl.innerHTML = `
    <div id="hud-top-bar" class="top-strip">
      <div class="law-line">
        <span class="law-brand">GALEWRIGHT</span>
        <span class="law-sep">·</span>
        <span class="law-hook">STEAL THE WIND — OPEN YOUR FAST LANE, STRAND YOUR RIVAL</span>
        <span class="mode-pill" id="ui-mode-pill">SKIFF · 32 m/s</span>
      </div>
      <div class="gauge-row">
        <span class="g-fast" id="ui-gauge-fast">RED ARCH FAST LANE 52 KT</span>
        <div class="split-bar"><div class="split-fast" id="ui-bar-fast"></div><div class="split-lee" id="ui-bar-lee"></div></div>
        <span class="g-lee" id="ui-gauge-lee">SALT BASIN LEE 9 KT</span>
        <span class="g-clock" id="ui-race-clock">RACE 03:42</span>
      </div>
    </div>

    <div id="world-callouts" class="callout-layer"></div>

    <div id="hud-bottom-left" class="parchment-panel forecast-panel">
      <div class="fc-head">
        <span>CAUSAL WIND FORECAST · OUTPACE VEX TO RED ARCH</span>
      </div>
      <div class="route-list" id="ui-route-list"></div>
    </div>

    <div id="hud-bottom-right" class="parchment-panel mini-dock">
      <div class="map-head">
        <span>1:1 LIVE WIND MAP</span>
        <button id="btn-atlas" class="mini-btn" type="button">[M] ATLAS</button>
      </div>
      <canvas id="minimap-canvas" width="166" height="166"></canvas>
      <div class="map-foot">
        <span><b>WASD</b> · <b>F</b> Foot · <b>E</b> Turn · <b>Q</b> Trim</span>
        <button id="btn-audio" class="mini-btn" type="button">SFX</button>
      </div>
    </div>

    <div id="banner-wind-shift" class="parchment-panel shift-banner hidden"></div>
    <div id="prompt-interact" class="parchment-panel interact-prompt hidden"></div>
    <div id="toast-discovery" class="parchment-panel discovery-toast hidden"></div>

    <div id="modal-atlas" class="atlas-overlay hidden">
      <div class="atlas-sheet parchment-panel">
        <div class="atlas-header">
          <div>
            <h2>EXPEDITION WIND ATLAS &amp; LEDGER</h2>
            <div class="atlas-sub">1:1 Topographic Elevation · Gold Track: Your Fast Lane · Crimson Track: Rival Vex Stalled in Lee Debt · ${TOTAL_WIND_BUDGET_KT} KT Conserved</div>
          </div>
          <button id="btn-close-atlas" class="close-btn" type="button">[M] CLOSE</button>
        </div>
        <div class="atlas-body">
          <div class="atlas-map-wrap">
            <canvas id="atlas-canvas" width="520" height="520"></canvas>
          </div>
          <div class="atlas-side">
            <div class="atlas-block">
              <h3>CAUSAL WIND BUDGET (${TOTAL_WIND_BUDGET_KT} KT CONSERVED)</h3>
              <div id="atlas-corridors" class="corridor-grid"></div>
            </div>
            <div class="atlas-block">
              <h3>RELICS &amp; UNMARKED DISCOVERIES (<span id="atlas-disc-num">0/12</span>)</h3>
              <div id="atlas-relics" class="relic-tags"></div>
            </div>
            <div class="atlas-block">
              <h3>SAIL-RIG UPGRADES</h3>
              <div id="atlas-upgrades" class="upgrade-row"></div>
            </div>
            <div class="atlas-block">
              <h3>ACTIVE RACE &amp; CONTRACTS (${TASKS.length})</h3>
              <ul id="atlas-chronicle" class="chronicle-list"></ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;

  const elTopBar = rootEl.querySelector('#hud-top-bar');
  const elMode = rootEl.querySelector('#ui-mode-pill');
  const elGaugeFast = rootEl.querySelector('#ui-gauge-fast');
  const elGaugeLee = rootEl.querySelector('#ui-gauge-lee');
  const elBarFast = rootEl.querySelector('#ui-bar-fast');
  const elBarLee = rootEl.querySelector('#ui-bar-lee');
  const elClock = rootEl.querySelector('#ui-race-clock');
  const elCallouts = rootEl.querySelector('#world-callouts');
  const elRoutes = rootEl.querySelector('#ui-route-list');
  const elShift = rootEl.querySelector('#banner-wind-shift');
  const elPrompt = rootEl.querySelector('#prompt-interact');
  const elToast = rootEl.querySelector('#toast-discovery');
  const elAtlasModal = rootEl.querySelector('#modal-atlas');
  const elCorridors = rootEl.querySelector('#atlas-corridors');
  const elRelics = rootEl.querySelector('#atlas-relics');
  const elUpgrades = rootEl.querySelector('#atlas-upgrades');
  const elDiscNum = rootEl.querySelector('#atlas-disc-num');
  const elChronicle = rootEl.querySelector('#atlas-chronicle');
  const minimapCanvas = rootEl.querySelector('#minimap-canvas');
  const atlasCanvas = rootEl.querySelector('#atlas-canvas');

  rootEl.querySelector('#btn-atlas').addEventListener('click', () => callbacks.onToggleAtlas?.());
  rootEl.querySelector('#btn-close-atlas').addEventListener('click', () => callbacks.onToggleAtlas?.());
  rootEl.querySelector('#btn-audio').addEventListener('click', () => callbacks.onToggleAudio?.());

  function update(state, projectedCallouts = [], forceShiftBanner = false) {
    const arch = state.wind.regions.red_arch;
    const salt = state.wind.regions.salt_basin;
    const mm = String(Math.floor(state.task.raceClockSec / 60)).padStart(2, '0');
    const ss = String(Math.floor(state.task.raceClockSec % 60)).padStart(2, '0');

    elMode.textContent = state.foot.active ? 'ON FOOT' : `SKIFF · ${Math.round(state.skiff.speed)} m/s`;
    elMode.className = `mode-pill ${state.foot.active ? 'foot' : 'skiff'}`;
    elGaugeFast.textContent = `RED ARCH FAST LANE ${arch.kt} KT`;
    elGaugeLee.textContent = `SALT BASIN LEE ${salt.kt} KT`;
    elClock.textContent = `RACE ${mm}:${ss}`;

    const fastPct = Math.round((arch.kt / (arch.kt + salt.kt)) * 100);
    elBarFast.style.width = `${fastPct}%`;
    elBarLee.style.width = `${100 - fastPct}%`;

    const routes = computeRouteChoices(state.wind, state.discovery, state.player.x, state.player.z, state.foot.active, state.rival);
    elRoutes.innerHTML = routes.map((r, idx) => `
      <button type="button" class="route-opt ${state.task.selectedRouteIndex === idx ? 'selected' : ''}" data-idx="${idx}" style="--acc:${r.accent}">
        <span class="route-key">${r.key}</span>
        <span class="route-main"><strong>${r.title}</strong></span>
        <span class="route-metric">${r.metric}</span>
      </button>
    `).join('');
    elRoutes.querySelectorAll('.route-opt').forEach((btn) => {
      btn.addEventListener('click', () => callbacks.onSelectRoute?.(Number(btn.dataset.idx)));
    });

    const showShift = (forceShiftBanner || state.shiftBannerTimer > 0) && state.wind.lastShift && state.wind.lastShift.gained;
    const showToast = state.discovery.toastTimer > 0 && state.discovery.lastToast && !state.atlasOpen;

    if (showShift && !state.atlasOpen) {
      const sh = state.wind.lastShift, g = sh.gained, d = sh.drained;
      elShift.classList.remove('hidden');
      elShift.innerHTML = `<b>TOWER #4 SHIFTED</b> · <span class="chip-fast">${g.name.toUpperCase()} ${g.beforeKt}→${g.afterKt} KT</span> / <span class="chip-lee">${d ? `${d.name.toUpperCase()} ${d.beforeKt}→${d.afterKt} KT` : ''}</span> · <span class="chip-vex">VEX STALLED</span>`;
    } else elShift.classList.add('hidden');

    if (state.foot.nearbyTowerId && !state.atlasOpen) {
      const p = getTowerImpactPreview(state.wind, state.foot.nearbyTowerId, 1);
      elPrompt.classList.remove('hidden');
      elPrompt.innerHTML = `<b>[E]</b> Turn Wheel → <span>${p.nextLabel}</span> (${p.boostName} ${p.boostBefore}→${p.boostAfter} · ${p.drainName} ${p.drainBefore}→${p.drainAfter} KT) &nbsp;<b>[F]</b> Remount`;
    } else if (state.foot.active && state.foot.canRemount && !state.atlasOpen) {
      elPrompt.classList.remove('hidden');
      elPrompt.innerHTML = `<b>[F]</b> Remount Land-Skiff`;
    } else elPrompt.classList.add('hidden');

    if (showToast) {
      const dt = state.discovery.lastToast;
      elToast.classList.remove('hidden');
      elToast.innerHTML = `<b>UNMARKED DISCOVERY ${state.discovery.discoveredIds.length}/12</b> · ★ ${dt.name.toUpperCase()} · <span>${dt.bonus.toUpperCase()}</span>`;
    } else elToast.classList.add('hidden');

    if (!state.atlasOpen && projectedCallouts.length) {
      elCallouts.innerHTML = projectedCallouts
        .filter((c) => c.visible)
        .map((c) => `<div class="callout-pill ${c.kind}" style="left:${Math.round(c.sx)}px;top:${Math.round(c.sy)}px">${c.text}</div>`)
        .join('');
    } else elCallouts.innerHTML = '';

    renderLiveMinimap(minimapCanvas, state);

    elAtlasModal.classList.toggle('hidden', !state.atlasOpen);
    elTopBar.classList.toggle('hidden', state.atlasOpen);
    rootEl.querySelector('#hud-bottom-left').classList.toggle('hidden', state.atlasOpen);
    rootEl.querySelector('#hud-bottom-right').classList.toggle('hidden', state.atlasOpen);

    if (state.atlasOpen) {
      renderWindAtlas(atlasCanvas, state);
      const stats = computeCorridorStats(state.wind);
      elCorridors.innerHTML = REGIONS.map((reg) => {
        const r = state.wind.regions[reg.id];
        return `<div class="corridor-card ${r.status}"><div class="cor-top"><strong>${reg.shortName}</strong><span class="cor-kt">${r.kt} KT</span></div><div class="cor-bot"><span>${r.baseKt}→${r.kt} KT</span><span class="cor-pill">${r.status === 'fast_lane' ? 'FAST LANE' : r.status === 'lee_zone' ? 'LEE DEBT' : 'STEADY'}</span></div></div>`;
      }).join('');
      const foundList = DISCOVERIES.filter((d) => state.discovery.discoveredIds.includes(d.id));
      elDiscNum.textContent = `${foundList.length}/${DISCOVERIES.length}`;
      elRelics.innerHTML = foundList.map((d) => `<span class="relic-chip">★ ${d.name} (${d.bonus})</span>`).join('') +
        `<span class="relic-chip dim">+ ${DISCOVERIES.length - foundList.length} Unmarked Clues Remaining</span>`;
      elUpgrades.innerHTML = `
        <span class="upg-chip active">Clinker Runner Hull</span>
        <span class="upg-chip ${state.skiff.trimBonus > 1 ? 'active' : ''}">+8% Arch Sail Trim</span>
        <span class="upg-chip ${state.skiff.saltBonus > 1 ? 'active' : ''}">+6% Salt Mirror Glide</span>`;
      elChronicle.innerHTML = [
        `<b>Rival Race:</b> ${state.rival?.stalled ? 'Vex STALLED in Salt Basin (9 KT Lee Debt) · Player leads by 44s' : 'Vex advancing on Salt Basin rim'}`,
        ...state.task.chronicle,
        `<b>Contract Pool:</b> ${state.task.completedIds.length}/${TASKS.length} completed · ${stats.totalKt} KT Conserved`,
      ].map((c) => `<li>${c}</li>`).join('');
    }
  }

  return { update };
}
