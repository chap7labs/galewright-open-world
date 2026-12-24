// GALEWRIGHT — Single-source-of-truth 1:1 terrain, wind corridor, landmark, and discovery map.

import { WORLD_HALF, REGIONS, LANDMARKS, TOWERS, DISCOVERIES, getTerrainHeight, getRegionAt } from './worldData.js';
import { sampleWindAt } from './windField.js';

let cachedTerrainCanvas = null;

export function buildWorldMap(size = 320) {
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
      const shade = Math.max(-0.22, Math.min(0.22, ((h - hE) + (h - hS)) * 0.045));
      const reg = getRegionAt(x, z);
      // Smooth blended region washes (zero hard Voronoi seams!)
      let wr = 0, wg = 0, wb = 0, wSum = 0;
      for (const rObj of REGIONS) {
        const d = Math.hypot(x - rObj.center.x, z - rObj.center.z);
        const w = Math.exp(-(d * d) / (2 * 250 * 250));
        const [cr, cg, cb] = hexToRgb(rObj.mapHex);
        wr += cr * w; wg += cg * w; wb += cb * w; wSum += w;
      }
      let r = wr / wSum, g = wg / wSum, b = wb / wSum;

      // Blend subtly by altitude and region warmth
      if (reg.id === 'salt_basin' && h < 2.2) {
        r = r * 0.4 + 240 * 0.6; g = g * 0.4 + 236 * 0.6; b = b * 0.4 + 226 * 0.6;
      } else if (h > 22) {
        r *= 0.86; g *= 0.80; b *= 0.72;
      }
      const mul = 1 + shade;
      const idx = (py * size + px) * 4;
      data[idx] = Math.max(0, Math.min(255, r * mul));
      data[idx + 1] = Math.max(0, Math.min(255, g * mul));
      data[idx + 2] = Math.max(0, Math.min(255, b * mul));
      data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);

  // Subtle parchment contour rings
  ctx.strokeStyle = 'rgba(72, 48, 28, 0.16)';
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
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  renderMapCore(ctx, w, h, state, false);
}

export function renderWindAtlas(canvas, state) {
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  renderMapCore(ctx, w, h, state, true);
}

function renderMapCore(ctx, w, h, state, isAtlas) {
  const terrain = buildWorldMap(isAtlas ? 384 : 256);
  ctx.clearRect(0, 0, w, h);
  ctx.drawImage(terrain, 0, 0, w, h);

  // 1. Dynamic Lee Zone basin wash & Fast Lane golden ribbon overlay (1:1 with 3D world!)
  for (const reg of REGIONS) {
    const info = state.wind.regions[reg.id];
    const cx = worldToMap(reg.center.x, w);
    const cy = worldToMap(reg.center.z, h);
    const rad = (reg.radius / (WORLD_HALF * 2)) * w;
    if (info.status === 'lee_zone') {
      const grad = ctx.createRadialGradient(cx, cy, rad * 0.12, cx, cy, rad * 0.96);
      grad.addColorStop(0, 'rgba(34, 72, 108, 0.52)');
      grad.addColorStop(1, 'rgba(34, 72, 108, 0.0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, rad * 0.96, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = 'rgba(30, 62, 92, 0.72)';
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = isAtlas ? 2 : 1.4;
      ctx.beginPath();
      ctx.arc(cx, cy, rad * 0.62, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    } else if (info.status === 'fast_lane') {
      const grad = ctx.createRadialGradient(cx, cy, rad * 0.1, cx, cy, rad * 0.9);
      grad.addColorStop(0, 'rgba(232, 146, 36, 0.36)');
      grad.addColorStop(1, 'rgba(232, 146, 36, 0.0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, rad * 0.9, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Highlight active Fast Lane channel directly from Tower #4 -> Red Arch
  const archInfo = state.wind.regions.red_arch;
  if (archInfo.status === 'fast_lane') {
    const x1 = worldToMap(75, w), y1 = worldToMap(-95, h);
    const x2 = worldToMap(-245, w), y2 = worldToMap(120, h);
    ctx.strokeStyle = 'rgba(230, 126, 20, 0.78)';
    ctx.lineWidth = isAtlas ? 16 : 9;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 224, 130, 0.85)';
    ctx.lineWidth = isAtlas ? 4 : 2.5;
    ctx.setLineDash([10, 8]);
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    ctx.setLineDash([]);
  }

  // 2. Authoritative live wind vector arrows sampled from sampleWindAt()
  const grid = isAtlas ? 8 : 6;
  for (let gy = 1; gy < grid; gy++) {
    for (let gx = 1; gx < grid; gx++) {
      const wx = ((gx / grid) * 2 - 1) * WORLD_HALF * 0.88;
      const wz = ((gy / grid) * 2 - 1) * WORLD_HALF * 0.88;
      const sample = sampleWindAt(wx, wz, state.wind);
      const sx = worldToMap(wx, w);
      const sy = worldToMap(wz, h);
      const len = (isAtlas ? 10 : 7) + (sample.kt / 55) * (isAtlas ? 14 : 9);
      const color =
        sample.status === 'fast_lane'
          ? '#a84700'
          : sample.status === 'lee_zone'
            ? '#1d4468'
            : 'rgba(66, 46, 28, 0.62)';
      drawArrow(ctx, sx, sy, sample.nx, sample.nz, len, color, isAtlas ? 2.1 : 1.5);
    }
  }

  // 3. Selected route line (if active)
  if (state.routeTarget) {
    const px = worldToMap(state.player.x, w);
    const py = worldToMap(state.player.z, h);
    const tx = worldToMap(state.routeTarget.x, w);
    const ty = worldToMap(state.routeTarget.z, h);
    ctx.strokeStyle = 'rgba(176, 48, 38, 0.82)';
    ctx.lineWidth = isAtlas ? 2.6 : 1.8;
    ctx.setLineDash([6, 4]);
    ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(tx, ty); ctx.stroke();
    ctx.setLineDash([]);
  }

  // 4. Region wind speed badges (carefully offset so zero label overlap!)
  const badgeOffsets = {
    red_arch: { dx: 0, dy: 46 },
    glass_citadel: { dx: -24, dy: -6 },
    salt_basin: { dx: 0, dy: 46 },
    vane_ridge: { dx: 26, dy: -16 },
  };
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const reg of REGIONS) {
    const info = state.wind.regions[reg.id];
    const off = badgeOffsets[reg.id] ?? { dx: 0, dy: 24 };
    const rx = worldToMap(reg.center.x, w) + (isAtlas ? off.dx : off.dx * 0.48);
    const ry = worldToMap(reg.center.z, h) + (isAtlas ? off.dy : off.dy * 0.48);
    const label = isAtlas
      ? `${reg.shortName.toUpperCase()} · ${info.kt} KT`
      : `${info.kt} KT`;
    ctx.font = isAtlas ? '700 11.5px Georgia, serif' : '700 10px Georgia, serif';
    const tw = ctx.measureText(label).width + 10;
    ctx.fillStyle =
      info.status === 'fast_lane'
        ? 'rgba(182, 82, 12, 0.94)'
        : info.status === 'lee_zone'
          ? 'rgba(30, 62, 92, 0.94)'
          : 'rgba(244, 232, 206, 0.92)';
    roundRect(ctx, rx - tw / 2, ry - 9, tw, 18, 4);
    ctx.fill();
    ctx.fillStyle = info.status === 'steady' ? '#2b1e14' : '#fff8e8';
    ctx.fillText(label, rx, ry + 0.5);
  }

  // 5. Landmarks & interactive brass Wind Towers (explicit non-overlapping offsets)
  const lmOffsets = {
    great_red_arch: { dx: -20, dy: -12 },
    broken_aqueduct: { dx: 0, dy: 14 },
    glass_citadel: { dx: -8, dy: -12 },
    sundial_cairn: { dx: 48, dy: -2 },
    old_ferry_mast: { dx: -38, dy: -12 },
    salt_amphitheater: { dx: 0, dy: -12 },
    whispering_spire: { dx: 0, dy: -12 },
  };
  for (const lm of LANDMARKS) {
    if (lm.kind === 'tower') continue;
    const lx = worldToMap(lm.x, w);
    const ly = worldToMap(lm.z, h);
    ctx.fillStyle = lm.kind === 'kiln' ? '#7b5842' : '#4a3220';
    ctx.beginPath();
    ctx.arc(lx, ly, isAtlas ? 4.5 : 3.2, 0, Math.PI * 2);
    ctx.fill();
    if (isAtlas && lm.mapLabel) {
      const off = lmOffsets[lm.id] ?? { dx: 0, dy: -11 };
      ctx.font = '600 10.5px Georgia, serif';
      ctx.fillStyle = '#2b1e14';
      ctx.fillText(lm.name, lx + off.dx, ly + off.dy);
    }
  }

  for (const tower of TOWERS) {
    const tx = worldToMap(tower.x, w);
    const ty = worldToMap(tower.z, h);
    const activeShift = (state.wind.towerNotches[tower.id] ?? 0) !== 0;
    ctx.fillStyle = activeShift ? '#d97c1e' : '#b8842e';
    ctx.strokeStyle = '#2b1e14';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(tx, ty - (isAtlas ? 8 : 5.5));
    ctx.lineTo(tx + (isAtlas ? 6.5 : 4.5), ty + (isAtlas ? 5 : 3.5));
    ctx.lineTo(tx - (isAtlas ? 6.5 : 4.5), ty + (isAtlas ? 5 : 3.5));
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    if (isAtlas) {
      ctx.font = '700 10.5px Georgia, serif';
      ctx.fillStyle = '#2b1e14';
      ctx.fillText(`T${tower.number}`, tx, ty + 14);
    }
  }

  // 6. Discovered-ONLY unmarked sites (never pre-marked!)
  for (const disc of DISCOVERIES) {
    if (!state.discovery.discoveredIds.includes(disc.id)) continue;
    const dx = worldToMap(disc.x, w);
    const dy = worldToMap(disc.z, h);
    ctx.fillStyle = '#b63b32';
    ctx.strokeStyle = '#fff3d6';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(dx, dy - 6);
    ctx.lineTo(dx + 6, dy);
    ctx.lineTo(dx, dy + 6);
    ctx.lineTo(dx - 6, dy);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    if (isAtlas) {
      ctx.font = '700 10.5px Georgia, serif';
      ctx.fillStyle = '#7e221b';
      ctx.fillText(`★ ${disc.name}`, dx + 26, dy + 17);
    }
  }

  // 7. Player / Skiff position indicator
  const sx = worldToMap(state.skiff.x, w);
  const sy = worldToMap(state.skiff.z, h);
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(Math.atan2(Math.sin(state.skiff.heading), Math.cos(state.skiff.heading)) - Math.PI);
  ctx.fillStyle = '#fff6dc';
  ctx.strokeStyle = '#2b1e14';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, isAtlas ? -9 : -6);
  ctx.lineTo(isAtlas ? 6 : 4.5, isAtlas ? 6 : 4.5);
  ctx.lineTo(0, isAtlas ? 3 : 2);
  ctx.lineTo(isAtlas ? -6 : -4.5, isAtlas ? 6 : 4.5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  if (state.foot.active) {
    const fx = worldToMap(state.foot.x, w);
    const fy = worldToMap(state.foot.z, h);
    ctx.fillStyle = '#b63b32';
    ctx.strokeStyle = '#fff8e8';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(fx, fy, isAtlas ? 5 : 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Compass rose in corner of Atlas
  if (isAtlas) {
    ctx.strokeStyle = 'rgba(43, 30, 20, 0.55)';
    ctx.lineWidth = 1.4;
    const rx = w - 38;
    const ry = 38;
    ctx.beginPath(); ctx.arc(rx, ry, 20, 0, Math.PI * 2); ctx.stroke();
    ctx.font = '700 11px Georgia, serif';
    ctx.fillStyle = '#2b1e14';
    ctx.fillText('N', rx, ry - 12);
    ctx.fillText('S', rx, ry + 13);
    ctx.fillText('E', rx + 12, ry + 0.5);
    ctx.fillText('W', rx - 12, ry + 0.5);
  }
}

function worldToMap(coord, size) {
  return ((coord + WORLD_HALF) / (WORLD_HALF * 2)) * size;
}

function drawArrow(ctx, x, y, nx, nz, len, color, width) {
  const ex = x + nx * len;
  const ey = y + nz * len;
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(x - nx * (len * 0.35), y - nz * (len * 0.35));
  ctx.lineTo(ex, ey);
  ctx.stroke();
  const ang = Math.atan2(nz, nx);
  const head = 4.5;
  ctx.beginPath();
  ctx.moveTo(ex, ey);
  ctx.lineTo(ex - Math.cos(ang - 0.55) * head, ey - Math.sin(ang - 0.55) * head);
  ctx.lineTo(ex - Math.cos(ang + 0.55) * head, ey - Math.sin(ang + 0.55) * head);
  ctx.closePath();
  ctx.fill();
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function hexToRgb(hex) {
  const v = parseInt(hex.replace('#', ''), 16);
  return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
}
