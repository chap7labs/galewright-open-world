// GALEWRIGHT — Scene lighting, sky dome, Lee Zone mist, wind ribbons, callout projection, and frame sync.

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
  renderer.toneMappingExposure = 1.12;
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#c8e2ee');
  scene.fog = new THREE.FogExp2('#e4dac4', 0.00084);
  const camera = new THREE.PerspectiveCamera(56, (container.clientWidth || 1280) / (container.clientHeight || 800), 0.5, 2200);
  const tex = createSteppeTextures();

  // Golden afternoon cross-lighting to carve strong vertical relief & mesa shadows
  scene.add(new THREE.HemisphereLight('#a8ddf8', '#d39d62', 0.88));
  const sun = new THREE.DirectionalLight('#fff0c2', 2.25);
  sun.position.set(270, 215, 110); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.near = 20; sun.shadow.camera.far = 1050;
  sun.shadow.camera.left = -410; sun.shadow.camera.right = 410; sun.shadow.camera.top = 410; sun.shadow.camera.bottom = -410;
  sun.shadow.bias = -0.00055; scene.add(sun);
  const rim = new THREE.DirectionalLight('#8ecae6', 0.58); rim.position.set(-280, 130, -210); scene.add(rim);

  scene.add(new THREE.Mesh(
    new THREE.SphereGeometry(1480, 32, 20),
    new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false,
      uniforms: { topColor: { value: new THREE.Color('#3f84be') }, midColor: { value: new THREE.Color('#a4d2e8') }, horizonColor: { value: new THREE.Color('#f5dbae') } },
      vertexShader: 'varying vec3 vP; void main(){ vec4 w=modelMatrix*vec4(position,1.0); vP=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
      fragmentShader: 'uniform vec3 topColor,midColor,horizonColor; varying vec3 vP; void main(){ float h=max(0.0,normalize(vP).y); vec3 c=mix(horizonColor,midColor,smoothstep(0.0,0.26,h)); gl_FragColor=vec4(mix(c,topColor,smoothstep(0.22,0.82,h)),1.0); }',
    })
  ));
  const sunDisk = new THREE.Mesh(new THREE.CircleGeometry(60, 24), new THREE.MeshBasicMaterial({ color: '#fff6d4', fog: false }));
  sunDisk.position.set(580, 360, -760); sunDisk.lookAt(0, 0, 0); scene.add(sunDisk);

  const terrain = buildTerrainMesh(tex);
  scene.add(terrain.mesh, terrain.saltPan);

  // Sunken Salt Basin calm mist + drooping limp wind-banners contrasting directly against Fast Lane!
  const leeMistGroup = new THREE.Group();
  const mistA = new THREE.Mesh(new THREE.CircleGeometry(178, 42), new THREE.MeshBasicMaterial({ color: '#38628a', transparent: true, opacity: 0.28, depthWrite: false }));
  mistA.rotation.x = -Math.PI / 2; mistA.position.set(195, -0.4, 125);
  const mistB = new THREE.Mesh(new THREE.CircleGeometry(132, 36), new THREE.MeshBasicMaterial({ color: '#5c84a8', transparent: true, opacity: 0.18, depthWrite: false }));
  mistB.rotation.x = -Math.PI / 2; mistB.position.set(195, 2.2, 125);
  leeMistGroup.add(mistA, mistB);
  const limpBanners = buildLimpLeeBanners(leeMistGroup);
  scene.add(leeMistGroup);

  buildHorizonMesas(scene, tex.sandstone);
  const grass = buildSteppeGrass(scene);
  buildHighlandPines(scene);
  const towerVisuals = renderLandmarks(scene, tex);
  const clueVisuals = buildDiscoveryClues(scene);

  const ribbonGroup = new THREE.Group(); scene.add(ribbonGroup);
  const skiffObj = buildSkiffModel(scene, tex);
  const footObj = buildExplorerModel(scene);

  const dustPool = Array.from({ length: 42 }, () => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.95, 7, 7), new THREE.MeshBasicMaterial({ color: '#edd4a2', transparent: true, opacity: 0 }));
    m.visible = false; scene.add(m); return { mesh: m, life: 0, vx: 0, vy: 0, vz: 0 };
  });
  let dustIdx = 0, lastSig = '', ribbonMeshes = [];

  function renderWindStreams(windState, time) {
    const sig = Object.values(windState.regions).map((r) => `${r.id}:${r.kt}:${r.dirDeg}`).join('|');
    if (sig !== lastSig) {
      lastSig = sig;
      while (ribbonGroup.children.length) ribbonGroup.remove(ribbonGroup.children[0]);
      ribbonMeshes = [];
      for (const p of getWindRibbonPaths(windState, 20)) {
        if (p.points.length < 3) continue;
        const vecs = p.points.map((pt, idx) => new THREE.Vector3(pt.x, getTerrainHeight(pt.x, pt.z) + (p.status === 'fast_lane' ? 4.4 : 3.2) + Math.sin(idx * 0.6 + p.id) * 1.1, pt.z));
        const rad = p.status === 'fast_lane' ? 0.44 : p.status === 'lee_zone' ? 0.20 : 0.22;
        const col = p.status === 'fast_lane' ? '#ffbc3a' : p.status === 'lee_zone' ? '#5889b4' : '#f7ead0';
        const op = p.status === 'fast_lane' ? 0.78 : p.status === 'lee_zone' ? 0.24 : 0.26;
        const mesh = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(vecs), 26, rad, 5, false), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: op, depthWrite: false }));
        ribbonGroup.add(mesh); ribbonMeshes.push({ mesh, status: p.status, phase: p.id * 0.85, baseOp: op });
      }
      terrain.updateTint(windState);
      const saltLee = windState.regions.salt_basin.status === 'lee_zone';
      mistA.visible = saltLee; mistB.visible = saltLee;
      for (const b of limpBanners) b.flag.rotation.z = saltLee ? -1.32 : -0.18;
    }
    for (const r of ribbonMeshes) r.mesh.material.opacity = r.baseOp * (0.76 + 0.24 * Math.sin(time * (r.status === 'fast_lane' ? 3.8 : 1.1) + r.phase));
  }

  function spawnDust(x, y, z, vx, vz) {
    const p = dustPool[dustIdx++ % dustPool.length];
    p.mesh.visible = true; p.mesh.position.set(x, y + 0.55, z); p.mesh.scale.setScalar(0.95);
    p.vx = vx; p.vy = 1.5; p.vz = vz; p.life = 1.0;
  }

  function updateWorld(state, time, dt) {
    renderWindStreams(state.wind, time);
    for (const t of TOWERS) {
      const v = towerVisuals[t.id], ts = state.towers[t.id];
      if (!v || !ts) continue;
      v.vanePivot.rotation.y = -ts.currentAngleRad + Math.PI * 0.5;
      v.wheel.rotation.z = ts.wheelSpinRad + Math.sin(time * 2) * 0.02;
      v.rotor.rotation.z += dt * (0.4 + state.wind.regions[t.region].kt * 0.08);
      v.pennant.rotation.y = -ts.currentAngleRad + Math.sin(time * 4.5 + t.number) * 0.14;
      v.beaconRing.material.opacity = 0.28 + ts.pulse * 0.55;
      v.beaconRing.material.color.set(ts.notch !== 0 ? '#ffab2e' : '#f2d9a0');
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
        p.scale.setScalar(1.2 + cyc * 4.0); p.material.opacity = (found ? 0.38 : 0.64) * (1 - cyc * 0.86);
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

    skiffObj.root.position.set(state.skiff.x, state.skiff.y + 0.35, state.skiff.z);
    skiffObj.root.rotation.order = 'YXZ'; skiffObj.root.rotation.set(state.skiff.pitchRad, state.skiff.heading, state.skiff.heelRad);
    skiffObj.sailPivot.rotation.y = state.skiff.sailTrimRad; skiffObj.jibPivot.rotation.y = state.skiff.sailTrimRad * 0.82;
    skiffObj.sailMesh.scale.z = 0.52 + state.skiff.sailBillow * 0.92; skiffObj.jibMesh.scale.z = 0.55 + state.skiff.sailBillow * 0.72;
    skiffObj.helmWheel.rotation.z = -state.skiff.angularVel * 0.8;
    skiffObj.tellFlag.rotation.y = -(state.skiff.localWindDirRad - state.skiff.heading) + Math.sin(time * 7) * 0.14;
    skiffObj.seatedRider.visible = !state.foot.active; skiffObj.anchorPin.visible = state.skiff.anchored;

    if (state.skiff.speed > 5 && Math.floor(time * 16) !== Math.floor((time - dt) * 16)) {
      const rX = Math.cos(state.skiff.heading) * 3.3, rZ = -Math.sin(state.skiff.heading) * 3.3;
      const bX = state.skiff.x - Math.sin(state.skiff.heading) * 4.5, bZ = state.skiff.z - Math.cos(state.skiff.heading) * 4.5;
      spawnDust(bX + rX, state.skiff.y, bZ + rZ, -state.skiff.vx * 0.08, -state.skiff.vz * 0.08);
      spawnDust(bX - rX, state.skiff.y, bZ - rZ, -state.skiff.vx * 0.08, -state.skiff.vz * 0.08);
    }

    footObj.root.visible = state.foot.active;
    if (state.foot.active) {
      footObj.root.position.set(state.foot.x, state.foot.y, state.foot.z); footObj.root.rotation.y = state.foot.heading;
      const sw = Math.sin(state.foot.walkCycle) * (state.foot.speed > 1 ? 0.55 : 0);
      footObj.legL.rotation.x = sw; footObj.legR.rotation.x = -sw;
      footObj.armL.rotation.x = state.foot.pushAnim > 0.05 ? -1.05 : -sw * 0.7;
      footObj.armR.rotation.x = state.foot.pushAnim > 0.05 ? -1.05 : sw * 0.7;
      const wHere = sampleWindAt(state.foot.x, state.foot.z, state.wind);
      footObj.scarf.rotation.set(-0.12, -(wHere.dirRad - state.foot.heading) * 0.18 + Math.sin(time * 6) * 0.15, Math.sin(time * 5) * 0.10);
    }

    for (const p of dustPool) {
      if (p.life <= 0) continue;
      p.life -= dt * 1.1;
      if (p.life <= 0) p.mesh.visible = false;
      else { p.mesh.position.x += p.vx * dt; p.mesh.position.y += p.vy * dt; p.mesh.position.z += p.vz * dt; p.mesh.scale.multiplyScalar(1 + dt * 1.25); p.mesh.material.opacity = p.life * 0.48; }
    }
  }

  function projectCallouts(items) {
    const w = renderer.domElement.clientWidth || 1280, h = renderer.domElement.clientHeight || 800, v = new THREE.Vector3();
    return items.map((it) => {
      v.set(it.x, it.y, it.z).project(camera);
      const sx = (v.x * 0.5 + 0.5) * w, sy = (-v.y * 0.5 + 0.5) * h;
      const inMinimap = sx > w - 235 && sy < 270;
      const inTopBar = sy < 92;
      return { ...it, sx, sy, visible: v.z > -1 && v.z < 1 && sx > 70 && sx < w - 70 && sy > 95 && sy < h - 110 && !inMinimap && !inTopBar };
    });
  }

  return { scene, camera, renderer, updateWorld, render: () => renderer.render(scene, camera), resize: () => { const w = container.clientWidth || 1280, h = container.clientHeight || 800; camera.aspect = w / h; camera.updateProjectionMatrix(); renderer.setSize(w, h); }, projectCallouts };
}

function buildLimpLeeBanners(parent) {
  const poleMat = new THREE.MeshStandardMaterial({ color: '#2b3e50', roughness: 0.9 });
  const clothMat = new THREE.MeshStandardMaterial({ color: '#45698c', side: THREE.DoubleSide, roughness: 0.88 });
  return [[108, 128], [142, 152], [176, 108]].map(([x, z]) => {
    const y = getTerrainHeight(x, z);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 17, 6), poleMat);
    pole.position.set(x, y + 8.5, z); parent.add(pole);
    const flag = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 3.0), clothMat);
    flag.position.set(x + 0.9, y + 14.5, z); flag.rotation.z = -1.32; parent.add(flag);
    return { pole, flag };
  });
}

function buildSteppeGrass(scene) {
  const geo = new THREE.ConeGeometry(0.62, 3.0, 3); geo.translate(0, 1.5, 0);
  const items = [];
  for (let i = 0; i < 820; i++) {
    const ang = i * 2.39996, rad = 20 + Math.sqrt(i / 820) * 430;
    const x = Math.cos(ang) * rad - 45, z = Math.sin(ang) * rad - 15;
    if (getRegionAt(x, z).id === 'salt_basin') continue;
    items.push({ x, y: getTerrainHeight(x, z) - 0.15, z, rotY: ang, phase: i * 0.37, scaleY: 0.72 + (i % 5) * 0.24 });
  }
  const mesh = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ color: '#e2b642', roughness: 0.92 }), items.length);
  scene.add(mesh); return { mesh, items, count: items.length };
}
