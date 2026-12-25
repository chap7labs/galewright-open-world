// GALEWRIGHT — Procedural canvas textures for warm illustrated steppe materiality.

import * as THREE from '../vendor/three.module.min.js';

function makeTex(w, h, drawFn, rx = 1, ry = 1) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  drawFn(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function createSteppeTextures() {
  // Soft painterly terrain grain (zero horizontal scanlines)
  const terrainGrain = makeTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#eee9dc';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 1500; i++) {
      const x = (i * 97 + (i % 13) * 19) % w;
      const y = (i * 53 + (i % 7) * 29) % h;
      const r = 1.6 + (i % 4) * 1.5;
      ctx.fillStyle = i % 3 === 0 ? 'rgba(138, 98, 52, 0.065)' : i % 3 === 1 ? 'rgba(255, 250, 236, 0.10)' : 'rgba(96, 72, 42, 0.04)';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }, 12, 12);

  // Layered terracotta sandstone strata for canyon walls, arch, and mesas
  const sandstone = makeTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#c56a41';
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 14) {
      const s = Math.sin(y * 0.085) * 14 + Math.cos(y * 0.19) * 7;
      ctx.fillStyle = `rgb(${198 + s}, ${108 + s * 0.65}, ${66 + s * 0.42})`;
      ctx.fillRect(0, y, w, 14);
      ctx.fillStyle = 'rgba(78, 34, 18, 0.13)';
      ctx.fillRect(0, y + 12, w, 2);
    }
    for (let i = 0; i < 360; i++) {
      ctx.fillStyle = 'rgba(255, 224, 185, 0.08)';
      ctx.fillRect((i * 41) % w, (i * 71) % h, 10 + (i % 12), 2);
    }
  }, 2, 2);

  // Hexagonal salt crust shimmer texture for sunken Salt Basin
  const saltCrust = makeTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#eef6f8';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(130, 168, 192, 0.36)';
    ctx.lineWidth = 1.6;
    const rad = 22;
    const stepX = rad * 1.5;
    const stepY = rad * Math.sqrt(3);
    for (let row = -1; row < h / stepY + 2; row++) {
      for (let col = -1; col < w / stepX + 2; col++) {
        const cx = col * stepX;
        const cy = row * stepY + (col % 2 === 0 ? 0 : stepY * 0.5);
        ctx.beginPath();
        for (let k = 0; k < 6; k++) {
          const a = (k * Math.PI) / 3;
          const px = cx + Math.cos(a) * rad;
          const py = cy + Math.sin(a) * rad;
          if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.stroke();
      }
    }
  }, 10, 10);

  // Woven amber-crimson sailcloth with sun-compass emblem
  const sailcloth = makeTex(256, 256, (ctx, w, h) => {
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#fae29f');
    grad.addColorStop(0.5, '#ea9a32');
    grad.addColorStop(1, '#c3442b');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(255, 246, 224, 0.34)';
    for (let y = 0; y < h; y += 26) ctx.fillRect(0, y, w, 3);
    ctx.fillStyle = 'rgba(110, 42, 18, 0.12)';
    for (let x = 0; x < w; x += 26) ctx.fillRect(x, 0, 2, h);
    ctx.strokeStyle = 'rgba(78, 30, 14, 0.62)';
    ctx.lineWidth = 7;
    ctx.beginPath(); ctx.arc(w * 0.36, h * 0.62, 34, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(w * 0.36, h * 0.32); ctx.lineTo(w * 0.36, h * 0.90); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(w * 0.14, h * 0.62); ctx.lineTo(w * 0.58, h * 0.62); ctx.stroke();
  });

  // Cream jib canvas with crisp crimson edge stripe
  const jibCloth = makeTex(128, 128, (ctx, w, h) => {
    ctx.fillStyle = '#f8eed2';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#c4462c';
    ctx.fillRect(0, h - 18, w, 10);
    ctx.strokeStyle = 'rgba(120, 82, 42, 0.22)';
    ctx.lineWidth = 2;
    for (let y = 16; y < h; y += 20) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
    }
  });

  // Clinker-planked cedar wood for sculpted skiff hull
  const woodPlank = makeTex(256, 128, (ctx, w, h) => {
    ctx.fillStyle = '#7b4c28';
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 16) {
      const sh = (y / 16) % 2 === 0 ? 10 : -8;
      ctx.fillStyle = `rgb(${122 + sh}, ${75 + sh * 0.6}, ${39 + sh * 0.4})`;
      ctx.fillRect(0, y, w, 15);
      ctx.fillStyle = 'rgba(42, 22, 10, 0.45)';
      ctx.fillRect(0, y + 15, w, 1);
    }
  }, 2, 1);

  return { terrainGrain, sandstone, saltCrust, sailcloth, jibCloth, woodPlank };
}
