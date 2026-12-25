// GALEWRIGHT — Single-source-of-truth 1:1 topographic terrain, wind corridor, landmark, and discovery map.

import { WORLD_HALF, REGIONS, LANDMARKS, TOWERS, DISCOVERIES, getRegionAt } from './worldData.js';
import { getTerrainHeight } from './terrainGeometry.js';
import { sampleWindAt } from './windField.js';

let cachedTerrainCanvas = null;

export function buildWorldMap(size = 384) {
  if (cachedTerrainCanvas && cachedTerrainCanvas.width === size) return cachedTerrainCanvas;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(size, size);
  const data = img.data;

  for (let py = 0; py < size; py++) {
    const z = ((py / (size - 1)) * 2 - 1) * WORLD_HALF;
    for (let px = 0; px < size; px++) {
      const x = ((px / (size - 1)) * 2 - 1) * WORLD_HALF;
      const h = getTerrainHeight(x, z);
      const hE = getTerrainHeight(x + 8, z);
      const hS = getTerrainHeight(x, z + 8);
      const shade = Math.max(-0.26, Math.min(0.24, ((h - hE) + (h - hS)) * 0.042));

      // Smooth blended region watercolor washes
      let wr = 0, wg = 0, wb = 0, wSum = 0;
      for (const rObj of REGIONS) {
        const d = Math.hypot(x - rObj.center.x, z - rObj.center.z);
        const w = Math.exp(-(d * d) / (2 * 245 * 245));
        const [cr, cg, cb] = hexToRgb(rObj.mapHex);
        wr += cr * w; wg += cg * w; wb += cb * w; wSum += w;
      }
      let r = wr / wSum, g = wg / wSum, b = wb / wSum;
      const reg = getRegionAt(x, z);
      if (h < -0.5) {
        // Sunken Salt Basin crystalline depression matching 3D heightfield 1:1
        r = 232; g = 242; b = 246;
      } else if (reg.id === 'salt_basin' && h < 2.2) {
        r = r * 0.4 + 238 * 0.6; g = g * 0.4 + 242 * 0.6; b = b * 0.4 + 236 * 0.6;
      } else if (h > 24) {
        r *= 0.84; g *= 0.78; b *= 0.69;
      }

      // Crisp topographic elevation contour lines every 8m directly from getTerrainHeight!
      const band = Math.floor((h + 16) / 8);
      const bandE = Math.floor((hE + 16) / 8);
      const bandS = Math.floor((hS + 16) / 8);
      const onContour = band !== bandE || band !== bandS;

      const mul = 1 + shade;
      const idx = (py * size + px) * 4;
      if (onContour) {
        data[idx] = Math.max(0, r * mul * 0.72);
        data[idx + 1] = Math.max(0, g * mul * 0.68);
        data[idx + 2] = Math.max(0, b * mul * 0.62);
      } else {
        data[idx] = Math.max(0, Math.min(255, r * mul));
        data[idx + 1] = Math.max(0, Math.min(255, g * mul));
        data[idx + 2] = Math.max(0, Math.min(255, b * mul));
      }
      data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);

  // Faint surveyor graticule
  ctx.strokeStyle = 'rgba(72, 48, 28, 0.14)';
  ctx.lineWidth = 1;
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
  ctx.drawImage(buildWorldMap(isAtlas ? 420 : 256), 0, 0, w, h);

  // Dynamic Lee Zone basin wash & Fast Lane corridor glow
  for (const reg of REGIONS) {
    const info = state.wind.regions[reg.id];
    const cx = worldToMap(reg.center.x, w), cy = worldToMap(reg.center.z, h);
    const rad = (reg.radius / (WORLD_HALF * 2)) * w;
    if (info.status === 'lee_zone') {
      const grad = ctx.createRadialGradient(cx, cy, rad * 0.1, cx, cy, rad * 0.96);
      grad.addColorStop(0, 'rgba(34, 72, 108, 0.56)');
      grad.addColorStop(1, 'rgba(34, 72, 108, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath(); ctx.arc(cx, cy, rad * 0.96, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(28, 60, 92, 0.78)';
      ctx.setLineDash([4, 4]); ctx.lineWidth = isAtlas ? 2.1 : 1.4;
      ctx.beginPath(); ctx.arc(cx, cy, rad * 0.60, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
    } else if (info.status === 'fast_lane') {
      const grad = ctx.createRadialGradient(cx, cy, rad * 0.1, cx, cy, rad * 0.92);
      grad.addColorStop(0, 'rgba(232, 146, 36, 0.38)');
      grad.addColorStop(1, 'rgba(232, 146, 36, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath(); ctx.arc(cx, cy, rad * 0.92, 0, Math.PI * 2); ctx.fill();
    }
  }

  // Active Fast Lane channel Tower #4 -> Red Arch
  if (state.wind.regions.red_arch.status === 'fast_lane') {
    const x1 = worldToMap(75, w), y1 = worldToMap(-95, h);
    const x2 = worldToMap(-245, w), y2 = worldToMap(120, h);
    ctx.strokeStyle = 'rgba(226, 120, 18, 0.80)';
    ctx.lineWidth = isAtlas ? 16 : 9; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 228, 138, 0.90)';
    ctx.lineWidth = isAtlas ? 4 : 2.5; ctx.setLineDash([10, 8]);
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    ctx.setLineDash([]);
  }

  // Live wind vector arrows
  const grid = isAtlas ? 8 : 6;
  for (let gy = 1; gy < grid; gy++) {
    for (let gx = 1; gx < grid; gx++) {
      const wx = ((gx / grid) * 2 - 1) * WORLD_HALF * 0.88;
      const wz = ((gy / grid) * 2 - 1) * WORLD_HALF * 0.88;
      const sample = sampleWindAt(wx, wz, state.wind);
      const sx = worldToMap(wx, w), sy = worldToMap(wz, h);
      const len = (isAtlas ? 10 : 6.5) + (sample.kt / 55) * (isAtlas ? 13 : 8.5);
      const col = sample.status === 'fast_lane' ? '#9e4000' : sample.status === 'lee_zone' ? '#1c4366' : 'rgba(66, 46, 28, 0.62)';
      drawArrow(ctx, sx, sy, sample.nx, sample.nz, len, col, isAtlas ? 2.0 : 1.4);
    }
  }

  if (state.routeTarget) {
    ctx.strokeStyle = 'rgba(176, 48, 38, 0.85)';
    ctx.lineWidth = isAtlas ? 2.5 : 1.8; ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.moveTo(worldToMap(state.player.x, w), worldToMap(state.player.z, h));
    ctx.lineTo(worldToMap(state.routeTarget.x, w), worldToMap(state.routeTarget.z, h));
    ctx.stroke(); ctx.setLineDash([]);
  }

  // Non-overlapping region wind shift badges (clear of T2/T3 triangles & landmark dots!)
  const badgeOffsets = {
    red_arch: { dx: 18, dy: 52 },
    glass_citadel: { dx: -44, dy: -2 },
    salt_basin: { dx: 0, dy: 28 },
    vane_ridge: { dx: 42, dy: -22 },
  };
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (const reg of REGIONS) {
    const info = state.wind.regions[reg.id];
    const off = badgeOffsets[reg.id] ?? { dx: 0, dy: 24 };
    const rx = worldToMap(reg.center.x, w) + (isAtlas ? off.dx : off.dx * 0.45);
    const ry = worldToMap(reg.center.z, h) + (isAtlas ? off.dy : off.dy * 0.45);
    const label = isAtlas
      ? (info.deltaKt !== 0 ? `${reg.shortName.toUpperCase()} ${info.baseKt}→${info.kt} KT` : `${reg.shortName.toUpperCase()} · ${info.kt} KT`)
      : `${info.kt} KT`;
    ctx.font = isAtlas ? '700 10.5px Georgia, serif' : '700 9.5px Georgia, serif';
    const tw = ctx.measureText(label).width + 10;
    ctx.fillStyle = info.status === 'fast_lane' ? 'rgba(182, 82, 12, 0.94)' : info.status === 'lee_zone' ? 'rgba(28, 60, 92, 0.94)' : 'rgba(244, 232, 206, 0.92)';
    roundRect(ctx, rx - tw / 2, ry - 9, tw, 18, 4); ctx.fill();
    ctx.fillStyle = info.status === 'steady' ? '#2b1e14' : '#fff8e8';
    ctx.fillText(label, rx, ry + 0.5);
  }

  // Landmarks with explicit clean offsets
  const lmOffsets = {
    great_red_arch: { dx: -16, dy: -12 },
    broken_aqueduct: { dx: 0, dy: 14 },
    glass_citadel: { dx: -26, dy: 14 },
    sundial_cairn: { dx: 36, dy: -10 },
    old_ferry_mast: { dx: -34, dy: -12 },
    salt_amphitheater: { dx: 0, dy: -13 },
    whispering_spire: { dx: -4, dy: -12 },
  };
  for (const lm of LANDMARKS) {
    if (lm.kind === 'tower') continue;
    const lx = worldToMap(lm.x, w), ly = worldToMap(lm.z, h);
    ctx.fillStyle = lm.kind === 'kiln' ? '#7b5842' : '#4a3220';
    ctx.beginPath(); ctx.arc(lx, ly, isAtlas ? 4.4 : 3.0, 0, Math.PI * 2); ctx.fill();
    if (isAtlas && lm.mapLabel) {
      const off = lmOffsets[lm.id] ?? { dx: 0, dy: -11 };
      ctx.font = '600 10px Georgia, serif'; ctx.fillStyle = '#2b1e14';
      ctx.fillText(lm.name, lx + off.dx, ly + off.dy);
    }
  }

  for (const tower of TOWERS) {
    const tx = worldToMap(tower.x, w), ty = worldToMap(tower.z, h);
    const s = isAtlas ? 7 : 5;
    ctx.fillStyle = (state.wind.towerNotches[tower.id] ?? 0) !== 0 ? '#d97c1e' : '#b8842e';
    ctx.strokeStyle = '#2b1e14'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(tx, ty - s); ctx.lineTo(tx + s * 0.85, ty + s * 0.65); ctx.lineTo(tx - s * 0.85, ty + s * 0.65); ctx.closePath();
    ctx.fill(); ctx.stroke();
    if (isAtlas) {
      ctx.font = '700 10px Georgia, serif'; ctx.fillStyle = '#2b1e14';
      ctx.fillText(`T${tower.number}`, tx, ty + 14);
    }
  }

  // Discovered-ONLY unmarked sites (never pre-marked!)
  const discOffsets = {
    signal_kiln_4: { dx: 4, dy: -14 },
    brass_compass_pit: { dx: -26, dy: 24 },
    red_streamer_cache: { dx: -8, dy: -13 },
    brine_mirror: { dx: 0, dy: 15 },
    ridge_hermitage: { dx: 0, dy: -13 },
  };
  for (const disc of DISCOVERIES) {
    if (!state.discovery.discoveredIds.includes(disc.id)) continue;
    const dx = worldToMap(disc.x, w), dy = worldToMap(disc.z, h);
    ctx.fillStyle = '#b63b32'; ctx.strokeStyle = '#fff3d6'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(dx, dy - 6); ctx.lineTo(dx + 6, dy); ctx.lineTo(dx, dy + 6); ctx.lineTo(dx - 6, dy); ctx.closePath();
    ctx.fill(); ctx.stroke();
    if (isAtlas) {
      const off = discOffsets[disc.id] ?? { dx: 0, dy: 14 };
      ctx.font = '700 9.5px Georgia, serif'; ctx.fillStyle = '#7e221b';
      ctx.fillText(`★ ${disc.name}`, dx + off.dx, dy + off.dy);
    }
  }

  // Skiff chevron & explorer dot
  ctx.save();
  ctx.translate(worldToMap(state.skiff.x, w), worldToMap(state.skiff.z, h));
  ctx.rotate(Math.atan2(Math.sin(state.skiff.heading), Math.cos(state.skiff.heading)) - Math.PI);
  ctx.fillStyle = '#fff6dc'; ctx.strokeStyle = '#2b1e14'; ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.moveTo(0, isAtlas ? -8 : -5.5); ctx.lineTo(isAtlas ? 5.5 : 4, isAtlas ? 5.5 : 4); ctx.lineTo(0, 2.5); ctx.lineTo(isAtlas ? -5.5 : -4, isAtlas ? 5.5 : 4); ctx.closePath();
  ctx.fill(); ctx.stroke(); ctx.restore();

  if (state.foot.active) {
    ctx.fillStyle = '#b63b32'; ctx.strokeStyle = '#fff8e8'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(worldToMap(state.foot.x, w), worldToMap(state.foot.z, h), isAtlas ? 5 : 3.5, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
  }

  if (isAtlas) {
    const rx = w - 36, ry = 36;
    ctx.strokeStyle = 'rgba(43, 30, 20, 0.58)'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.arc(rx, ry, 19, 0, Math.PI * 2); ctx.stroke();
    ctx.font = '700 10.5px Georgia, serif'; ctx.fillStyle = '#2b1e14';
    ctx.fillText('N', rx, ry - 11); ctx.fillText('S', rx, ry + 12); ctx.fillText('E', rx + 11, ry); ctx.fillText('W', rx - 11, ry);
  }
}

function worldToMap(coord, size) { return ((coord + WORLD_HALF) / (WORLD_HALF * 2)) * size; }

function drawArrow(ctx, x, y, nx, nz, len, color, width) {
  const ex = x + nx * len, ey = y + nz * len;
  ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = width;
  ctx.beginPath(); ctx.moveTo(x - nx * len * 0.35, y - nz * len * 0.35); ctx.lineTo(ex, ey); ctx.stroke();
  const a = Math.atan2(nz, nx), h = 4.5;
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
