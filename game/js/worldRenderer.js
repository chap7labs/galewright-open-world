// GALEWRIGHT — Warm illustrated Three.js steppe world, landmarks, wind ribbons, skiff, and explorer.

import * as THREE from '../vendor/three.module.min.js';
import { WORLD_HALF, TOWERS, DISCOVERIES, getTerrainHeight, getRegionAt, getLandmarkById } from './worldData.js';
import { getWindRibbonPaths, sampleWindAt } from './windField.js';

function makeCanvasTex(w, h, drawFn, repeatX = 1, repeatY = 1) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  drawFn(c.getContext('2d'), w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createTextures() {
  const grain = makeCanvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#ece6d8';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 1600; i++) {
      const x = (i * 97 + (i % 13) * 19) % w;
      const y = (i * 53 + (i % 7) * 29) % h;
      const r = 1.5 + (i % 4) * 1.4;
      ctx.fillStyle = i % 3 === 0 ? 'rgba(148, 108, 58, 0.06)' : i % 3 === 1 ? 'rgba(255, 249, 232, 0.09)' : 'rgba(118, 86, 48, 0.045)';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }, 10, 10);

  const sandstone = makeCanvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#c86f47';
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 16) {
      const shade = Math.sin(y * 0.09) * 12 + Math.cos(y * 0.21) * 6;
      ctx.fillStyle = `rgb(${200 + shade}, ${112 + shade * 0.7}, ${72 + shade * 0.5})`;
      ctx.fillRect(0, y, w, 16);
      ctx.fillStyle = 'rgba(92, 42, 24, 0.11)';
      ctx.fillRect(0, y + 14, w, 2);
    }
  }, 2, 2);

  const sailcloth = makeCanvasTex(256, 256, (ctx, w, h) => {
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#f7dc96');
    grad.addColorStop(0.55, '#e89b38');
    grad.addColorStop(1, '#c5492d');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(255, 246, 222, 0.38)';
    for (let y = 0; y < h; y += 32) ctx.fillRect(0, y, w, 4);
    ctx.strokeStyle = 'rgba(84, 34, 16, 0.52)';
    ctx.lineWidth = 7;
    ctx.beginPath(); ctx.arc(w * 0.34, h * 0.62, 34, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(w * 0.34, h * 0.36); ctx.lineTo(w * 0.34, h * 0.88); ctx.stroke();
  }, 1, 1);

  return { grain, sandstone, sailcloth };
}

export function buildSteppeWorld(container) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(container.clientWidth || 1280, container.clientHeight || 800);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#cce4ef');
  scene.fog = new THREE.FogExp2('#e4d9c3', 0.00092);

  const camera = new THREE.PerspectiveCamera(56, (container.clientWidth || 1280) / (container.clientHeight || 800), 0.5, 2200);
  const tex = createTextures();

  // Bright illustrated golden-afternoon lighting (zero dark muddy shadows!)
  const hemi = new THREE.HemisphereLight('#a9ddf7', '#d8a567', 0.92);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight('#fff2cc', 2.05);
  sun.position.set(220, 290, 140);
  sun.castShadow = true;
  sun.shadow.mapSize.width = 2048;
  sun.shadow.mapSize.height = 2048;
  sun.shadow.camera.near = 20;
  sun.shadow.camera.far = 950;
  const sc = 360;
  sun.shadow.camera.left = -sc; sun.shadow.camera.right = sc;
  sun.shadow.camera.top = sc; sun.shadow.camera.bottom = -sc;
  sun.shadow.bias = -0.0006;
  scene.add(sun);

  const rimFill = new THREE.DirectionalLight('#8ecae6', 0.55);
  rimFill.position.set(-240, 110, -220);
  scene.add(rimFill);

  // Gradient sunlit steppe sky dome
  const skyGeo = new THREE.SphereGeometry(1450, 32, 20);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      topColor: { value: new THREE.Color('#4a8fc4') },
      midColor: { value: new THREE.Color('#a8d4e8') },
      horizonColor: { value: new THREE.Color('#f4dbb2') },
    },
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }`,
    fragmentShader: `
      uniform vec3 topColor; uniform vec3 midColor; uniform vec3 horizonColor;
      varying vec3 vWorldPos;
      void main() {
        float h = normalize(vWorldPos).y;
        vec3 col = mix(horizonColor, midColor, smoothstep(0.0, 0.28, max(0.0, h)));
        col = mix(col, topColor, smoothstep(0.24, 0.85, max(0.0, h)));
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
  scene.add(new THREE.Mesh(skyGeo, skyMat));

  // Visible warm sun disk
  const sunDisk = new THREE.Mesh(
    new THREE.CircleGeometry(62, 28),
    new THREE.MeshBasicMaterial({ color: '#fff6d6', fog: false })
  );
  sunDisk.position.set(520, 460, -760);
  sunDisk.lookAt(0, 0, 0);
  scene.add(sunDisk);

  // Displaced vertex-colored terrain (dynamically reflects Salt Basin Lee Zone!)
  const terrainGeo = new THREE.PlaneGeometry(WORLD_HALF * 2, WORLD_HALF * 2, 136, 136);
  terrainGeo.rotateX(-Math.PI / 2);
  const posAttr = terrainGeo.attributes.position;
  const colArr = new Float32Array(posAttr.count * 3);
  const baseTerrainCols = new Float32Array(posAttr.count * 3);
  const saltWeights = new Float32Array(posAttr.count);
  const archWeights = new Float32Array(posAttr.count);

  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const z = posAttr.getZ(i);
    const y = getTerrainHeight(x, z);
    posAttr.setY(i, y);

    const reg = getRegionAt(x, z);
    const c = new THREE.Color(reg.tintHex);
    const dSalt = Math.hypot(x - 235, z - 155);
    const saltW = Math.max(0, Math.min(1, 1 - (dSalt - 80) / 170));
    saltWeights[i] = saltW;

    const dArch = Math.hypot(x + 245, z - 120);
    archWeights[i] = Math.max(0, Math.min(1, 1 - (dArch - 60) / 180));

    // Blend golden grass, terracotta canyon, ivory salt, and highland ochre smoothly
    const cGrass = new THREE.Color('#d8b154');
    const cSand = new THREE.Color('#cf7345');
    const cSalt = new THREE.Color('#ece7da');
    const cHigh = new THREE.Color('#9e8855');

    const wHigh = Math.max(0, Math.min(1, (y - 10) / 16));
    const mix = cGrass.clone()
      .lerp(cSand, archWeights[i] * 0.85)
      .lerp(cHigh, wHigh * 0.72)
      .lerp(cSalt, saltW * 0.94);

    if (y > 26) mix.lerp(new THREE.Color('#9e4e34'), Math.min(0.65, (y - 26) / 30));
    baseTerrainCols[i * 3] = mix.r;
    baseTerrainCols[i * 3 + 1] = mix.g;
    baseTerrainCols[i * 3 + 2] = mix.b;
    colArr[i * 3] = mix.r;
    colArr[i * 3 + 1] = mix.g;
    colArr[i * 3 + 2] = mix.b;
    void c;
  }
  terrainGeo.setAttribute('color', new THREE.BufferAttribute(colArr, 3));
  terrainGeo.computeVertexNormals();

  const terrainMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    map: tex.grain,
    roughness: 0.92,
    metalness: 0.02,
  });
  const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
  terrainMesh.receiveShadow = true;
  scene.add(terrainMesh);

  // Subtle cobalt-slate calm basin fog/shimmer plane over the Salt Flats (visible only under Lee Zone!)
  const leeBasinPlane = new THREE.Mesh(
    new THREE.CircleGeometry(215, 48),
    new THREE.MeshBasicMaterial({ color: '#2b557b', transparent: true, opacity: 0.34, depthWrite: false })
  );
  leeBasinPlane.rotation.x = -Math.PI / 2;
  leeBasinPlane.position.set(235, 2.2, 155);
  scene.add(leeBasinPlane);

  // Build distant warm silhouette mesa ring
  buildHorizonMesas(scene, tex.sandstone);

  // Build instanced wind-bending golden grass tufts
  const grass = buildSteppeGrass(scene);

  // Build Highland pine silhouettes
  buildHighlandPines(scene);

  // Build all 12 authored landmarks + 4 interactive Wind Towers
  const towerVisuals = renderLandmarks(scene, tex);

  // Build environmental clue telegraphs for all 12 unmarked discoveries (smoke, red streamers, birds)
  const clueVisuals = buildDiscoveryClues(scene);

  // Build dynamic wind stream ribbons container
  const ribbonGroup = new THREE.Group();
  scene.add(ribbonGroup);

  // Build Hero Land-Skiff & Visible Explorer Character
  const skiffObj = buildSkiffModel(scene, tex.sailcloth);
  const footObj = buildExplorerModel(scene);

  // Wake dust particles pool
  const dustPool = [];
  const dustGeo = new THREE.SphereGeometry(0.95, 7, 7);
  for (let i = 0; i < 28; i++) {
    const m = new THREE.Mesh(
      dustGeo,
      new THREE.MeshBasicMaterial({ color: '#edd4a2', transparent: true, opacity: 0 })
    );
    m.visible = false;
    scene.add(m);
    dustPool.push({ mesh: m, life: 0, vx: 0, vy: 0, vz: 0 });
  }
  let dustIdx = 0;

  function updateTerrainLeeTint(windState) {
    const saltLee = windState.regions.salt_basin.status === 'lee_zone';
    const archFast = windState.regions.red_arch.status === 'fast_lane';
    leeBasinPlane.visible = saltLee;
    leeBasinPlane.material.opacity = saltLee ? 0.36 : 0.0;

    const attr = terrainGeo.attributes.color;
    const cLee = new THREE.Color('#396285');
    const cFast = new THREE.Color('#e99d3b');
    for (let i = 0; i < attr.count; i++) {
      let r = baseTerrainCols[i * 3];
      let g = baseTerrainCols[i * 3 + 1];
      let b = baseTerrainCols[i * 3 + 2];
      const sw = saltWeights[i];
      if (saltLee && sw > 0.05) {
        const k = sw * 0.52;
        r = r * (1 - k) + cLee.r * k;
        g = g * (1 - k) + cLee.g * k;
        b = b * (1 - k) + cLee.b * k;
      }
      const aw = archWeights[i];
      if (archFast && aw > 0.08) {
        const k = aw * 0.14;
        r = r * (1 - k) + cFast.r * k;
        g = g * (1 - k) + cFast.g * k;
        b = b * (1 - k) + cFast.b * k;
      }
      attr.setXYZ(i, r, g, b);
    }
    attr.needsUpdate = true;
  }

  let lastRibbonSignature = '';
  let ribbonMeshes = [];

  function renderWindStreams(windState, time) {
    const sig = Object.values(windState.regions).map((r) => `${r.id}:${r.kt}:${r.dirDeg}`).join('|');
    if (sig !== lastRibbonSignature) {
      lastRibbonSignature = sig;
      while (ribbonGroup.children.length > 0) ribbonGroup.remove(ribbonGroup.children[0]);
      ribbonMeshes = [];

      const paths = getWindRibbonPaths(windState, 18);
      for (const p of paths) {
        if (p.points.length < 3) continue;
        const vecs = p.points.map((pt, idx) => {
          const base = getTerrainHeight(pt.x, pt.z);
          const wave = Math.sin(idx * 0.55 + p.id) * (p.status === 'fast_lane' ? 1.3 : 0.7);
          return new THREE.Vector3(pt.x, base + (p.status === 'fast_lane' ? 3.8 : 3.2) + wave, pt.z);
        });
        const curve = new THREE.CatmullRomCurve3(vecs);
        const radius = p.status === 'fast_lane' ? 0.36 : p.status === 'lee_zone' ? 0.22 : 0.20;
        const tubeGeo = new THREE.TubeGeometry(curve, 26, radius, 5, false);
        const color =
          p.status === 'fast_lane' ? '#ffb838' : p.status === 'lee_zone' ? '#5889b4' : '#f7ead0';
        const opacity = p.status === 'fast_lane' ? 0.68 : p.status === 'lee_zone' ? 0.28 : 0.26;
        const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false });
        const mesh = new THREE.Mesh(tubeGeo, mat);
        ribbonGroup.add(mesh);
        ribbonMeshes.push({ mesh, status: p.status, phase: p.id * 0.9, baseOp: opacity });
      }
      updateTerrainLeeTint(windState);
    }

    for (const r of ribbonMeshes) {
      const speed = r.status === 'fast_lane' ? 3.8 : r.status === 'lee_zone' ? 0.6 : 1.6;
      const pulse = 0.76 + 0.24 * Math.sin(time * speed + r.phase);
      r.mesh.material.opacity = r.baseOp * pulse;
      r.mesh.position.y = Math.sin(time * 1.4 + r.phase) * 0.6;
    }
  }

  function spawnDust(x, y, z, vx, vz, scale = 1.0) {
    const p = dustPool[dustIdx % dustPool.length];
    dustIdx++;
    p.mesh.visible = true;
    p.mesh.position.set(x, y + 0.6, z);
    p.mesh.scale.setScalar(scale);
    p.vx = vx;
    p.vy = 1.4 + (dustIdx % 3) * 0.4;
    p.vz = vz;
    p.life = 1.0;
  }

  function updateWorld(state, time, dt) {
    renderWindStreams(state.wind, time);

    // Update interactive wind towers
    for (const t of TOWERS) {
      const v = towerVisuals[t.id];
      const ts = state.towers[t.id];
      if (!v || !ts) continue;
      v.vanePivot.rotation.y = -ts.currentAngleRad + Math.PI * 0.5;
      v.wheel.rotation.z = ts.wheelSpinRad + Math.sin(time * 2) * 0.02;
      const regKt = state.wind.regions[t.region].kt;
      v.rotor.rotation.z += dt * (0.4 + regKt * 0.075);
      v.pennant.rotation.y = -ts.currentAngleRad + Math.sin(time * 4.5 + t.number) * 0.14;
      v.beaconRing.material.opacity = 0.28 + ts.pulse * 0.55;
      v.beaconRing.material.color.set(ts.notch !== 0 ? '#ffab2e' : '#f2d9a0');
    }

    // Update bending steppe grass based on live sampleWindAt
    const dummy = new THREE.Object3D();
    for (let i = 0; i < grass.count; i++) {
      const g = grass.items[i];
      const w = sampleWindAt(g.x, g.z, state.wind);
      const sway = Math.sin(time * (1.8 + w.kt * 0.09) + g.phase) * (0.08 + w.kt * 0.008);
      dummy.position.set(g.x, g.y, g.z);
      dummy.rotation.set(w.nz * (0.28 + sway), g.rotY, -w.nx * (0.28 + sway));
      dummy.scale.set(1, g.scaleY, 1);
      dummy.updateMatrix();
      grass.mesh.setMatrixAt(i, dummy.matrix);
    }
    grass.mesh.instanceMatrix.needsUpdate = true;

    // Update discovery clues (rising smoke plumes, fluttering red streamers, circling birds)
    for (const c of clueVisuals) {
      const discovered = state.discovery.discoveredIds.includes(c.id);
      if (c.smokePuffs) {
        c.smokePuffs.forEach((p, idx) => {
          const cycle = (time * 0.32 + idx / c.smokePuffs.length) % 1;
          const drift = discovered ? 0.45 : 1.0;
          p.position.set(
            Math.sin(time * 0.9 + idx) * 2.2 - cycle * 14 * drift,
            4 + cycle * 42,
            cycle * 9 * drift
          );
          p.scale.setScalar(1.1 + cycle * 3.8);
          p.material.opacity = (discovered ? 0.22 : 0.62) * (1 - cycle * 0.88);
        });
      }
      if (c.streamers) {
        c.streamers.forEach((st, idx) => {
          st.rotation.z = Math.sin(time * 5.2 + idx * 1.4) * 0.32;
          st.rotation.y = Math.cos(time * 2.4 + idx) * 0.25;
        });
      }
      if (c.birds) {
        c.birds.forEach((b, idx) => {
          const ang = time * 0.85 + idx * ((Math.PI * 2) / c.birds.length);
          const rad = 11 + (idx % 2) * 5;
          b.position.set(Math.cos(ang) * rad, 18 + Math.sin(time * 2 + idx) * 1.5, Math.sin(ang) * rad);
          b.rotation.y = -ang;
        });
      }
      if (c.glowRing) {
        c.glowRing.visible = !discovered || c.id === state.discovery.lastToast?.id;
        c.glowRing.scale.setScalar(1 + Math.sin(time * 2.2) * 0.06);
      }
    }

    // Update Hero Land-Skiff transform & sail billowing
    skiffObj.root.position.set(state.skiff.x, state.skiff.y + 0.52, state.skiff.z);
    skiffObj.root.rotation.order = 'YXZ';
    skiffObj.root.rotation.y = state.skiff.heading;
    skiffObj.root.rotation.x = state.skiff.pitchRad;
    skiffObj.root.rotation.z = state.skiff.heelRad;
    skiffObj.sailPivot.rotation.y = state.skiff.sailTrimRad;
    skiffObj.sailMesh.scale.z = 0.6 + state.skiff.sailBillow * 0.75;
    skiffObj.tellFlag.rotation.y = -(state.skiff.localWindDirRad - state.skiff.heading) + Math.sin(time * 7) * 0.14;
    skiffObj.seatedRider.visible = !state.foot.active;
    skiffObj.anchorPin.visible = state.skiff.anchored;

    // Wake dust trail
    if (state.skiff.speed > 5 && Math.floor(time * 18) !== Math.floor((time - dt) * 18)) {
      const bx = state.skiff.x - Math.sin(state.skiff.heading) * 5.2;
      const bz = state.skiff.z - Math.cos(state.skiff.heading) * 5.2;
      spawnDust(bx, state.skiff.y, bz, -state.skiff.vx * 0.08, -state.skiff.vz * 0.08, 0.9 + state.skiff.speed * 0.03);
    }

    // Update Explorer Character on foot
    footObj.root.visible = state.foot.active;
    if (state.foot.active) {
      footObj.root.position.set(state.foot.x, state.foot.y, state.foot.z);
      footObj.root.rotation.y = state.foot.heading;
      const swing = Math.sin(state.foot.walkCycle) * (state.foot.speed > 1 ? 0.55 : 0);
      footObj.legL.rotation.x = swing;
      footObj.legR.rotation.x = -swing;
      const pushPose = state.foot.pushAnim > 0.05 ? -1.05 : -swing * 0.7;
      footObj.armL.rotation.x = pushPose;
      footObj.armR.rotation.x = state.foot.pushAnim > 0.05 ? -1.05 : swing * 0.7;
      const wHere = sampleWindAt(state.foot.x, state.foot.z, state.wind);
      footObj.scarf.rotation.x = -0.15;
      footObj.scarf.rotation.y = -(wHere.dirRad - state.foot.heading) * 0.2 + Math.sin(time * 6.5) * 0.16;
      footObj.scarf.rotation.z = Math.sin(time * 5.2) * 0.12;
    }

    // Update dust particles
    for (const p of dustPool) {
      if (p.life <= 0) continue;
      p.life -= dt * 1.1;
      if (p.life <= 0) {
        p.mesh.visible = false;
      } else {
        p.mesh.position.x += p.vx * dt;
        p.mesh.position.y += p.vy * dt;
        p.mesh.position.z += p.vz * dt;
        p.mesh.scale.multiplyScalar(1 + dt * 1.4);
        p.mesh.material.opacity = p.life * 0.45;
      }
    }
  }

  function resize() {
    const w = container.clientWidth || 1280;
    const h = container.clientHeight || 800;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  }

  function render() {
    renderer.render(scene, camera);
  }

  return { scene, camera, renderer, updateWorld, render, resize, renderWindStreams };
}

function buildHorizonMesas(scene, sandstoneTex) {
  const matA = new THREE.MeshStandardMaterial({ map: sandstoneTex, color: '#cf8e69', roughness: 0.96 });
  const matB = new THREE.MeshStandardMaterial({ color: '#c48d68', roughness: 0.98 });
  for (let i = 0; i < 16; i++) {
    const ang = (i / 16) * Math.PI * 2 + 0.15;
    const dist = WORLD_HALF + 135 + (i % 3) * 70;
    const h = 48 + (i % 3) * 26;
    const r = 95 + (i % 4) * 35;
    const group = new THREE.Group();
    const base = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.68, r * 1.18, h * 0.65, 9), matB);
    base.position.y = h * 0.18;
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.48, r * 0.64, h * 0.52, 8), matA);
    cap.position.y = h * 0.64;
    group.add(base, cap);
    group.position.set(Math.cos(ang) * dist, -12, Math.sin(ang) * dist);
    group.rotation.y = ang * 1.9;
    scene.add(group);
  }
}

function buildSteppeGrass(scene) {
  const geo = new THREE.ConeGeometry(0.65, 3.0, 3);
  geo.translate(0, 1.5, 0);
  const mat = new THREE.MeshStandardMaterial({ color: '#e2b642', roughness: 0.92 });
  const items = [];
  for (let i = 0; i < 920; i++) {
    const ang = i * 2.39996;
    const rad = 18 + Math.sqrt(i / 920) * 440;
    const x = Math.cos(ang) * rad - 35;
    const z = Math.sin(ang) * rad - 10;
    const reg = getRegionAt(x, z);
    if (reg.id === 'salt_basin') continue;
    items.push({ x, y: getTerrainHeight(x, z) - 0.15, z, rotY: ang, phase: i * 0.37, scaleY: 0.72 + (i % 5) * 0.25 });
  }
  const mesh = new THREE.InstancedMesh(geo, mat, items.length);
  scene.add(mesh);
  return { mesh, items, count: items.length };
}

function buildHighlandPines(scene) {
  const trunkMat = new THREE.MeshStandardMaterial({ color: '#5c3c24', roughness: 0.95 });
  const crownMat = new THREE.MeshStandardMaterial({ color: '#39553b', roughness: 0.9 });
  for (let i = 0; i < 36; i++) {
    const ang = i * 2.1;
    const rad = 28 + (i % 9) * 20;
    const x = 185 + Math.cos(ang) * rad;
    const z = -205 + Math.sin(ang) * rad;
    if (Math.hypot(x - 75, z + 95) < 42) continue;
    const y = getTerrainHeight(x, z);
    const g = new THREE.Group();
    g.position.set(x, y, z);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.75, 6.5, 6), trunkMat);
    trunk.position.y = 3.2;
    g.add(trunk);
    for (let k = 0; k < 3; k++) {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(4.2 - k * 1.1, 6.5 - k * 1.0, 6), crownMat);
      cone.position.set(k * 0.35, 6.2 + k * 3.4, -k * 0.2);
      cone.castShadow = true;
      g.add(cone);
    }
    scene.add(g);
  }
}

function renderLandmarks(scene, tex) {
  const brassMat = new THREE.MeshStandardMaterial({ color: '#c48d33', metalness: 0.62, roughness: 0.36 });
  const darkBrass = new THREE.MeshStandardMaterial({ color: '#6b4719', metalness: 0.55, roughness: 0.45 });
  const stoneMat = new THREE.MeshStandardMaterial({ map: tex.sandstone, roughness: 0.92 });
  const saltMat = new THREE.MeshStandardMaterial({ color: '#f3eee2', roughness: 0.75 });
  const glassMat = new THREE.MeshStandardMaterial({ color: '#78c6d8', emissive: '#286478', emissiveIntensity: 0.25, metalness: 0.4, roughness: 0.16 });
  const redCloth = new THREE.MeshStandardMaterial({ color: '#c43a2e', side: THREE.DoubleSide, roughness: 0.75 });

  // 1. GREAT RED ARCH — colossal terracotta sandstone span you can sail straight through
  const archLm = getLandmarkById('great_red_arch');
  const archG = new THREE.Group();
  archG.position.set(archLm.x, getTerrainHeight(archLm.x, archLm.z) - 2, archLm.z);
  archG.rotation.y = -0.72;
  const span = new THREE.Mesh(new THREE.TorusGeometry(42, 11, 10, 28, Math.PI), stoneMat);
  span.position.y = 14;
  span.scale.set(1.1, 1.28, 0.85);
  span.castShadow = true; span.receiveShadow = true;
  archG.add(span);
  for (const sx of [-46, 46]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(10, 18, 36, 7), stoneMat);
    leg.position.set(sx, 14, 0);
    leg.castShadow = true;
    archG.add(leg);
  }
  scene.add(archG);

  // 2. GLASS CITADEL — towering sunlit observatory spires
  const citLm = getLandmarkById('glass_citadel');
  const citG = new THREE.Group();
  citG.position.set(citLm.x, getTerrainHeight(citLm.x, citLm.z) - 1, citLm.z);
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(24, 34, 14, 8), saltMat);
  plinth.position.y = 7; citG.add(plinth);
  const spireSpecs = [[0, 0, 82, 8], [-14, 8, 52, 5.5], [14, -6, 62, 6], [6, 15, 40, 4.5]];
  for (const [ox, oz, h, r] of spireSpecs) {
    const sp = new THREE.Mesh(new THREE.ConeGeometry(r, h, 6), glassMat);
    sp.position.set(ox, 12 + h * 0.5, oz);
    sp.castShadow = true; citG.add(sp);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r * 0.9, 0.8, 6, 18), brassMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(ox, 16 + h * 0.35, oz);
    citG.add(ring);
  }
  scene.add(citG);

  // 3. SALT AMPHITHEATER — stepped ivory bowl with brass resonator fins
  const ampLm = getLandmarkById('salt_amphitheater');
  const ampG = new THREE.Group();
  ampG.position.set(ampLm.x, getTerrainHeight(ampLm.x, ampLm.z), ampLm.z);
  for (let k = 0; k < 3; k++) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(30 - k * 8, 2.6, 8, 32), saltMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 2.5 + k * 2.2;
    ampG.add(ring);
  }
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2;
    const fin = new THREE.Mesh(new THREE.BoxGeometry(1.6, 18, 6), brassMat);
    fin.position.set(Math.cos(a) * 32, 9, Math.sin(a) * 32);
    fin.rotation.y = -a;
    fin.castShadow = true;
    ampG.add(fin);
  }
  scene.add(ampG);

  // 4. BROKEN AQUEDUCT
  const aqLm = getLandmarkById('broken_aqueduct');
  const aqG = new THREE.Group();
  aqG.position.set(aqLm.x, getTerrainHeight(aqLm.x, aqLm.z), aqLm.z);
  aqG.rotation.y = -0.35;
  for (let k = -2; k <= 2; k++) {
    if (k === 1) continue;
    const pier = new THREE.Mesh(new THREE.BoxGeometry(6, 26, 7), stoneMat);
    pier.position.set(k * 16, 13, 0);
    pier.castShadow = true; aqG.add(pier);
  }
  const deck = new THREE.Mesh(new THREE.BoxGeometry(74, 4, 8), stoneMat);
  deck.position.set(-4, 26, 0);
  aqG.add(deck);
  scene.add(aqG);

  // 5. SUN-DIAL CAIRN
  const sdLm = getLandmarkById('sundial_cairn');
  const sdG = new THREE.Group();
  sdG.position.set(sdLm.x, getTerrainHeight(sdLm.x, sdLm.z), sdLm.z);
  const dial = new THREE.Mesh(new THREE.CylinderGeometry(14, 16, 2.5, 16), saltMat);
  sdG.add(dial);
  const gnomon = new THREE.Mesh(new THREE.BoxGeometry(1.8, 28, 8), brassMat);
  gnomon.position.set(0, 12, 0); gnomon.rotation.z = -0.38;
  gnomon.castShadow = true; sdG.add(gnomon);
  scene.add(sdG);

  // 6. OLD FERRY MAST
  const mLm = getLandmarkById('old_ferry_mast');
  const mG = new THREE.Group();
  mG.position.set(mLm.x, getTerrainHeight(mLm.x, mLm.z), mLm.z);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.5, 42, 8), darkBrass);
  pole.position.y = 19; pole.rotation.z = 0.22; pole.castShadow = true; mG.add(pole);
  const yard = new THREE.Mesh(new THREE.BoxGeometry(22, 1.1, 1.1), darkBrass);
  yard.position.set(-3, 28, 0); yard.rotation.z = 0.22; mG.add(yard);
  const rag = new THREE.Mesh(new THREE.PlaneGeometry(18, 9), redCloth);
  rag.position.set(-3, 23, 0.5); mG.add(rag);
  scene.add(mG);

  // 7. WHISPERING SPIRE
  const spLm = getLandmarkById('whispering_spire');
  const spG = new THREE.Group();
  spG.position.set(spLm.x, getTerrainHeight(spLm.x, spLm.z), spLm.z);
  const monolith = new THREE.Mesh(new THREE.CylinderGeometry(2.5, 9, 64, 6), saltMat);
  monolith.position.y = 30; monolith.castShadow = true; spG.add(monolith);
  const halo = new THREE.Mesh(new THREE.TorusGeometry(8, 1.0, 6, 18), brassMat);
  halo.position.y = 48; spG.add(halo);
  scene.add(spG);

  // 8. SIGNAL KILN (hearth + stone chimney for Signal Kiln #4)
  const kLm = getLandmarkById('signal_kiln');
  const kG = new THREE.Group();
  kG.position.set(kLm.x, getTerrainHeight(kLm.x, kLm.z), kLm.z);
  const hearth = new THREE.Mesh(new THREE.CylinderGeometry(4.5, 7.2, 8.5, 8), stoneMat);
  hearth.position.y = 4.2; hearth.castShadow = true; kG.add(hearth);
  const embers = new THREE.Mesh(
    new THREE.SphereGeometry(2.4, 8, 8),
    new THREE.MeshBasicMaterial({ color: '#ff822e' })
  );
  embers.position.y = 8.4; kG.add(embers);
  scene.add(kG);

  // 9–12. FOUR INTERACTIVE BRASS WIND-VANE TOWERS (sculpted brass-and-canvas silhouette!)
  const towerVisuals = {};
  for (const t of TOWERS) {
    const baseY = getTerrainHeight(t.x, t.z);
    const tg = new THREE.Group();
    tg.position.set(t.x, baseY, t.z);

    // Terracotta-and-stone stepped pedestal
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(8.5, t.baseRadius, t.deckHeight, 10), stoneMat);
    ped.position.y = t.deckHeight * 0.5;
    ped.castShadow = true; ped.receiveShadow = true;
    tg.add(ped);

    // Walkable spiral ramp steps
    for (let s = 0; s < 16; s++) {
      const f = s / 15;
      const a = t.rampAngle + f * Math.PI * 1.45;
      const rad = t.baseRadius * 0.86 - f * 5.2;
      const step = new THREE.Mesh(new THREE.BoxGeometry(4.6, 1.4, 3.2), stoneMat);
      step.position.set(Math.cos(a) * rad, f * t.deckHeight - 0.3, Math.sin(a) * rad);
      step.rotation.y = -a;
      step.receiveShadow = true;
      tg.add(step);
    }

    // Upper brass ring platform
    const deck = new THREE.Mesh(new THREE.CylinderGeometry(8.8, 8.8, 1.0, 12), darkBrass);
    deck.position.y = t.deckHeight;
    deck.receiveShadow = true;
    tg.add(deck);

    // Interactive turning brass HAND-WHEEL on deck
    const wheelStand = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.7, 2.8, 8), darkBrass);
    wheelStand.position.set(0, t.deckHeight + 1.4, 3.8);
    tg.add(wheelStand);
    const wheel = new THREE.Group();
    wheel.position.set(0, t.deckHeight + 2.8, 4.3);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(2.1, 0.28, 8, 20), brassMat);
    wheel.add(rim);
    for (let sp = 0; sp < 4; sp++) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(4.9, 0.28, 0.28), brassMat);
      bar.rotation.z = (sp * Math.PI) / 4;
      wheel.add(bar);
    }
    tg.add(wheel);

    // Central brass mast + rotating wind-vane & slatted canvas turbine
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.92, 26, 8), brassMat);
    mast.position.set(-1.6, t.deckHeight + 13, -1.8);
    mast.castShadow = true;
    tg.add(mast);

    const vanePivot = new THREE.Group();
    vanePivot.position.set(-1.6, t.deckHeight + 23, -1.8);
    // Giant directional brass fin + canvas tail
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.6, 8.5, 16), redCloth);
    tail.position.z = -9; tail.castShadow = true; vanePivot.add(tail);
    const arrowTip = new THREE.Mesh(new THREE.ConeGeometry(2.4, 7, 4), brassMat);
    arrowTip.rotation.x = Math.PI / 2;
    arrowTip.position.z = 8.5;
    vanePivot.add(arrowTip);

    // Spinning wind-rotor blades
    const rotor = new THREE.Group();
    rotor.position.z = 4.2;
    for (let b = 0; b < 4; b++) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(1.8, 12.5, 0.25), new THREE.MeshStandardMaterial({ map: tex.sailcloth, roughness: 0.7 }));
      blade.rotation.z = (b * Math.PI) / 2;
      blade.position.set(Math.sin((b * Math.PI) / 2) * 5.2, Math.cos((b * Math.PI) / 2) * 5.2, 0);
      rotor.add(blade);
    }
    vanePivot.add(rotor);
    tg.add(vanePivot);

    // Fluttering guide pennant
    const pennant = new THREE.Mesh(new THREE.PlaneGeometry(11, 3.2), redCloth);
    pennant.position.set(0, t.deckHeight + 29, -5.5);
    tg.add(pennant);

    // Ground glow ring pulsing when wind shifts
    const beaconRing = new THREE.Mesh(
      new THREE.RingGeometry(t.baseRadius + 1.5, t.baseRadius + 4.2, 28),
      new THREE.MeshBasicMaterial({ color: '#ffab2e', side: THREE.DoubleSide, transparent: true, opacity: 0.3 })
    );
    beaconRing.rotation.x = -Math.PI / 2;
    beaconRing.position.y = 0.6;
    tg.add(beaconRing);

    scene.add(tg);
    towerVisuals[t.id] = { root: tg, vanePivot, rotor, wheel, pennant, beaconRing };
  }

  return towerVisuals;
}

function buildDiscoveryClues(scene) {
  const visuals = [];
  const clothMat = new THREE.MeshStandardMaterial({ color: '#d1362a', side: THREE.DoubleSide, roughness: 0.7 });
  const poleMat = new THREE.MeshStandardMaterial({ color: '#4d321c', roughness: 0.9 });
  const birdMat = new THREE.MeshBasicMaterial({ color: '#2b1e14', side: THREE.DoubleSide });

  for (const d of DISCOVERIES) {
    const g = new THREE.Group();
    g.position.set(d.x, getTerrainHeight(d.x, d.z), d.z);
    const entry = { id: d.id, root: g, smokePuffs: null, streamers: null, birds: null, glowRing: null };

    // Subtle stone cairn marker at ground level
    const cairn = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 2.4, 2.6, 6), new THREE.MeshStandardMaterial({ color: '#9c7858', roughness: 0.95 }));
    cairn.position.y = 1.2;
    g.add(cairn);

    if (d.clue === 'smoke') {
      entry.smokePuffs = [];
      for (let i = 0; i < 8; i++) {
        const puff = new THREE.Mesh(
          new THREE.SphereGeometry(2.1, 8, 8),
          new THREE.MeshBasicMaterial({ color: '#f2ece1', transparent: true, opacity: 0.55, depthWrite: false })
        );
        g.add(puff);
        entry.smokePuffs.push(puff);
      }
    }
    if (d.clue === 'streamers' || d.id === 'signal_kiln_4') {
      entry.streamers = [];
      for (let i = 0; i < 3; i++) {
        const a = (i * Math.PI * 2) / 3 + 0.4;
        const rad = d.id === 'signal_kiln_4' ? 8.2 : 4.8;
        const poleH = d.id === 'signal_kiln_4' ? 14 : 11;
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, poleH, 5), poleMat);
        pole.position.set(Math.cos(a) * rad, poleH * 0.5, Math.sin(a) * rad);
        g.add(pole);
        const flagShape = new THREE.Shape();
        flagShape.moveTo(0, 0.65);
        flagShape.lineTo(5.8, 0.12);
        flagShape.lineTo(4.6, -0.05);
        flagShape.lineTo(5.6, -0.55);
        flagShape.lineTo(0, -0.65);
        flagShape.closePath();
        const flag = new THREE.Mesh(new THREE.ShapeGeometry(flagShape), clothMat);
        flag.position.set(Math.cos(a) * rad, poleH - 0.85, Math.sin(a) * rad);
        g.add(flag);
        entry.streamers.push(flag);
      }
    }
    if (d.clue === 'birds') {
      entry.birds = [];
      for (let i = 0; i < 4; i++) {
        const b = new THREE.Mesh(new THREE.ConeGeometry(0.9, 2.8, 3), birdMat);
        b.rotation.z = Math.PI / 2;
        g.add(b);
        entry.birds.push(b);
      }
    }

    const ring = new THREE.Mesh(
      new THREE.RingGeometry(4.5, 5.8, 24),
      new THREE.MeshBasicMaterial({ color: '#d1362a', side: THREE.DoubleSide, transparent: true, opacity: 0.55 })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.4;
    g.add(ring);
    entry.glowRing = ring;

    scene.add(g);
    visuals.push(entry);
  }
  return visuals;
}

function buildSkiffModel(scene, sailclothTex) {
  const root = new THREE.Group();
  const hullMat = new THREE.MeshStandardMaterial({ color: '#6b4222', roughness: 0.78 });
  const brassMat = new THREE.MeshStandardMaterial({ color: '#d49b38', metalness: 0.65, roughness: 0.32 });
  const sailMat = new THREE.MeshStandardMaterial({ map: sailclothTex, side: THREE.DoubleSide, roughness: 0.65 });

  // Tapered main hull
  const hull = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.2, 8.6), hullMat);
  hull.position.y = 1.05;
  hull.castShadow = true;
  root.add(hull);
  const prow = new THREE.Mesh(new THREE.ConeGeometry(2.3, 4.0, 4), brassMat);
  prow.rotation.x = Math.PI / 2;
  prow.rotation.y = Math.PI / 4;
  prow.position.set(0, 1.15, 6.0);
  prow.castShadow = true;
  root.add(prow);

  // Brass outrigger runners (iconic land-skiff silhouette!)
  for (const sx of [-2.9, 2.9]) {
    const skid = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.38, 7.6), brassMat);
    skid.position.set(sx, 0.25, 0.2);
    skid.castShadow = true;
    root.add(skid);
    const strut = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.28, 0.45), hullMat);
    strut.position.set(sx * 0.56, 0.85, 0.6);
    root.add(strut);
  }

  // Brass cargo chest (courier task proof on vehicle!)
  const crate = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.1, 1.6), new THREE.MeshStandardMaterial({ color: '#8f5a28', roughness: 0.75 }));
  crate.position.set(0, 2.1, -2.5);
  crate.castShadow = true;
  root.add(crate);

  // Angled brass mast & curved billowing sail
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.32, 11.8, 8), brassMat);
  mast.position.set(0, 7.0, 1.4);
  mast.castShadow = true;
  root.add(mast);

  const sailPivot = new THREE.Group();
  sailPivot.position.set(0, 2.4, 1.4);
  const sailShape = new THREE.Shape();
  sailShape.moveTo(0, 0);
  sailShape.lineTo(0, 10.6);
  sailShape.quadraticCurveTo(3.4, 5.2, 6.2, 0.8);
  sailShape.closePath();
  const sailGeo = new THREE.ExtrudeGeometry(sailShape, { depth: 0.14, bevelEnabled: false, curveSegments: 12 });
  const sailMesh = new THREE.Mesh(sailGeo, sailMat);
  sailMesh.castShadow = true;
  sailPivot.add(sailMesh);

  const boom = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 6.8, 6), brassMat);
  boom.rotation.z = Math.PI / 2 - 0.1;
  boom.position.set(3.2, 0.75, 0);
  sailPivot.add(boom);
  root.add(sailPivot);

  // Top wind-tell pennant
  const tellFlag = new THREE.Mesh(
    new THREE.PlaneGeometry(3.8, 0.9),
    new THREE.MeshBasicMaterial({ color: '#d1362a', side: THREE.DoubleSide })
  );
  tellFlag.position.set(0, 12.6, 0.2);
  root.add(tellFlag);

  // Visible seated explorer at the helm
  const seatedRider = buildExplorerModel(new THREE.Group()).root;
  seatedRider.position.set(0, 1.65, -0.7);
  seatedRider.scale.setScalar(0.95);
  root.add(seatedRider);

  // Anchor stake visible when dismounted
  const anchorPin = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.08, 3.2, 6), brassMat);
  anchorPin.position.set(3.4, 0.8, 2.2);
  anchorPin.visible = false;
  root.add(anchorPin);

  scene.add(root);
  return { root, sailPivot, sailMesh, tellFlag, seatedRider, anchorPin };
}

function buildExplorerModel(parent) {
  const root = new THREE.Group();
  const cloakMat = new THREE.MeshStandardMaterial({ color: '#b63b32', roughness: 0.8 });
  const tunicMat = new THREE.MeshStandardMaterial({ color: '#e9dcc0', roughness: 0.85 });
  const brassMat = new THREE.MeshStandardMaterial({ color: '#c99335', metalness: 0.6, roughness: 0.35 });
  const darkMat = new THREE.MeshStandardMaterial({ color: '#2b1e14', roughness: 0.85 });

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.68, 1.6, 8), tunicMat);
  torso.position.y = 2.05; torso.castShadow = true; root.add(torso);
  const poncho = new THREE.Mesh(new THREE.ConeGeometry(0.95, 1.25, 8), cloakMat);
  poncho.position.y = 2.38; poncho.castShadow = true; root.add(poncho);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.45, 10, 10), new THREE.MeshStandardMaterial({ color: '#d8ab82' }));
  head.position.y = 3.25; head.castShadow = true; root.add(head);
  const hat = new THREE.Mesh(new THREE.ConeGeometry(0.68, 0.72, 8), cloakMat);
  hat.position.y = 3.72; hat.castShadow = true; root.add(hat);
  const pack = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.78, 0.38), brassMat);
  pack.position.set(0, 2.35, -0.58); root.add(pack);

  const scarf = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 1.85), cloakMat);
  scarf.position.set(0, 2.85, -1.0);
  root.add(scarf);

  const legGeo = new THREE.BoxGeometry(0.32, 1.15, 0.32);
  const legL = new THREE.Mesh(legGeo, darkMat); legL.position.set(-0.24, 0.7, 0); legL.castShadow = true;
  const legR = new THREE.Mesh(legGeo, darkMat); legR.position.set(0.24, 0.7, 0); legR.castShadow = true;
  const armGeo = new THREE.BoxGeometry(0.24, 1.0, 0.24);
  const armL = new THREE.Mesh(armGeo, cloakMat); armL.position.set(-0.74, 2.15, 0);
  const armR = new THREE.Mesh(armGeo, cloakMat); armR.position.set(0.74, 2.15, 0);
  root.add(legL, legR, armL, armR);

  parent.add(root);
  return { root, legL, legR, armL, armR, scarf };
}
