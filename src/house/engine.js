import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { buildDoor, buildExterior, buildFloor, buildGarden, ROOM } from './architecture';
import { furnishAttic, furnishGround, furnishStudio } from './interior';
import { photographMountains } from './mountains';
import { softBlob, setPhotos, windowGlow } from './screens';
import { DOOR, LENGTH, sample } from './timeline';

const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// One set of lamps that moves with the visitor. [x, y, z, strength, colour]
const LIGHTS = [
  { key: [-1.6, 2.35, -4.6, 22, '#ffcf9a'], a: [-0.85, 0.75, -8.8, 8, '#ff8a3c'], b: [3.4, 2.5, -6.6, 11, '#ffd9b0'], spot: [1.4, 3.2, -6.0, 1.95, 0.8, -7.5] },
  { key: [-0.8, 6.15, -5.0, 21, '#ffd9b0'], a: [-5.2, 5.6, -6.6, 9, '#ffcf9c'], b: [4.0, 6.0, -8.4, 11, '#ffe0bd'], spot: [-1.2, 6.8, -7.4, -1.2, 4.3, -9.3] },
  { key: [-1.2, 9.2, -5.6, 21, '#ffcf98'], a: [1.4, 9.2, -3.0, 9, '#ffd7a8'], b: [4.0, 9.4, -8.4, 11, '#ffe0bd'], spot: [-1.2, 10, -7.0, -1.2, 7.9, -9.2] },
];

export function createHouse(canvas, { onProgress, onReady, onMove, low, calm }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  let ratio = Math.min(window.devicePixelRatio || 1, low ? 1.5 : 1.75);
  renderer.setPixelRatio(ratio);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false; // nothing but the door moves, so shadows are drawn once

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog('#141a28', 24, 70);
  const camera = new THREE.PerspectiveCamera(50, 1, 0.05, 160);
  camera.rotation.order = 'YXZ';

  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = pmrem.fromScene(new RoomEnvironment(), 0.03).texture;

  setPhotos(photographMountains(renderer));

  const manager = new THREE.LoadingManager();
  const images = new THREE.TextureLoader(manager), gltf = new GLTFLoader(manager).setMeshoptDecoder(MeshoptDecoder);
  let dead = false, dirty = true, ready = false;

  // ---------- materials ----------
  const map = (name, srgb) => { const t = images.load(`/house/t/${name}.webp`, () => { dirty = true; }); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = low ? 4 : 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  const cache = {}; // each texture is fetched once, and only if a material uses it
  const tex = (key, srgb) => (cache[key] ??= map(key, srgb));
  const set = (name) => ({ get map() { return tex(`${name}_d`, true); }, get normalMap() { return tex(`${name}_n`); }, get roughnessMap() { return tex(`${name}_r`); } });
  const mat = (opts, metres, inside) => {
    const m = new THREE.MeshStandardMaterial(opts);
    if (metres) m.userData.metres = metres;
    if (inside) { m.envMap = room; m.envMapIntensity = inside; }
    return m;
  };
  // Darkens wall, floor and ceiling edges the way real corners fall into shade.
  const corners = (m) => {
    m.onBeforeCompile = (s) => {
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRoom;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRoom = (modelMatrix * vec4(position, 1.)).xyz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vRoom;').replace('#include <opaque_fragment>', `
        { float ly = mod(vRoom.y + .02, 3.6);
          float dx = min(vRoom.x - (${ROOM.x0.toFixed(2)}), ${ROOM.x1.toFixed(2)} - vRoom.x), dz = min(vRoom.z - (${ROOM.z0.toFixed(2)}), ${ROOM.z1.toFixed(2)} - vRoom.z), dy = min(ly, 3.4 - ly);
          float near = max(min(dx, dy), min(max(dx, dy), dz));
          outgoingLight *= mix(.42, 1., smoothstep(-.05, .95, near)); }
        #include <opaque_fragment>`);
    };
    return m;
  };
  const paint = (color, inside = 0.32) => corners(mat({ color, normalMap: set('painted_plaster_wall').normalMap, normalScale: new THREE.Vector2(0.35, 0.35), roughness: 0.82 }, 2.4, inside));
  const M = {
    render: mat({ normalMap: set('painted_plaster_wall').normalMap, normalScale: new THREE.Vector2(0.5, 0.5), color: '#c9b795', roughness: 0.92 }, 2.4), stone: mat({ normalMap: set('painted_plaster_wall').normalMap, normalScale: new THREE.Vector2(0.7, 0.7), color: '#b9ad97', roughness: 0.88 }, 1.1),
    slate: mat({ ...set('grey_roof_tiles_02'), color: '#8b8d92' }, 2.4), lead: mat({ color: '#5b626e', roughness: 0.5, metalness: 0.6 }), clay: mat({ color: '#8d4b34', roughness: 0.9 }),
    frame: mat({ color: '#ece6d8', roughness: 0.45 }), shutter: mat({ color: '#2c3230', roughness: 0.5 }), iron: mat({ color: '#15161a', roughness: 0.42, metalness: 0.75 }), lacquer: mat({ color: '#0c211d', roughness: 0.36, metalness: 0.05 }),
    brass: mat({ color: '#c99a4b', roughness: 0.24, metalness: 1 }), grass: mat({ ...set('leafy_grass'), color: '#8a9a70' }, 2.2), cobble: mat({ ...set('cobblestone_floor_08'), color: '#b5aca0' }, 2.2),
    glass: new THREE.MeshStandardMaterial({ color: '#b9c8d8', roughness: 0.04, metalness: 0.1, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide }),
    glow: new THREE.MeshBasicMaterial({ map: windowGlow(), color: new THREE.Color(1.5, 1.25, 1) }),
    leaf: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, side: THREE.DoubleSide }), under: mat({ color: '#0c120a', roughness: 1 }), bark: mat({ color: '#2f2117', roughness: 1 }),
    parquet: corners(mat({ map: set('herringbone_parquet').map, normalMap: set('herringbone_parquet').normalMap, normalScale: new THREE.Vector2(0.5, 0.5), color: '#8f7f70', roughness: 0.38 }, 2.2, 0.45)), ceiling: corners(mat({ color: '#e8e0d2', roughness: 0.95 }, 0, 0.3)), trim: mat({ color: '#e6ddcd', roughness: 0.55 }, 0, 0.3),
    wall0: paint('#8d8571', 0.22), wall1: paint('#2f414b', 0.34), wall2: paint('#38463b', 0.34), beam: mat({ ...set('walnut_veneer'), color: '#6b4d38' }, 1.6, 0.25), walnut: mat({ ...set('walnut_veneer'), color: '#8d7767', roughness: 0.62 }, 1.4, 0.45),
    marble: mat({ map: set('marble_01').map, roughness: 0.18 }, 1.6, 0.6), soot: mat({ color: '#0b0908', roughness: 1 }), runner: mat({ normalMap: set('wool_boucle').normalMap, color: '#451a1c', roughness: 1 }, 0.5, 0.2), rug: mat({ normalMap: set('wool_boucle').normalMap, color: '#a89c87', roughness: 1 }, 0.6, 0.22),
    pot: mat({ color: '#57534c', roughness: 0.8 }, 0, 0.3), books: ['#5b2320', '#22382f', '#2a3448', '#8a6a3a', '#cabd9f', '#3b2a22', '#6d4a2c', '#1c1d22'].map((color) => mat({ color, roughness: 0.8 }, 0, 0.25)),
    linen: mat({ color: '#cfc1a6', roughness: 0.95, side: THREE.DoubleSide }, 0, 0.3), gadget: mat({ color: '#0d0e11', roughness: 0.32, metalness: 0.4 }, 0, 0.6), metal: mat({ color: '#a9adb4', roughness: 0.32, metalness: 0.95 }, 0, 0.8), key: mat({ color: '#1c1e23', roughness: 0.5 }, 0, 0.5), slateGlass: mat({ color: '#1b1f27', roughness: 0.5 }, 0, 0.5),
    contact: new THREE.MeshBasicMaterial({ map: softBlob(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }),
    fire: new THREE.MeshBasicMaterial({ map: softBlob('rgba(255,170,70,1)', 'rgba(255,60,0,0)'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }),
    halo: new THREE.SpriteMaterial({ map: softBlob('rgba(255,205,140,.55)', 'rgba(255,180,90,0)'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }),
    screen: (t) => new THREE.MeshBasicMaterial({ map: t, toneMapped: false }), print: (t) => { const m = mat({ map: t, roughness: 0.6 }, 0, 0.3); return m; },
  };
  M.leaf.userData.noCast = true;

  // ---------- lights ----------
  const moon = new THREE.DirectionalLight('#93a6cf', 0.95);
  moon.position.set(-14, 17, 16); moon.target.position.set(0, 3, -2);
  moon.castShadow = true; moon.shadow.mapSize.setScalar(low ? 1024 : 2048); Object.assign(moon.shadow.camera, { left: -13, right: 13, top: 13, bottom: -11, near: 4, far: 48 }); moon.shadow.bias = -0.0004; moon.shadow.normalBias = 0.03; moon.shadow.radius = 4;
  const porch = new THREE.PointLight('#ffb870', 11, 14, 2); porch.position.set(0, 2.5, 2.3);
  const key = new THREE.PointLight('#fff', 1, 16, 2); key.castShadow = true; key.shadow.mapSize.setScalar(low ? 512 : 1024); key.shadow.bias = -0.002; key.shadow.normalBias = 0.03; key.shadow.radius = 5; key.shadow.camera.near = 0.5;
  const a = new THREE.PointLight('#fff', 1, 11, 2), b = new THREE.PointLight('#fff', 1, 11, 2);
  const spot = new THREE.SpotLight('#ffe2bd', 26, 9, 0.75, 0.8, 2);
  scene.add(moon, moon.target, porch, key, a, b, spot, spot.target);
  let lit = -1;
  const light = (f) => {
    if (f === lit) return;
    lit = f;
    const L = LIGHTS[f];
    [[key, L.key], [a, L.a], [b, L.b]].forEach(([l, v]) => { l.position.set(v[0], v[1], v[2]); l.intensity = v[3]; l.color.set(v[4]); });
    spot.position.set(...L.spot.slice(0, 3)); spot.target.position.set(...L.spot.slice(3)); spot.target.updateMatrixWorld();
    spot.angle = f ? 1.05 : 0.6;
    renderer.shadowMap.needsUpdate = true;
  };

  // ---------- house ----------
  const outside = new THREE.Group(); outside.add(buildExterior(M), buildGarden(M, low));
  const doors = buildDoor(M); outside.add(...doors);
  const floors = [0, 1, 2].map((f) => { const g = new THREE.Group(); g.add(buildFloor(M, f)); return g; });
  scene.add(outside, ...floors);
  const halo = (x, y, z, s, to) => { const h = new THREE.Sprite(M.halo); h.position.set(x, y, z); h.scale.setScalar(s); to.add(h); };

  const models = {};
  const load = (name) => (models[name] ??= gltf.loadAsync(`/house/m/${name}.glb`).then(({ scene: s }) => {
    s.traverse((o) => { if (!o.isMesh) return; o.castShadow = !o.material.transparent && !name.startsWith('Chandelier'); o.receiveShadow = true; o.material.envMap = room; o.material.envMapIntensity = 0.55; if (/chandelier.*glass|globe|lamp.*light/i.test(o.material.name)) { o.material.emissive = new THREE.Color('#ffc98a'); o.material.emissiveIntensity = 1.6; } if (/^desk_lamp_arm_01$/.test(o.material.name)) { o.material.map = null; o.material.color.set('#1a1b1e'); } if (/lens$/i.test(o.material.name)) { o.material.roughness = 0.05; o.material.envMapIntensity = 1.4; } });
    return s;
  }));
  const placer = (group, jobs) => (name, x, y, z, ry = 0, scale = 1) => {
    jobs.push(load(name).then((s) => {
      const o = s.clone(); o.position.set(x, 0, z); o.rotation.y = ry; o.scale.setScalar(scale); o.userData.y = y;
      group.add(o);
    }));
  };
  const furnish = async (f, fn) => {
    const jobs = [], g = new THREE.Group();
    fn(g, M, placer(g, jobs));
    await Promise.all(jobs);
    if (dead) return;
    g.children.forEach((o) => { if ('y' in o.userData) o.position.y = o.userData.y; });
    floors[f].add(g);
    await renderer.compileAsync(scene, camera).catch(() => {});
    renderer.shadowMap.needsUpdate = true; dirty = true;
  };

  // ---------- camera ----------
  const pose = {};
  let target = 0, now = 0, walked = 0, lastX = 0, lastZ = 0, doorAt = -1, view = [1, 1], kick = 0, floor = 0;
  const place = (t, dt) => {
    sample(t, pose);
    const step = Math.hypot(pose.x - lastX, pose.z - lastZ); lastX = pose.x; lastZ = pose.z;
    walked += Math.min(step, 0.5);
    const speed = dt ? Math.min(1, step / dt / 7) : 0;
    kick += (speed - kick) * Math.min(1, dt * 6);
    const bob = calm ? 0 : Math.sin(walked * 4.2) * 0.022 * Math.min(1, kick * 5);
    camera.position.set(pose.x, pose.y + bob, pose.z);
    camera.rotation.set(pose.pitch, pose.yaw, calm ? 0 : Math.sin(walked * 2.1) * 0.0035 * Math.min(1, kick * 5));
    const [w, h] = view, aspect = w / h;
    const across = aspect < 1 ? 50 : 74; // horizontal field of view, wide or tall screens
    const fov = Math.min(76, (2 * Math.atan(Math.tan((across * Math.PI) / 360) / aspect) * 180) / Math.PI);
    camera.fov = Math.max(38, fov) + (calm ? 0 : kick * 9);
    const wide = aspect > 1.05;
    camera.setViewOffset(w, h, wide ? -w * 0.15 * pose.shift : 0, wide ? 0 : h * (0.13 + 0.11 * smooth(0.8, 0, t)) * pose.shift, w, h);
    camera.updateProjectionMatrix();

    const open = smooth(DOOR[0], DOOR[1], t) * 1.72;
    if (Math.abs(open - doorAt) > 0.004) { doorAt = open; doors.forEach((d) => { d.rotation.y = -d.userData.side * open; }); renderer.shadowMap.needsUpdate = true; }
    floor = pose.y > 7.3 ? 2 : pose.y > 3.6 ? 1 : 0;
    light(floor);
    floors.forEach((g, i) => { g.visible = i === floor || (pose.z < 0 && pose.x > 2.5 && Math.abs(pose.y - 1.6 - i * 3.6) < 3.7); });
    outside.visible = true;
    porch.intensity = floor ? 0 : 11;
  };

  // ---------- loop: draws only while something changes ----------
  let raf = 0, last = 0, active = true, slow = 0, frames = 0;
  const loop = (time) => {
    raf = requestAnimationFrame(loop);
    const dt = Math.min(0.05, (time - last) / 1000); last = time;
    if (!active || !ready) return;
    const gap = target - now;
    if (Math.abs(gap) > 0.0008) {
      const pull = calm ? gap : gap * (1 - Math.exp(-dt * 5.5));
      now += calm ? gap : Math.sign(pull) * Math.min(Math.abs(pull), dt * 4.2);
      dirty = true;
      // Drop resolution if this device cannot keep up.
      if (dt > 0.03) slow++; frames++;
      if (frames > 50) { if (slow > 22 && ratio > 0.75) { ratio = Math.max(0.75, ratio * 0.8); renderer.setPixelRatio(ratio); renderer.setSize(view[0], view[1], false); } slow = frames = 0; }
    } else if (kick > 0.002) dirty = true;
    if (!dirty) return;
    dirty = false;
    place(now, dt);
    renderer.render(scene, camera);
    onMove(now);
  };

  const resize = () => { const r = canvas.parentElement.getBoundingClientRect(); view = [Math.max(1, r.width), Math.max(1, r.height)]; renderer.setSize(view[0], view[1], false); dirty = true; };
  const watch = new ResizeObserver(resize); watch.observe(canvas.parentElement);
  const seen = new IntersectionObserver(([e]) => { active = e.isIntersecting; dirty = true; }); seen.observe(canvas.parentElement);
  manager.onProgress = (_u, n, total) => { if (!ready) onProgress(n / total); };

  // Garden and ground floor first; the upper floors arrive while the visitor walks.
  (async () => {
    const sky = await new HDRLoader(manager).loadAsync('/house/sky.hdr');
    if (dead) return;
    sky.mapping = THREE.EquirectangularReflectionMapping;
    scene.background = sky; scene.backgroundIntensity = 0.17; scene.environment = pmrem.fromEquirectangular(sky).texture; scene.environmentIntensity = 0.22;
    const jobs = [], put = placer(outside, jobs);
    [-1, 1].forEach((s) => { put('street_lamp_02', s * 1.62, 2.05, 0.02, 0, 0.62); put('planter_box_01', s * 1.62, -0.03, 1.0, 0, 0.75); });
    [-1, 1].forEach((s) => halo(s * 1.62, 2.55, 0.45, 1.3, outside));
    await Promise.all([furnish(0, furnishGround), ...jobs]);
    if (dead) return;
    outside.children.forEach((o) => { if ('y' in o.userData) o.position.y = o.userData.y; });
    resize(); place(now, 0); renderer.shadowMap.needsUpdate = true; renderer.render(scene, camera);
    ready = true; dirty = true; onReady();
    await furnish(1, furnishStudio); await furnish(2, furnishAttic);
  })().catch((e) => { if (!dead) onReady(e); });

  raf = requestAnimationFrame(loop);
  return {
    go: (t) => { target = Math.min(LENGTH, Math.max(0, t)); },
    jump: (t) => { target = now = t; dirty = true; },
    info: () => ({ ...renderer.info.render, ratio, now }),
    dispose: () => {
      dead = true; cancelAnimationFrame(raf); watch.disconnect(); seen.disconnect();
      scene.traverse((o) => { o.geometry?.dispose(); [o.material].flat().forEach((m) => { if (!m) return; Object.values(m).forEach((v) => v?.isTexture && v.dispose()); m.dispose(); }); });
      pmrem.dispose(); renderer.dispose();
    },
  };
}
