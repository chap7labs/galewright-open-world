// GALEWRIGHT — Dramatic Golden-Hour Sunset renderer, twilight Lee mist, wind ribbons, VEX rival & callouts.

import * as THREE from '../vendor/three.module.min.js';
import { TOWERS, getRegionAt } from './worldData.js';
import { getWindRibbonPaths, sampleWindAt } from './windField.js';
import { createSteppeTextures } from './steppeTextures.js';
import { getTerrainHeight, buildTerrainMesh } from './terrainGeometry.js';
import { buildSkiffModel, buildExplorerModel } from './skiffMesh.js';
import { buildHorizonMesas, buildHighlandPines, renderLandmarks, buildDiscoveryClues } from './worldLandmarks.js';

export function buildSteppeWorld(container) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(container.clientWidth || 1280, container.clientHeight || 800);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#d97852');
  scene.fog = new THREE.FogExp2('#df8e5e', 0.00072);
  const camera = new THREE.PerspectiveCamera(56, (container.clientWidth || 1280) / (container.clientHeight || 800), 0.5, 2200);
  const tex = createSteppeTextures();

  const sun = new THREE.DirectionalLight('#ffbe66', 2.65);
  const hemi = new THREE.HemisphereLight('#f5a87a', '#31476e', 0.92);
  scene.add(hemi);
  sun.position.set(-220, 128, -360); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.near = 20; sun.shadow.camera.far = 1150;
  sun.shadow.camera.left = -440; sun.shadow.camera.right = 440; sun.shadow.camera.top = 440; sun.shadow.camera.bottom = -440;
  sun.shadow.bias = -0.0005; scene.add(sun);
  const rim = new THREE.DirectionalLight('#6aa8de', 0.88); rim.position.set(260, 115, 240); scene.add(rim);

  // Dynamic biome/time-of-day sky dome (sunset | alpineDay | saltTwilight)
  const skyUniforms = {
    zenith: { value: new THREE.Color('#212a54') },
    midSky: { value: new THREE.Color('#8e3b5a') },
    coral: { value: new THREE.Color('#df6840') },
    horizon: { value: new THREE.Color('#ffd37a') },
    sunDir: { value: new THREE.Vector3(-0.34, 0.14, -0.93).normalize() },
    sunTint: { value: new THREE.Color('#ffc76b') },
  };
  scene.add(new THREE.Mesh(
    new THREE.SphereGeometry(1480, 36, 24),
    new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, uniforms: skyUniforms,
      vertexShader: 'varying vec3 vD; void main(){ vec4 w=modelMatrix*vec4(position,1.0); vD=normalize(w.xyz); gl_Position=projectionMatrix*viewMatrix*w; }',
      fragmentShader: `uniform vec3 zenith,midSky,coral,horizon,sunDir,sunTint; varying vec3 vD;
        void main(){
          float h=max(0.0,vD.y);
          vec3 c=mix(horizon,coral,smoothstep(0.0,0.16,h));
          c=mix(c,midSky,smoothstep(0.14,0.38,h));
          c=mix(c,zenith,smoothstep(0.34,0.78,h));
          float sd=max(0.0,dot(normalize(vD),sunDir));
          c+=sunTint*pow(sd,10.0)*0.48+vec3(1.0,0.97,0.88)*pow(sd,120.0)*0.9;
          gl_FragColor=vec4(c,1.0);
        }`,
    })
  ));

  const rayC = document.createElement('canvas'); rayC.width = 64; rayC.height = 128;
  const rctx = rayC.getContext('2d');
  const rg = rctx.createLinearGradient(0, 0, 64, 0);
  rg.addColorStop(0, 'rgba(255,216,138,0)'); rg.addColorStop(0.5, 'rgba(255,222,148,0.65)'); rg.addColorStop(1, 'rgba(255,216,138,0)');
  rctx.fillStyle = rg; rctx.fillRect(0, 0, 64, 128);
  const vg = rctx.createLinearGradient(0, 0, 0, 128);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(0.35, 'rgba(0,0,0,1)'); vg.addColorStop(1, 'rgba(0,0,0,0)');
  rctx.globalCompositeOperation = 'destination-in'; rctx.fillStyle = vg; rctx.fillRect(0, 0, 64, 128);
  const rayTex = new THREE.CanvasTexture(rayC);
  const rayMeshes = [0, 1, 2].map((i) => {
    const ray = new THREE.Mesh(new THREE.PlaneGeometry(86, 460), new THREE.MeshBasicMaterial({ map: rayTex, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false, fog: false }));
    ray.position.set(-220 + i * 118, 125, -340); ray.rotation.set(0.12, 0.15, -0.34 + i * 0.06); scene.add(ray); return ray;
  });

  const terrain = buildTerrainMesh(tex);
  scene.add(terrain.mesh, terrain.saltPan);

  const leeMistGroup = new THREE.Group();
  const mistA = new THREE.Mesh(new THREE.CircleGeometry(182, 44), new THREE.MeshBasicMaterial({ color: '#3ea2d4', transparent: true, opacity: 0.28, depthWrite: false }));
  mistA.rotation.x = -Math.PI / 2; mistA.position.set(195, -0.4, 125);
  const mistB = new THREE.Mesh(new THREE.CircleGeometry(132, 36), new THREE.MeshBasicMaterial({ color: '#6ad0f2', transparent: true, opacity: 0.22, depthWrite: false }));
  mistB.rotation.x = -Math.PI / 2; mistB.position.set(195, 2.2, 125);
  leeMistGroup.add(mistA, mistB);
  const limpBanners = buildLimpLeeBanners(leeMistGroup);
  scene.add(leeMistGroup);

  buildHorizonMesas(scene, tex.sandstone);
  const grass = buildSteppeGrass(scene);
  buildHighlandPines(scene);
  const lm = renderLandmarks(scene, tex);
  const clueVisuals = buildDiscoveryClues(scene);

  const ribbonGroup = new THREE.Group(); scene.add(ribbonGroup);
  const skiffObj = buildSkiffModel(scene, tex, 'player');
  const rivalObj = buildSkiffModel(scene, tex, 'rival');
  const footObj = buildExplorerModel(scene);

  const dustPool = Array.from({ length: 42 }, () => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.95, 7, 7), new THREE.MeshBasicMaterial({ color: '#f3c084', transparent: true, opacity: 0 }));
    m.visible = false; scene.add(m); return { mesh: m, life: 0, vx: 0, vy: 0, vz: 0 };
  });
  let dustIdx = 0, lastSig = '', ribbonMeshes = [], activePreset = 'sunset';

  const PRESETS = {
    sunset: { bg: '#d97852', fog: '#df8e5e', dens: 0.00072, exp: 1.18, hSky: '#f5a87a', hGnd: '#31476e', hInt: 0.92, sCol: '#ffbe66', sInt: 2.65, sPos: [-220, 128, -360], rCol: '#6aa8de', rInt: 0.88, z: '#212a54', m: '#8e3b5a', co: '#df6840', ho: '#ffd37a', sDir: [-0.34, 0.14, -0.93], sTint: '#ffc76b', rays: 0.22 },
    alpineDay: { bg: '#6eb4ee', fog: '#98c8ee', dens: 0.00044, exp: 1.14, hSky: '#b6e2ff', hGnd: '#384c3a', hInt: 0.72, sCol: '#ffe2a2', sInt: 3.20, sPos: [-260, 158, 210], rCol: '#6cb4ec', rInt: 0.56, z: '#1660be', m: '#449be8', co: '#9ad6f8', ho: '#ffefc4', sDir: [-0.45, 0.34, -0.82], sTint: '#ffe8a8', rays: 0.08 },
    saltTwilight: { bg: '#4e96be', fog: '#6eb8d6', dens: 0.00056, exp: 1.24, hSky: '#a8ecff', hGnd: '#487a9e', hInt: 1.28, sCol: '#d6f4ff', sInt: 2.35, sPos: [220, 175, 210], rCol: '#8ce2f8', rInt: 1.12, z: '#162d5e', m: '#266b9c', co: '#62c2da', ho: '#eaf7f0', sDir: [-0.38, 0.18, -0.90], sTint: '#b8f0ff', rays: 0.0 },
  };

  function setAtmosphere(name = 'sunset') {
    const p = PRESETS[name] ?? PRESETS.sunset;
    if (name === activePreset && lastSig) return;
    activePreset = name;
    scene.background.set(p.bg); scene.fog.color.set(p.fog); scene.fog.density = p.dens;
    renderer.toneMappingExposure = p.exp;
    hemi.color.set(p.hSky); hemi.groundColor.set(p.hGnd); hemi.intensity = p.hInt;
    sun.color.set(p.sCol); sun.intensity = p.sInt; sun.position.set(...p.sPos);
    rim.color.set(p.rCol); rim.intensity = p.rInt;
    skyUniforms.zenith.value.set(p.z); skyUniforms.midSky.value.set(p.m);
    skyUniforms.coral.value.set(p.co); skyUniforms.horizon.value.set(p.ho);
    skyUniforms.sunDir.value.set(...p.sDir).normalize(); skyUniforms.sunTint.value.set(p.sTint);
    for (const r of rayMeshes) { r.visible = p.rays > 0; r.material.opacity = p.rays; }
    lastSig = '';
  }

  function renderWindStreams(windState, time) {
    const sig = activePreset + '|' + Object.values(windState.regions).map((r) => `${r.id}:${r.kt}:${r.dirDeg}`).join('|');
    if (sig !== lastSig) {
      lastSig = sig;
      while (ribbonGroup.children.length) ribbonGroup.remove(ribbonGroup.children[0]);
      ribbonMeshes = [];
      for (const p of getWindRibbonPaths(windState, 20)) {
        if (p.points.length < 3) continue;
        const vecs = p.points.map((pt, idx) => new THREE.Vector3(pt.x, getTerrainHeight(pt.x, pt.z) + (p.status === 'fast_lane' ? 4.8 : 3.2) + Math.sin(idx * 0.6 + p.id) * 1.1, pt.z));
        const rad = p.status === 'fast_lane' ? (activePreset === 'alpineDay' ? 0.78 : 0.60) : p.status === 'lee_zone' ? 0.20 : 0.24;
        const col = p.status === 'fast_lane' ? (activePreset === 'alpineDay' ? '#fff2a6' : '#ffd056') : p.status === 'lee_zone' ? '#5ec2e8' : '#fce0ba';
        const op = p.status === 'fast_lane' ? 0.92 : p.status === 'lee_zone' ? 0.26 : 0.28;
        const mesh = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(vecs), 26, rad, 5, false), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: op, depthWrite: false }));
        ribbonGroup.add(mesh); ribbonMeshes.push({ mesh, status: p.status, phase: p.id * 0.85, baseOp: op });
      }
      terrain.updateTint(windState, activePreset);
      const saltLee = windState.regions.salt_basin.status === 'lee_zone';
      mistA.visible = saltLee; mistB.visible = saltLee;
      for (const b of limpBanners) b.flag.rotation.z = saltLee ? -1.32 : -0.18;
    }
    for (const r of ribbonMeshes) r.mesh.material.opacity = r.baseOp * (0.76 + 0.24 * Math.sin(time * (r.status === 'fast_lane' ? 3.8 : 1.1) + r.phase));
  }

  function spawnDust(x, y, z, vx, vz) {
    const p = dustPool[dustIdx++ % dustPool.length];
    p.mesh.visible = true; p.mesh.position.set(x, y + 0.55, z); p.mesh.scale.setScalar(1.0);
    p.vx = vx; p.vy = 1.5; p.vz = vz; p.life = 1.0;
  }

  function updateWorld(state, time, dt) {
    setAtmosphere(state.atmosphere ?? 'sunset');
    renderWindStreams(state.wind, time);
    const archKt = state.wind.regions.red_arch.kt;
    lm.archTurbine.rotation.z += dt * (0.5 + archKt * 0.045);
    if (lm.outpostRotor) lm.outpostRotor.rotation.z += dt * (0.35 + archKt * 0.032);
    lm.cataracts.forEach((c, idx) => { c.visible = archKt >= 40; c.material.color.set(activePreset === 'alpineDay' ? '#fff4b8' : idx % 2 === 0 ? '#ffe184' : '#ffaa33'); c.material.opacity = (activePreset === 'alpineDay' ? 0.78 : 0.56) + 0.20 * Math.sin(time * 4.0 + idx); });
    lm.trailVanes.forEach((v, idx) => { v.rotation.y = Math.sin(time * 2.5 + idx) * 0.16 - 0.55; });

    for (const t of TOWERS) {
      const v = lm.towerVisuals[t.id], ts = state.towers[t.id];
      if (!v || !ts) continue;
      v.vanePivot.rotation.y = -ts.currentAngleRad + Math.PI * 0.5;
      v.wheel.rotation.z = ts.wheelSpinRad + Math.sin(time * 2) * 0.02;
      v.rotor.rotation.z += dt * (0.4 + state.wind.regions[t.region].kt * 0.08);
      v.pennant.rotation.y = -ts.currentAngleRad + Math.sin(time * 4.5 + t.number) * 0.14;
      v.beaconRing.material.opacity = 0.28 + ts.pulse * 0.55;
      v.beaconRing.material.color.set(ts.notch !== 0 ? '#ffbb42' : '#f2d9a0');
    }

    const dummy = new THREE.Object3D();
    for (let i = 0; i < grass.count; i++) {
      const g = grass.items[i], w = sampleWindAt(g.x, g.z, state.wind);
      const sway = Math.sin(time * (1.8 + w.kt * 0.09) + g.phase) * (0.08 + w.kt * 0.008);
      dummy.position.set(g.x, g.y, g.z); dummy.rotation.set(w.nz * (0.28 + sway), g.rotY, -w.nx * (0.28 + sway));
      dummy.scale.set(1, g.scaleY, 1); dummy.updateMatrix(); grass.mesh.setMatrixAt(i, dummy.matrix);
    }
    grass.mesh.instanceMatrix.needsUpdate = true;

    for (const c of clueVisuals) {
      const found = state.discovery.discoveredIds.includes(c.id);
      if (c.smokePuffs) c.smokePuffs.forEach((p, idx) => {
        const cyc = (time * 0.30 + idx / c.smokePuffs.length) % 1;
        p.position.set(Math.sin(time * 0.8 + idx) * 2.0 - cyc * 14, 5 + cyc * 46, cyc * 8);
        p.scale.setScalar(1.2 + cyc * 4.0); p.material.opacity = (found ? 0.38 : 0.62) * (1 - cyc * 0.86);
      });
      if (c.streamers) {
        const w = sampleWindAt(c.x, c.z, state.wind), limp = w.kt <= 16 ? -0.45 : 0;
        c.streamers.forEach((st, idx) => {
          st.rotation.z = limp + Math.sin(time * (w.kt <= 16 ? 1.8 : 5.2) + idx * 1.4) * (w.kt <= 16 ? 0.08 : 0.28);
          st.rotation.y = Math.cos(time * 2.2 + idx) * 0.22;
        });
      }
      if (c.birds) c.birds.forEach((b, idx) => {
        const a = time * 0.85 + (idx * Math.PI * 2) / c.birds.length;
        b.position.set(Math.cos(a) * (11 + (idx % 2) * 5), 18 + Math.sin(time * 2 + idx) * 1.4, Math.sin(a) * (11 + (idx % 2) * 5));
        b.rotation.y = -a;
      });
      if (c.glowRing) c.glowRing.visible = !found || c.id === state.discovery.lastToast?.id;
    }

    // Player sculpted Land-Skiff + dual outrigger wake
    skiffObj.root.position.set(state.skiff.x, state.skiff.y + 0.35, state.skiff.z);
    skiffObj.root.rotation.order = 'YXZ'; skiffObj.root.rotation.set(state.skiff.pitchRad, state.skiff.heading, state.skiff.heelRad);
    skiffObj.sailPivot.rotation.y = state.skiff.sailTrimRad; skiffObj.jibPivot.rotation.y = state.skiff.sailTrimRad * 0.82;
    skiffObj.sailMesh.scale.z = 0.52 + state.skiff.sailBillow * 0.92; skiffObj.jibMesh.scale.z = 0.55 + state.skiff.sailBillow * 0.72;
    skiffObj.helmWheel.rotation.z = -state.skiff.angularVel * 0.8;
    skiffObj.tellFlag.rotation.y = -(state.skiff.localWindDirRad - state.skiff.heading) + Math.sin(time * 7) * 0.14;
    skiffObj.seatedRider.visible = !state.foot.active; skiffObj.anchorPin.visible = state.skiff.anchored;
    if (skiffObj.wakeGroup) {
      const spNorm = Math.max(0, Math.min(1, (state.skiff.speed - 8) / 22));
      skiffObj.wakeGroup.visible = !state.skiff.anchored && spNorm > 0.08;
      skiffObj.wakeGroup.scale.set(0.75 + spNorm * 0.35, 0.7 + spNorm * 0.4, 0.65 + spNorm * 0.5);
    }

    if (state.rival) {
      rivalObj.root.position.set(state.rival.x, state.rival.y + 0.35, state.rival.z);
      rivalObj.root.rotation.order = 'YXZ'; rivalObj.root.rotation.set(state.rival.pitchRad, state.rival.heading, state.rival.heelRad);
      rivalObj.sailPivot.rotation.y = state.rival.sailTrimRad;
      rivalObj.sailMesh.scale.z = 0.25 + state.rival.sailBillow * 0.85; rivalObj.jibMesh.scale.z = 0.22 + state.rival.sailBillow * 0.65;
      rivalObj.tellFlag.rotation.z = state.rival.stalled ? -0.92 : 0;
    }

    if (state.skiff.speed > 5 && Math.floor(time * 16) !== Math.floor((time - dt) * 16)) {
      const rX = Math.cos(state.skiff.heading) * 3.3, rZ = -Math.sin(state.skiff.heading) * 3.3;
      const bX = state.skiff.x - Math.sin(state.skiff.heading) * 4.5, bZ = state.skiff.z - Math.cos(state.skiff.heading) * 4.5;
      spawnDust(bX + rX, state.skiff.y, bZ + rZ, -state.skiff.vx * 0.08, -state.skiff.vz * 0.08);
      spawnDust(bX - rX, state.skiff.y, bZ - rZ, -state.skiff.vx * 0.08, -state.skiff.vz * 0.08);
    }

    footObj.root.visible = state.foot.active;
    if (state.foot.active) {
      const gliding = Boolean(state.foot.kiteActive);
      footObj.root.position.set(state.foot.x, state.foot.y, state.foot.z);
      footObj.root.rotation.order = 'YXZ'; footObj.root.rotation.set(gliding ? 0.24 : 0, state.foot.heading, 0);
      const sw = gliding ? 0.18 : Math.sin(state.foot.walkCycle) * (state.foot.speed > 1 ? 0.55 : 0);
      footObj.legL.rotation.x = sw; footObj.legR.rotation.x = gliding ? 0.32 : -sw;
      footObj.armL.rotation.x = gliding ? -2.55 : state.foot.pushAnim > 0.05 ? -1.05 : -sw * 0.7;
      footObj.armR.rotation.x = gliding ? -2.55 : state.foot.pushAnim > 0.05 ? -1.05 : sw * 0.7;
      footObj.kiteWing.visible = gliding; footObj.kiteFolded.visible = !gliding;
      if (gliding) footObj.kiteWing.rotation.z = Math.sin(time * 3.5) * 0.06;
      const wHere = sampleWindAt(state.foot.x, state.foot.z, state.wind);
      footObj.scarf.rotation.set(-0.12, -(wHere.dirRad - state.foot.heading) * 0.18 + Math.sin(time * 6) * 0.15, Math.sin(time * 5) * 0.10);
    }

    for (const p of dustPool) {
      if (p.life <= 0) continue;
      if ((p.life -= dt * 1.1) <= 0) p.mesh.visible = false;
      else { p.mesh.position.x += p.vx * dt; p.mesh.position.y += p.vy * dt; p.mesh.position.z += p.vz * dt; p.mesh.scale.multiplyScalar(1 + dt * 1.25); p.mesh.material.opacity = p.life * 0.48; }
    }
  }

  function projectCallouts(items) {
    const w = renderer.domElement.clientWidth || 1280, h = renderer.domElement.clientHeight || 800, v = new THREE.Vector3();
    return items.map((it) => {
      v.set(it.x, it.y, it.z).project(camera);
      const sx = (v.x * 0.5 + 0.5) * w, sy = (-v.y * 0.5 + 0.5) * h;
      return { ...it, sx, sy, visible: v.z > -1 && v.z < 1 && sx > 72 && sx < w - 72 && sy > 96 && sy < h - 145 && !(sx > w - 210 && sy > h - 220) };
    });
  }

  return { scene, camera, renderer, setAtmosphere, updateWorld, render: () => renderer.render(scene, camera), resize: () => { const w = container.clientWidth || 1280, h = container.clientHeight || 800; camera.aspect = w / h; camera.updateProjectionMatrix(); renderer.setSize(w, h); }, projectCallouts };
}

function buildLimpLeeBanners(parent) {
  const poleMat = new THREE.MeshStandardMaterial({ color: '#24364a', roughness: 0.9 });
  const clothMat = new THREE.MeshStandardMaterial({ color: '#456a92', side: THREE.DoubleSide, roughness: 0.88 });
  return [[108, 128], [142, 152], [176, 108]].map(([x, z]) => {
    const y = getTerrainHeight(x, z), pole = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 17, 6), poleMat);
    pole.position.set(x, y + 8.5, z); parent.add(pole);
    const flag = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 3.0), clothMat); flag.position.set(x + 0.9, y + 14.5, z); flag.rotation.z = -1.32; parent.add(flag);
    return { pole, flag };
  });
}

function buildSteppeGrass(scene) {
  const geo = new THREE.ConeGeometry(0.55, 2.8, 3); geo.translate(0, 1.4, 0);
  const items = [];
  for (let i = 0; i < 720; i++) {
    const ang = i * 2.39996, rad = 20 + Math.sqrt(i / 720) * 430, x = Math.cos(ang) * rad - 45, z = Math.sin(ang) * rad - 15;
    if (getRegionAt(x, z).id === 'salt_basin') continue;
    items.push({ x, y: getTerrainHeight(x, z) - 0.15, z, rotY: ang, phase: i * 0.37, scaleY: 0.72 + (i % 5) * 0.24 });
  }
  const mesh = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ color: '#dfa144', roughness: 0.90 }), items.length);
  scene.add(mesh); return { mesh, items, count: items.length };
}
