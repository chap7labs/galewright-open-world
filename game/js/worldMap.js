// GALEWRIGHT — 1:1 topographic terrain, causal wind corridors, Player vs Rival VEX tracks, and Atlas map.

import { WORLD_HALF, REGIONS, LANDMARKS, TOWERS, DISCOVERIES, getRegionAt } from './worldData.js';
import { getTerrainHeight } from './terrainGeometry.js';
import { sampleWindAt } from './windField.js';

let cachedTerrainCanvas = null;

export function buildWorldMap(size = 384) {
  if (cachedTerrainCanvas && cachedTerrainCanvas.width === size) return cachedTerrainCanvas;
  const canvas = document.createElement('canvas');
  canvas.width = size; canvas.height = size;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(size, size);
  const data = img.data;

  for (let py = 0; py < size; py++) {
    const z = ((py / (size - 1)) * 2 - 1) * WORLD_HALF;
    for (let px = 0; px < size; px++) {
      const x = ((px / (size - 1)) * 2 - 1) * WORLD_HALF;
      const h = getTerrainHeight(x, z);
      const hE = getTerrainHeight(x + 8, z), hS = getTerrainHeight(x, z + 8);
      const shade = Math.max(-0.24, Math.min(0.24, ((h - hE) + (h - hS)) * 0.04));

      let wr = 0, wg = 0, wb = 0, wSum = 0;
      for (const rObj of REGIONS) {
        const d = Math.hypot(x - rObj.center.x, z - rObj.center.z);
        const w = Math.exp(-(d * d) / (2 * 245 * 245));
        const [cr, cg, cb] = hexToRgb(rObj.mapHex);
        wr += cr * w; wg += cg * w; wb += cb * w; wSum += w;
      }
      let r = wr / wSum, g = wg / wSum, b = wb / wSum;
      const reg = getRegionAt(x, z);
      if (h < -0.5) { r = 218; g = 233; b = 244; }
      else if (reg.id === 'salt_basin' && h < 2.2) { r = r * 0.4 + 228 * 0.6; g = g * 0.4 + 236 * 0.6; b = b * 0.4 + 240 * 0.6; }
      else if (h > 24) { r *= 0.84; g *= 0.77; b *= 0.69; }

      const band = Math.floor((h + 16) / 8);
      const onContour = band !== Math.floor((hE + 16) / 8) || band !== Math.floor((hS + 16) / 8);
      const mul = (1 + shade) * (onContour ? 0.76 : 1);
      const idx = (py * size + px) * 4;
      data[idx] = Math.max(0, Math.min(255, r * mul));
      data[idx + 1] = Math.max(0, Math.min(255, g * mul));
      data[idx + 2] = Math.max(0, Math.min(255, b * mul));
      data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);

  ctx.strokeStyle = 'rgba(72, 46, 26, 0.14)'; ctx.lineWidth = 1;
  for (let gx = -400; gx <= 400; gx += 200) {
    const sx = worldToMap(gx, size);
    ctx.beginPath(); ctx.moveTo(sx, 0); ctx.lineTo(sx, size); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, sx); ctx.lineTo(size, sx); ctx.stroke();
  }
  cachedTerrainCanvas = canvas;
  return canvas;
}

export function renderLiveMinimap(canvas, state) {
  renderMapCore(canvas.getContext('2d'), canvas.width, canvas.height, state, false);
}

export function renderWindAtlas(canvas, state) {
  renderMapCore(canvas.getContext('2d'), canvas.width, canvas.height, state, true);
}

function renderMapCore(ctx, w, h, state, isAtlas) {
  ctx.clearRect(0, 0, w, h);
  ctx.drawImage(buildWorldMap(isAtlas ? 420 : 220), 0, 0, w, h);

  // Dynamic Lee Zone basin wash & Fast Lane corridor glow
  for (const reg of REGIONS) {
    const info = state.wind.regions[reg.id];
    const cx = worldToMap(reg.center.x, w), cy = worldToMap(reg.center.z, h);
    const rad = (reg.radius / (WORLD_HALF * 2)) * w;
    if (info.status === 'lee_zone') {
      const grad = ctx.createRadialGradient(cx, cy, rad * 0.1, cx, cy, rad * 0.96);
      grad.addColorStop(0, 'rgba(30, 68, 108, 0.56)'); grad.addColorStop(1, 'rgba(30, 68, 108, 0)');
      ctx.fillStyle = grad; ctx.beginPath(); ctx.arc(cx, cy, rad * 0.96, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(26, 58, 92, 0.80)'; ctx.setLineDash([4, 4]); ctx.lineWidth = isAtlas ? 2.0 : 1.3;
      ctx.beginPath(); ctx.arc(cx, cy, rad * 0.58, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
    } else if (info.status === 'fast_lane') {
      const grad = ctx.createRadialGradient(cx, cy, rad * 0.1, cx, cy, rad * 0.92);
      grad.addColorStop(0, 'rgba(235, 146, 34, 0.36)'); grad.addColorStop(1, 'rgba(235, 146, 34, 0)');
      ctx.fillStyle = grad; ctx.beginPath(); ctx.arc(cx, cy, rad * 0.92, 0, Math.PI * 2); ctx.fill();
    }
  }

  // Player Fast-Lane Track (gold) from Vane Ridge -> Great Red Arch
  if (state.wind.regions.red_arch.status === 'fast_lane') {
    const pts = [[75, -95], [16, -24], [-42, 48], [-125, 92], [-245, 120]];
    ctx.strokeStyle = 'rgba(232, 128, 18, 0.86)'; ctx.lineWidth = isAtlas ? 12 : 7; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath();
    pts.forEach(([x, z], i) => { const mx = worldToMap(x, w), my = worldToMap(z, h); if (i === 0) ctx.moveTo(mx, my); else ctx.lineTo(mx, my); });
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 236, 152, 0.94)'; ctx.lineWidth = isAtlas ? 3.2 : 2.0; ctx.setLineDash([9, 7]);
    ctx.stroke(); ctx.setLineDash([]);
  }

  // Rival VEX Stalled Track (crimson dashed) terminating in Salt Basin!
  if (state.rival) {
    const rPts = [...(state.rival.track ?? []), { x: state.rival.x, z: state.rival.z }];
    ctx.strokeStyle = 'rgba(182, 34, 42, 0.92)'; ctx.lineWidth = isAtlas ? 3.2 : 2.0; ctx.setLineDash([6, 4]);
    ctx.beginPath();
    rPts.forEach((p, i) => { const mx = worldToMap(p.x, w), my = worldToMap(p.z, h); if (i === 0) ctx.moveTo(mx, my); else ctx.lineTo(mx, my); });
    ctx.stroke(); ctx.setLineDash([]);
  }

  // Live wind vector arrows
  const grid = isAtlas ? 8 : 5;
  for (let gy = 1; gy < grid; gy++) {
    for (let gx = 1; gx < grid; gx++) {
      const wx = ((gx / grid) * 2 - 1) * WORLD_HALF * 0.88;
      const wz = ((gy / grid) * 2 - 1) * WORLD_HALF * 0.88;
      const sample = sampleWindAt(wx, wz, state.wind);
      const sx = worldToMap(wx, w), sy = worldToMap(wz, h);
      const len = (isAtlas ? 9.5 : 6) + (sample.kt / 55) * (isAtlas ? 12 : 7.5);
      const col = sample.status === 'fast_lane' ? '#9e4000' : sample.status === 'lee_zone' ? '#1c4366' : 'rgba(66, 46, 28, 0.56)';
      drawArrow(ctx, sx, sy, sample.nx, sample.nz, len, col, isAtlas ? 1.9 : 1.3);
    }
  }

  // Region wind badges — strictly non-overlapping offsets on both Atlas and tiny minimap!
  const badgeOffsets = {
    red_arch: { dx: 48, dy: 42 },
    glass_citadel: { dx: -26, dy: -60 },
    salt_basin: { dx: 2, dy: 26 },
    vane_ridge: { dx: 38, dy: -22 },
  };
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (const reg of REGIONS) {
    const info = state.wind.regions[reg.id];
    if (!isAtlas && info.status === 'steady') continue;
    const off = badgeOffsets[reg.id] ?? { dx: 0, dy: 24 };
    const rx = worldToMap(reg.center.x, w) + (isAtlas ? off.dx : off.dx * 0.34);
    const ry = worldToMap(reg.center.z, h) + (isAtlas ? off.dy : off.dy * 0.34);
    const label = isAtlas
      ? (info.deltaKt !== 0 ? `${reg.shortName.toUpperCase()} ${info.baseKt}→${info.kt} KT` : `${reg.shortName.toUpperCase()} · ${info.kt} KT`)
      : `${info.kt} KT`;
    ctx.font = isAtlas ? '700 10px Georgia, serif' : '700 9px Georgia, serif';
    const tw = ctx.measureText(label).width + 9;
    ctx.fillStyle = info.status === 'fast_lane' ? 'rgba(182, 82, 12, 0.94)' : info.status === 'lee_zone' ? 'rgba(26, 58, 92, 0.94)' : 'rgba(244, 232, 206, 0.92)';
    roundRect(ctx, rx - tw / 2, ry - 8.5, tw, 17, 4); ctx.fill();
    ctx.fillStyle = info.status === 'steady' ? '#2b1e14' : '#fff8e8';
    ctx.fillText(label, rx, ry + 0.5);
  }

  // Landmarks with verified zero-overlap label placement
  const lmOffsets = {
    great_red_arch: { dx: 26, dy: 14 },
    broken_aqueduct: { dx: 0, dy: 15 },
    glass_citadel: { dx: -6, dy: 15 },
    sundial_cairn: { dx: 52, dy: -7 },
    old_ferry_mast: { dx: -8, dy: 15 },
    salt_amphitheater: { dx: 4, dy: -13 },
    whispering_spire: { dx: -6, dy: -12 },
  };
  for (const lm of LANDMARKS) {
    if (lm.kind === 'tower') continue;
    const lx = worldToMap(lm.x, w), ly = worldToMap(lm.z, h);
    ctx.fillStyle = lm.kind === 'kiln' ? '#7b5842' : '#3d2818';
    ctx.beginPath(); ctx.arc(lx, ly, isAtlas ? 4.2 : 2.8, 0, Math.PI * 2); ctx.fill();
    if (isAtlas && lm.mapLabel) {
      const off = lmOffsets[lm.id] ?? { dx: 0, dy: -11 };
      ctx.font = '700 9.5px Georgia, serif'; ctx.fillStyle = '#24180f';
      ctx.fillText(lm.name, lx + off.dx, ly + off.dy);
    }
  }

  for (const tower of TOWERS) {
    const tx = worldToMap(tower.x, w), ty = worldToMap(tower.z, h);
    const s = isAtlas ? 6.5 : 4.5;
    ctx.fillStyle = (state.wind.towerNotches[tower.id] ?? 0) !== 0 ? '#e0821a' : '#b8842e';
    ctx.strokeStyle = '#24180f'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(tx, ty - s); ctx.lineTo(tx + s * 0.85, ty + s * 0.65); ctx.lineTo(tx - s * 0.85, ty + s * 0.65); ctx.closePath();
    ctx.fill(); ctx.stroke();
    if (isAtlas) { ctx.font = '700 9.5px Georgia, serif'; ctx.fillStyle = '#24180f'; ctx.fillText(`T${tower.number}`, tx, ty + 13); }
  }

  // Discovered-ONLY unmarked sites (verified zero overlap with Sun-Dial Cairn or Red Arch!)
  const discOffsets = {
    signal_kiln_4: { dx: -12, dy: -15 },
    brass_compass_pit: { dx: -18, dy: -16 },
    red_streamer_cache: { dx: -36, dy: 15 },
    brine_mirror: { dx: 46, dy: -3 },
    ridge_hermitage: { dx: 0, dy: -13 },
  };
  for (const disc of DISCOVERIES) {
    if (!state.discovery.discoveredIds.includes(disc.id)) continue;
    const dx = worldToMap(disc.x, w), dy = worldToMap(disc.z, h);
    ctx.fillStyle = '#b6362c'; ctx.strokeStyle = '#fff5dc'; ctx.lineWidth = 1.3;
    ctx.beginPath(); ctx.moveTo(dx, dy - 5.5); ctx.lineTo(dx + 5.5, dy); ctx.lineTo(dx, dy + 5.5); ctx.lineTo(dx - 5.5, dy); ctx.closePath();
    ctx.fill(); ctx.stroke();
    if (isAtlas) {
      const off = discOffsets[disc.id] ?? { dx: 0, dy: 14 };
      ctx.font = '700 9px Georgia, serif'; ctx.fillStyle = '#7e2018';
      ctx.fillText(`★ ${disc.name}`, dx + off.dx, dy + off.dy);
    }
  }

  // Rival VEX stalled crimson marker
  if (state.rival) {
    const vx = worldToMap(state.rival.x, w), vy = worldToMap(state.rival.z, h);
    ctx.fillStyle = '#9c1c26'; ctx.strokeStyle = '#fff4e0'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(vx, vy, isAtlas ? 6 : 4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    if (isAtlas) {
      ctx.font = '800 9px system-ui, sans-serif'; ctx.fillStyle = '#8b1620';
      ctx.fillText(state.rival.stalled ? '✕ VEX STALLED' : 'VEX', vx - 34, vy + 15);
    }
  }

  // Player skiff chevron & explorer dot
  ctx.save();
  ctx.translate(worldToMap(state.skiff.x, w), worldToMap(state.skiff.z, h));
  ctx.rotate(Math.atan2(Math.sin(state.skiff.heading), Math.cos(state.skiff.heading)) - Math.PI);
  ctx.fillStyle = '#fff6dc'; ctx.strokeStyle = '#24180f'; ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.moveTo(0, isAtlas ? -8 : -5.5); ctx.lineTo(isAtlas ? 5.5 : 4, isAtlas ? 5.5 : 4); ctx.lineTo(0, 2.5); ctx.lineTo(isAtlas ? -5.5 : -4, isAtlas ? 5.5 : 4); ctx.closePath();
  ctx.fill(); ctx.stroke(); ctx.restore();

  if (state.foot.active) {
    ctx.fillStyle = '#b6362c'; ctx.strokeStyle = '#fff8e8'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(worldToMap(state.foot.x, w), worldToMap(state.foot.z, h), isAtlas ? 5 : 3.5, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
  }

  if (isAtlas) {
    const rx = w - 34, ry = 34;
    ctx.strokeStyle = 'rgba(36, 24, 15, 0.58)'; ctx.lineWidth = 1.3;
    ctx.beginPath(); ctx.arc(rx, ry, 18, 0, Math.PI * 2); ctx.stroke();
    ctx.font = '700 10px Georgia, serif'; ctx.fillStyle = '#24180f';
    ctx.fillText('N', rx, ry - 10); ctx.fillText('S', rx, ry + 11); ctx.fillText('E', rx + 10, ry); ctx.fillText('W', rx - 10, ry);
  }
}

function worldToMap(coord, size) { return ((coord + WORLD_HALF) / (WORLD_HALF * 2)) * size; }

function drawArrow(ctx, x, y, nx, nz, len, color, width) {
  const ex = x + nx * len, ey = y + nz * len;
  ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = width;
  ctx.beginPath(); ctx.moveTo(x - nx * len * 0.35, y - nz * len * 0.35); ctx.lineTo(ex, ey); ctx.stroke();
  const a = Math.atan2(nz, nx), h = 4.2;
  ctx.beginPath(); ctx.moveTo(ex, ey);
  ctx.lineTo(ex - Math.cos(a - 0.55) * h, ey - Math.sin(a - 0.55) * h);
  ctx.lineTo(ex - Math.cos(a + 0.55) * h, ey - Math.sin(a + 0.55) * h);
  ctx.closePath(); ctx.fill();
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h); ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r); ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath();
}

function hexToRgb(hex) {
  const v = parseInt(hex.replace('#', ''), 16);
  return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
}
