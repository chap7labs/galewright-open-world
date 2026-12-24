// GALEWRIGHT — Compact warm-parchment HUD, Route Choice Card, Shift Banner, Discovery Toast, and Wind Atlas modal.

import { REGIONS, TOTAL_WIND_BUDGET_KT } from './worldData.js';
import { computeCorridorStats, computeLeeZone } from './windField.js';
import { getTowerImpactPreview } from './windTower.js';
import { getActiveTask, computeRouteChoices } from './taskSystem.js';
import { renderLiveMinimap, renderWindAtlas } from './worldMap.js';

export function createGameUI(rootEl, callbacks) {
  rootEl.innerHTML = `
    <div id="hud-top-left" class="parchment-panel compact-badge">
      <div class="title-row">
        <span class="game-title">GALEWRIGHT</span>
        <span class="mode-pill" id="ui-mode-pill">LAND-SKIFF</span>
      </div>
      <div class="wind-readout">
        <span class="wind-kt" id="ui-wind-kt">52 KT</span>
        <span class="wind-status" id="ui-wind-status">FAST LANE</span>
        <span class="region-name" id="ui-region-name">Red-Rock Canyon</span>
      </div>
      <div class="budget-line" id="ui-budget-line">WIND BUDGET 124 KT · LEE DEBT: SALT BASIN 9 KT</div>
    </div>

    <div id="hud-top-right" class="parchment-panel map-card">
      <div class="map-head">
        <span>1:1 LIVE WIND MAP</span>
        <button id="btn-atlas" class="mini-btn" type="button">[M] ATLAS</button>
      </div>
      <canvas id="minimap-canvas" width="212" height="212"></canvas>
      <div class="map-legend">
        <span class="leg-fast">■ Fast Lane</span>
        <span class="leg-lee">■ Lee Zone</span>
        <span class="leg-disc">◆ Found</span>
      </div>
    </div>

    <div id="hud-bottom-left" class="parchment-panel route-panel">
      <div class="task-strip">
        <span class="task-tag" id="ui-task-type">COURIER</span>
        <span class="task-title" id="ui-task-title">Brass Seals to Red Arch</span>
        <span class="task-meta" id="ui-task-meta">75s</span>
      </div>
      <div class="route-list" id="ui-route-list"></div>
    </div>

    <div id="hud-bottom-right" class="parchment-panel controls-strip">
      <span><b>WASD</b> Move</span>
      <span><b>F</b> Foot/Skiff</span>
      <span><b>E</b> Turn/Use</span>
      <span><b>Q</b> Trim</span>
      <span><b>M</b> Atlas</span>
      <button id="btn-audio" class="mini-btn" type="button">AUDIO</button>
    </div>

    <div id="banner-wind-shift" class="parchment-panel shift-banner hidden"></div>
    <div id="prompt-interact" class="parchment-panel interact-prompt hidden"></div>
    <div id="toast-discovery" class="parchment-panel discovery-toast hidden"></div>

    <div id="modal-atlas" class="atlas-overlay hidden">
      <div class="atlas-sheet parchment-panel">
        <div class="atlas-header">
          <div>
            <h2>WIND ATLAS &amp; EXPEDITION CHRONICLE</h2>
            <div class="atlas-sub">Every knot gained in a Fast Lane is stolen from a Lee Zone — total budget conserved at ${TOTAL_WIND_BUDGET_KT} KT.</div>
          </div>
          <button id="btn-close-atlas" class="close-btn" type="button">[M] CLOSE</button>
        </div>
        <div class="atlas-body">
          <div class="atlas-map-wrap">
            <canvas id="atlas-canvas" width="540" height="540"></canvas>
          </div>
          <div class="atlas-side">
            <div class="atlas-block">
              <h3>REGIONAL WIND LEDGER</h3>
              <div id="atlas-corridors" class="corridor-grid"></div>
            </div>
            <div class="atlas-block">
              <h3>EXPEDITION CHRONICLE</h3>
              <ul id="atlas-chronicle" class="chronicle-list"></ul>
            </div>
            <div class="atlas-block stats-row">
              <div><span class="stat-num" id="atlas-disc-count">0 / 12</span><span class="stat-lbl">UNMARKED FOUND</span></div>
              <div><span class="stat-num" id="atlas-shift-count">0</span><span class="stat-lbl">TOWER SHIFTS</span></div>
              <div><span class="stat-num" id="atlas-budget-num">${TOTAL_WIND_BUDGET_KT} KT</span><span class="stat-lbl">CONSERVED</span></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;

  const elMode = rootEl.querySelector('#ui-mode-pill');
  const elWindKt = rootEl.querySelector('#ui-wind-kt');
  const elWindStatus = rootEl.querySelector('#ui-wind-status');
  const elRegion = rootEl.querySelector('#ui-region-name');
  const elBudget = rootEl.querySelector('#ui-budget-line');
  const elTaskType = rootEl.querySelector('#ui-task-type');
  const elTaskTitle = rootEl.querySelector('#ui-task-title');
  const elTaskMeta = rootEl.querySelector('#ui-task-meta');
  const elRoutes = rootEl.querySelector('#ui-route-list');
  const elShift = rootEl.querySelector('#banner-wind-shift');
  const elPrompt = rootEl.querySelector('#prompt-interact');
  const elToast = rootEl.querySelector('#toast-discovery');
  const elAtlasModal = rootEl.querySelector('#modal-atlas');
  const elCorridors = rootEl.querySelector('#atlas-corridors');
  const elChronicle = rootEl.querySelector('#atlas-chronicle');
  const elDiscCount = rootEl.querySelector('#atlas-disc-count');
  const elShiftCount = rootEl.querySelector('#atlas-shift-count');
  const elBudgetNum = rootEl.querySelector('#atlas-budget-num');
  const minimapCanvas = rootEl.querySelector('#minimap-canvas');
  const atlasCanvas = rootEl.querySelector('#atlas-canvas');

  rootEl.querySelector('#btn-atlas').addEventListener('click', () => callbacks.onToggleAtlas?.());
  rootEl.querySelector('#btn-close-atlas').addEventListener('click', () => callbacks.onToggleAtlas?.());
  rootEl.querySelector('#btn-audio').addEventListener('click', () => callbacks.onToggleAudio?.());

  function update(state, forceShiftBanner = false) {
    const active = getActiveTask(state.task);
    const localKt = Math.round(state.skiff.localWindKt);
    const localStatus = state.skiff.localWindStatus;
    const lee = computeLeeZone(state.wind);
    const currentRegion = state.wind.regions[state.skiff.regionId] ?? state.wind.regions.red_arch;

    elMode.textContent = state.foot.active ? 'ON FOOT' : 'LAND-SKIFF';
    elMode.className = `mode-pill ${state.foot.active ? 'foot' : 'skiff'}`;
    elWindKt.textContent = `${localKt} KT`;
    elWindStatus.textContent = localStatus === 'fast_lane' ? 'FAST LANE' : localStatus === 'lee_zone' ? 'LEE ZONE' : 'STEADY';
    elWindStatus.className = `wind-status ${localStatus}`;
    elRegion.textContent = currentRegion.name;
    elBudget.textContent = `BUDGET ${TOTAL_WIND_BUDGET_KT} KT · CALM DEBT: ${lee.region.shortName.toUpperCase()} ${lee.region.kt} KT`;

    // Active task header
    elTaskType.textContent = active.type === 'wind_shaping' ? 'WIND TASK' : active.type === 'survey' ? 'SURVEY' : 'COURIER';
    elTaskTitle.textContent = active.title;
    elTaskMeta.textContent = active.type === 'courier'
      ? `${Math.ceil(state.task.courierTimer)}s · ${Math.round(state.skiff.speed)} m/s`
      : `${state.discovery.discoveredIds.length}/12 found`;

    // 3-way Route Choice Card
    const routes = computeRouteChoices(state.wind, state.discovery, state.player.x, state.player.z, state.foot.active);
    elRoutes.innerHTML = routes.map((r, idx) => `
      <button type="button" class="route-opt ${state.task.selectedRouteIndex === idx ? 'selected' : ''}" data-idx="${idx}" style="--acc:${r.accent}">
        <span class="route-key">${r.key}</span>
        <span class="route-main">
          <strong>${r.title}</strong>
          <small>${r.detail}</small>
        </span>
        <span class="route-metric">${r.metric}</span>
      </button>
    `).join('');
    elRoutes.querySelectorAll('.route-opt').forEach((btn) => {
      btn.addEventListener('click', () => callbacks.onSelectRoute?.(Number(btn.dataset.idx)));
    });

    // Wind Shift Banner (prominent after rotating any tower or in Shot 2)
    const showShift = (forceShiftBanner || state.shiftBannerTimer > 0) && state.wind.lastShift && state.wind.lastShift.gained;
    if (showShift) {
      const sh = state.wind.lastShift;
      const g = sh.gained;
      const d = sh.drained;
      elShift.classList.remove('hidden');
      elShift.innerHTML = `
        <div class="shift-kicker">${sh.towerName.toUpperCase()} · ${sh.notchLabel.toUpperCase()}</div>
        <div class="shift-delta-row">
          <span class="chip-fast">${g.name.toUpperCase()} ${g.beforeKt}→${g.afterKt} KT FAST LANE</span>
          ${d ? `<span class="chip-lee">${d.name.toUpperCase()} ${d.beforeKt}→${d.afterKt} KT LEE ZONE</span>` : ''}
        </div>
      `;
    } else {
      elShift.classList.add('hidden');
    }

    // Contextual Interact Prompt (never covers center vista)
    if (state.foot.nearbyTowerId && !state.atlasOpen) {
      const preview = getTowerImpactPreview(state.wind, state.foot.nearbyTowerId, 1);
      elPrompt.classList.remove('hidden');
      elPrompt.innerHTML = `<b>[E]</b> Turn Wheel → <span>${preview.nextLabel}</span> (${preview.boostName} ${preview.boostBefore}→${preview.boostAfter} · ${preview.drainName} ${preview.drainBefore}→${preview.drainAfter} KT) &nbsp;<b>[F]</b> Remount`;
    } else if (state.foot.active && state.foot.canRemount && !state.atlasOpen) {
      elPrompt.classList.remove('hidden');
      elPrompt.innerHTML = `<b>[F]</b> Remount Land-Skiff`;
    } else {
      elPrompt.classList.add('hidden');
    }

    // Discovery Toast (Shot 3 & live arrival)
    if (state.discovery.toastTimer > 0 && state.discovery.lastToast && !state.atlasOpen) {
      const dt = state.discovery.lastToast;
      elToast.classList.remove('hidden');
      elToast.innerHTML = `
        <div class="toast-kicker">UNMARKED SITE DISCOVERED · TRACED BY ${dt.clueLabel.toUpperCase()}</div>
        <div class="toast-title">★ ${dt.name.toUpperCase()}</div>
        <div class="toast-sub">${dt.note} &nbsp;<b>[ADDED TO ATLAS · ${dt.bonus}]</b></div>
      `;
    } else {
      elToast.classList.add('hidden');
    }

    // 1:1 Live Minimap
    renderLiveMinimap(minimapCanvas, state);

    // Full Wind Atlas Modal (hide corner HUD chrome cleanly when modal is open)
    elAtlasModal.classList.toggle('hidden', !state.atlasOpen);
    rootEl.querySelector('#hud-top-left').classList.toggle('hidden', state.atlasOpen);
    rootEl.querySelector('#hud-top-right').classList.toggle('hidden', state.atlasOpen);
    rootEl.querySelector('#hud-bottom-left').classList.toggle('hidden', state.atlasOpen);
    rootEl.querySelector('#hud-bottom-right').classList.toggle('hidden', state.atlasOpen);
    if (state.atlasOpen) {
      renderWindAtlas(atlasCanvas, state);
      const stats = computeCorridorStats(state.wind);
      elCorridors.innerHTML = REGIONS.map((reg) => {
        const r = state.wind.regions[reg.id];
        const deltaTxt = r.deltaKt > 0 ? `+${r.deltaKt}` : `${r.deltaKt}`;
        return `
          <div class="corridor-card ${r.status}">
            <div class="cor-top">
              <strong>${reg.shortName}</strong>
              <span class="cor-kt">${r.kt} KT</span>
            </div>
            <div class="cor-bot">
              <span>${r.baseKt}→${r.kt} KT (${deltaTxt})</span>
              <span class="cor-pill">${r.status === 'fast_lane' ? 'FAST LANE' : r.status === 'lee_zone' ? 'LEE DEBT' : 'STEADY'}</span>
            </div>
          </div>
        `;
      }).join('');
      elChronicle.innerHTML = state.task.chronicle.map((c) => `<li>${c}</li>`).join('');
      elDiscCount.textContent = `${state.discovery.discoveredIds.length} / 12`;
      elShiftCount.textContent = `${state.wind.totalShifts}`;
      elBudgetNum.textContent = `${stats.totalKt} KT`;
    }
  }

  return { update };
}
