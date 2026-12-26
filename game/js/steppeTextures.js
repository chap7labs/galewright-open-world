// GALEWRIGHT — Procedural sunset steppe textures, sandstone strata, crystalline salt mirror, and sails.

import * as THREE from '../vendor/three.module.min.js';

function makeTex(w, h, drawFn, rx = 1, ry = 1) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  drawFn(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function createSteppeTextures() {
  const terrainGrain = makeTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#efe5d6'; ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 6) {
      ctx.fillStyle = Math.sin(y * 0.14) > 0 ? 'rgba(255,232,198,0.08)' : 'rgba(130,68,36,0.06)';
      ctx.fillRect(0, y, w, 4);
    }
    for (let i = 0; i < 650; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,240,212,0.07)' : 'rgba(116,58,30,0.05)';
      ctx.fillRect((i * 83 + (i % 11) * 17) % w, (i * 47 + (i % 7) * 23) % h, 12 + (i % 14), 1.5);
    }
  }, 14, 14);

  const sandstone = makeTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#bd5834'; ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 12) {
      const s = Math.sin(y * 0.09) * 16 + Math.cos(y * 0.23) * 8;
      ctx.fillStyle = `rgb(${194 + s},${92 + s * 0.6},${54 + s * 0.38})`; ctx.fillRect(0, y, w, 12);
      ctx.fillStyle = 'rgba(64,22,14,0.22)'; ctx.fillRect(0, y + 10, w, 2);
    }
  }, 2, 2);

  const saltMirror = makeTex(256, 256, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#c8dceb'); g.addColorStop(0.5, '#dbe6ee'); g.addColorStop(1, '#b9d0e4');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(255,242,222,0.34)'; ctx.lineWidth = 0.9;
    const pts = Array.from({ length: 28 }, (_, i) => [(i * 97 + 19) % w, (i * 61 + 37) % h]);
    for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) {
      if (Math.hypot(pts[i][0] - pts[j][0], pts[i][1] - pts[j][1]) < 66) {
        ctx.beginPath(); ctx.moveTo(pts[i][0], pts[i][1]); ctx.lineTo(pts[j][0], pts[j][1]); ctx.stroke();
      }
    }
    for (let i = 0; i < 180; i++) {
      ctx.fillStyle = i % 3 === 0 ? 'rgba(255,206,134,0.22)' : 'rgba(255,255,255,0.20)';
      ctx.fillRect((i * 73) % w, (i * 43) % h, 4 + (i % 9), 1.2);
    }
  }, 8, 8);

  const sailcloth = makeTex(256, 256, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#ffe8a8'); g.addColorStop(0.5, '#f29a2e'); g.addColorStop(1, '#c73e24');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(255,246,224,0.38)'; for (let y = 0; y < h; y += 26) ctx.fillRect(0, y, w, 3);
    ctx.strokeStyle = 'rgba(72,24,12,0.65)'; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.arc(w * 0.36, h * 0.62, 34, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(w * 0.36, h * 0.32); ctx.lineTo(w * 0.36, h * 0.90); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(w * 0.14, h * 0.62); ctx.lineTo(w * 0.58, h * 0.62); ctx.stroke();
  });

  const rivalSail = makeTex(256, 256, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#a3242b'); g.addColorStop(0.55, '#591622'); g.addColorStop(1, '#1f121b');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(230,88,76,0.42)'; for (let y = 0; y < h; y += 34) ctx.fillRect(0, y, w, 5);
    ctx.strokeStyle = 'rgba(255,194,150,0.65)'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(w * 0.18, h * 0.42); ctx.lineTo(w * 0.38, h * 0.78); ctx.lineTo(w * 0.58, h * 0.42); ctx.stroke();
  });

  const jibCloth = makeTex(128, 128, (ctx, w, h) => {
    ctx.fillStyle = '#fbf0d4'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#c44226'; ctx.fillRect(0, h - 18, w, 10);
  });

  const woodPlank = makeTex(256, 128, (ctx, w, h) => {
    ctx.fillStyle = '#734222'; ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 16) {
      const sh = (y / 16) % 2 === 0 ? 10 : -8;
      ctx.fillStyle = `rgb(${118 + sh},${66 + sh * 0.6},${34 + sh * 0.4})`; ctx.fillRect(0, y, w, 15);
      ctx.fillStyle = 'rgba(38,18,10,0.46)'; ctx.fillRect(0, y + 15, w, 1);
    }
  }, 2, 1);

  return { terrainGrain, sandstone, saltMirror, sailcloth, rivalSail, jibCloth, woodPlank };
}
