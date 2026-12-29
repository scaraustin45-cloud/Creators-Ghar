import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { setSharpness } from './apps';
import { buildDoor, buildExterior, buildFloor, buildGarden, ROOM } from './architecture';
import { furnishGround, furnishStudio } from './interior';
import { fallOff, softBlob, setPhotos, windowGlow } from './screens';
import { createSky } from './sky';
import { DOOR, LENGTH, sample } from './timeline';


const SKY_SEEN = 2.3; // how far into the walk the open sky is still in view
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// One set of lamps that moves with the visitor. [x, y, z, strength, colour]
const LIGHTS = [
  { key: [-1.6, 2.2, -4.6, 21, '#ffcf9a'], a: [-0.85, 0.75, -8.8, 8, '#ff8a3c'], b: [3.4, 2.5, -6.6, 11, '#ffd9b0'], spot: [1.4, 3.2, -6.0, 1.95, 0.8, -7.5] },
  { key: [-0.8, 6.15, -5.0, 21, '#ffd9b0'], a: [-5.2, 5.6, -6.6, 9, '#ffcf9c'], b: [4.0, 6.0, -8.4, 11, '#ffe0bd'], spot: [-1.2, 6.8, -7.4, -1.2, 4.3, -9.3] },
  { key: [-1.2, 9.2, -5.6, 21, '#ffcf98'], a: [2.2, 9.1, -3.6, 5, '#ffd7a8'], b: [4.0, 9.4, -8.4, 11, '#ffe0bd'], spot: [-1.2, 10, -7.0, -1.2, 7.9, -9.2] },
];

export function createHouse(canvas, { onProgress, onReady, onMove, onWait, onSlow, low, calm }) {
  const born = performance.now();
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  const top = Math.min(window.devicePixelRatio || 1, low ? 1.5 : 1.75);
  let ratio = top;
  renderer.setPixelRatio(ratio);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.autoClear = false; renderer.info.autoReset = false;
  renderer.setClearColor(0, 0); // see-through where there is no house, so the sky behind can move on its own

  // Rooms and garden are lit separately, so no surface pays for lamps that never reach it.
  const indoor = new THREE.Scene(), outdoor = new THREE.Scene();
  indoor.fog = outdoor.fog = new THREE.Fog('#0d1424', 24, 70);
  const camera = new THREE.PerspectiveCamera(50, 1, 0.05, 160);
  camera.rotation.order = 'YXZ';

  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = pmrem.fromScene(new RoomEnvironment(), 0.03).texture;
  indoor.environment = room; indoor.environmentIntensity = 0.3;

  setSharpness(low ? 0.64 : 1);
  const manager = new THREE.LoadingManager();
  const images = new THREE.TextureLoader(manager), gltf = new GLTFLoader(manager).setMeshoptDecoder(MeshoptDecoder);
  let dead = false, dirty = true, ready = false;

  const picture = (url) => new Promise((done, fail) => { const i = new Image(); i.onload = () => done(i); i.onerror = () => fail(new Error(url)); i.src = url; });
  // Rooms cost megabytes, so they are only fetched once a visitor wants to come in.
  let openRooms;
  const invited = new Promise((r) => { openRooms = r; });
  const roomPictures = () => Promise.all([Promise.all([0, 1, 2, 3].map((i) => picture(`/house/peak${i}.webp`))), picture('/house/mrxetri.webp'), document.fonts?.load('118px Gloock').catch(() => {})]);
  const sky = createSky(canvas, manager, { low, calm });

  // ---------- materials ----------
  const map = (name, srgb) => { const t = images.load(`/house/t/${name}.webp`, () => { dirty = true; }); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = low ? 4 : 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  const cache = {}; // each texture is fetched once, and only if a material uses it
  const tex = (key, srgb) => (cache[key] ??= map(key, srgb));
  const set = (name) => ({ get map() { return tex(`${name}_d`, true); }, get normalMap() { return tex(`${name}_n`); }, get roughnessMap() { return tex(`${name}_r`); } });
  // Phones shade matte surfaces with a simpler model; gloss is kept where it shows.
  const mat = (opts, metres, inside, gloss) => {
    const matte = low && !gloss && !opts.metalness && (opts.roughness ?? 1) >= 0.5;
    if (matte) { opts = { ...opts }; delete opts.roughness; delete opts.roughnessMap; delete opts.metalness; }
    const m = matte ? new THREE.MeshLambertMaterial(opts) : new THREE.MeshStandardMaterial(opts);
    if (metres) m.userData.metres = metres;
    if (inside && !matte) { m.envMap = room; m.envMapIntensity = inside; }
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
  const grain = (name, k) => (low ? {} : { normalMap: set(name).normalMap, normalScale: new THREE.Vector2(k, k) }); // too fine to see on a phone
  const paint = (color, inside = 0.32) => corners(mat({ color, ...grain('painted_plaster_wall', 0.35), roughness: 0.82 }, 2.4, inside));
  const spill = softBlob('rgba(255,255,255,1)', 'rgba(255,255,255,0)');
  const M = {
    render: mat({ ...grain('painted_plaster_wall', 0.5), color: '#c9b795', roughness: 0.92 }, 2.4), stone: mat({ ...grain('painted_plaster_wall', 0.7), color: '#b9ad97', roughness: 0.88 }, 1.1),
    slate: mat({ ...set('grey_roof_tiles_02'), color: '#8b8d92' }, 2.4), lead: mat({ color: '#5b626e', roughness: 0.5, metalness: 0.6 }), clay: mat({ color: '#8d4b34', roughness: 0.9 }),
    frame: mat({ color: '#ece6d8', roughness: 0.45 }), shutter: mat({ color: '#2c3230', roughness: 0.5 }), iron: mat({ color: '#15161a', roughness: 0.42, metalness: 0.75 }), lacquer: mat({ color: '#0c211d', roughness: 0.36, metalness: 0.05 }),
    brass: mat({ color: '#c99a4b', roughness: 0.24, metalness: 1 }), grass: mat({ ...set('leafy_grass'), color: '#8a9a70' }, 2.2), cobble: mat({ ...set('cobblestone_floor_08'), color: '#b5aca0' }, 2.2),
    glass: new THREE.MeshStandardMaterial({ color: '#b9c8d8', roughness: 0.04, metalness: 0.1, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide }),
    glow: new THREE.MeshBasicMaterial({ map: windowGlow(), color: new THREE.Color(1.5, 1.25, 1) }),
    leaf: mat({ vertexColors: true, roughness: 0.75, side: THREE.DoubleSide }), under: mat({ color: '#0c120a', roughness: 1 }), bark: mat({ color: '#2f2117', roughness: 1 }),
    parquet: corners(mat({ map: set('herringbone_parquet').map, normalMap: set('herringbone_parquet').normalMap, normalScale: new THREE.Vector2(0.5, 0.5), color: '#7a6758', roughness: 0.3 }, 2.2, 0.55)), ceiling: corners(mat({ color: '#b5ab9c', roughness: 0.95 }, 0, 0.3)), trim: mat({ color: '#e6ddcd', roughness: 0.55 }, 0, 0.3),
    wall0: paint('#3d3733', 0.3), wall1: paint('#22323d', 0.34), wall2: paint('#26352c', 0.34), beam: mat({ ...set('walnut_veneer'), color: '#6b4d38' }, 1.6, 0.25), walnut: mat({ ...set('walnut_veneer'), color: '#7d5c45', roughness: 0.56 }, 1.4, 0.4, true),
    gilt: mat({ color: '#c79a55', roughness: 0.34, metalness: 0.9 }, 0, 0.75), body: mat({ color: '#131417', roughness: 0.62 }, 0, 0.6, true), rubber: mat({ color: '#0c0d0f', roughness: 0.86 }, 0, 0.4), shell: mat({ color: '#a3a7ab', roughness: 0.42 }, 0, 0.7, true), accent: mat({ color: '#d8401f', roughness: 0.45 }, 0, 0.6, true), glassy: mat({ color: '#1c1a33', roughness: 0.06, metalness: 1 }, 0, 1.9), lamp: new THREE.MeshBasicMaterial({ color: '#f0a040' }),
    cove: new THREE.MeshBasicMaterial({ map: fallOff(), color: '#8a5a2c', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }),
    wash: (color) => new THREE.MeshBasicMaterial({ map: spill, color: new THREE.Color(color).multiplyScalar(0.55), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }),
    marble: mat({ map: set('marble_01').map, roughness: 0.18 }, 1.6, 0.6), soot: mat({ color: '#0b0908', roughness: 1 }), runner: mat({ ...grain('wool_boucle', 1), color: '#451a1c', roughness: 1 }, 0.5, 0.2), rug: mat({ ...grain('wool_boucle', 1), color: '#a89c87', roughness: 1 }, 0.6, 0.22),
    pot: mat({ color: '#57534c', roughness: 0.8 }, 0, 0.3), books: ['#5b2320', '#22382f', '#2a3448', '#8a6a3a', '#cabd9f', '#3b2a22', '#6d4a2c', '#1c1d22'].map((color) => mat({ color, roughness: 0.8 }, 0, 0.25)),
    chalk: mat({ color: '#d9d2c4', roughness: 0.5 }, 0, 0.3, true), chalkBack: mat({ color: '#b9b1a2', roughness: 0.8 }, 0, 0.25), led: new THREE.MeshBasicMaterial({ color: '#ffe9c8' }), linen: mat({ color: '#cfc1a6', roughness: 0.95, side: THREE.DoubleSide }, 0, 0.3), gadget: mat({ color: '#0d0e11', roughness: 0.32, metalness: 0.4 }, 0, 0.6), metal: mat({ color: '#a9adb4', roughness: 0.32, metalness: 0.95 }, 0, 0.8), key: mat({ color: '#1c1e23', roughness: 0.5 }, 0, 0.5), slateGlass: mat({ color: '#1b1f27', roughness: 0.5 }, 0, 0.5),
    contact: new THREE.MeshBasicMaterial({ map: softBlob(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }),
    soft: new THREE.MeshBasicMaterial({ map: softBlob('rgba(30,22,14,.62)', 'rgba(30,22,14,0)'), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }),
    fire: new THREE.MeshBasicMaterial({ map: softBlob('rgba(255,170,70,1)', 'rgba(255,60,0,0)'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }),
    halo: new THREE.SpriteMaterial({ map: softBlob('rgba(255,205,140,.55)', 'rgba(255,180,90,0)'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }),
    screen: (t) => new THREE.MeshBasicMaterial({ map: t, toneMapped: false }), print: (t) => { const m = mat({ map: t, color: '#a8a39b', roughness: 0.6 }, 0, 0.3); return m; },
  };
  M.leaf.userData.noCast = true;
  // The garden gets its own copies: a material shared by both scenes would be set up twice per frame.
  const G = Object.fromEntries(Object.entries(M).map(([k, m]) => [k, m.isMaterial ? m.clone() : m]));

  // ---------- lights ----------
  const moon = new THREE.DirectionalLight('#8ea6dc', 0.8);
  moon.position.set(-14, 17, 16); moon.target.position.set(0, 3, -2);
  moon.castShadow = true; moon.shadow.mapSize.setScalar(low ? 1024 : 2048); Object.assign(moon.shadow.camera, { left: -13, right: 13, top: 13, bottom: -11, near: 4, far: 48 }); moon.shadow.bias = -0.0004; moon.shadow.normalBias = 0.03; moon.shadow.radius = 4; moon.shadow.autoUpdate = false;
  const porch = new THREE.PointLight('#ffb870', 11, 14, 2); porch.position.set(0, 2.5, 2.3);
  // Each floor keeps its own main lamp, so its shadows are drawn once and never again.
  const keys = LIGHTS.map(({ key: [x, y, z, power, color] }) => {
    const l = new THREE.PointLight(color, power, 16, 2); l.position.set(x, y, z); l.visible = false;
    l.castShadow = true; l.shadow.mapSize.setScalar(low ? 512 : 1024); l.shadow.bias = -0.002; l.shadow.normalBias = 0.03; l.shadow.radius = 5; l.shadow.camera.near = 0.5; l.shadow.autoUpdate = false;
    return l;
  });
  const a = new THREE.PointLight('#fff', 1, 11, 2), b = new THREE.PointLight('#fff', 1, 11, 2);
  const spot = new THREE.SpotLight('#ffe2bd', 26, 9, 0.75, 0.8, 2);
  outdoor.add(moon, moon.target, porch, new THREE.HemisphereLight('#5f78b4', '#141a22', 0.75)); outdoor.environment = room; outdoor.environmentIntensity = 0.07; indoor.add(...keys, a, b, spot, spot.target);
  let lit = -1;
  const light = (f) => {
    if (f === lit) return;
    lit = f;
    const L = LIGHTS[f];
    keys.forEach((l, i) => { l.visible = i === f; });
    [[a, L.a], [b, L.b]].forEach(([l, v]) => { l.position.set(v[0], v[1], v[2]); l.intensity = v[3]; l.color.set(v[4]); });
    spot.position.set(...L.spot.slice(0, 3)); spot.target.position.set(...L.spot.slice(3)); spot.target.updateMatrixWorld();
    spot.angle = f ? 1.05 : 0.6;
  };

  // ---------- house ----------
  const outside = new THREE.Group(); outside.add(buildExterior(G), buildGarden(G, low));
  const doors = buildDoor(G); outside.add(...doors);
  const floors = [0, 1, 2].map((f) => { const g = new THREE.Group(); if (f === 0) g.add(buildFloor(M, f)); return g; });
  outdoor.add(outside); indoor.add(...floors);
  const halo = (x, y, z, s, to) => { const h = new THREE.Sprite(M.halo); h.position.set(x, y, z); h.scale.setScalar(s); to.add(h); };

  const models = {};
  const load = (name) => (models[name] ??= gltf.loadAsync(`/house/m/${name}.glb`).then(({ scene: s }) => {
    s.traverse((o) => { if (!o.isMesh) return;
      // Refracting glass makes three.js draw the whole scene twice, so it becomes plain clear glass.
      if (o.material.transmission > 0) { o.material.transmission = 0; o.material.transparent = true; o.material.opacity = 0.22; o.material.depthWrite = false; }
      o.castShadow = !o.material.transparent && !name.startsWith('Chandelier'); o.receiveShadow = true; o.material.envMap = room; o.material.envMapIntensity = 0.55; if (/^(cam_|gearwall|pc_)/.test(name)) { o.material.envMapIntensity = /^pc_(gaming|rgbkeys|tower|krk|razer|wacom|keys|pen)/.test(name) ? 0.45 : 0.95; return; } if (/chandelier.*glass|globe|lamp.*light/i.test(o.material.name)) { o.material.emissive = new THREE.Color('#ffc98a'); o.material.emissiveIntensity = 1.6; } if (/^desk_lamp_arm_01$/.test(o.material.name)) { o.material.map = null; o.material.color.set('#1a1b1e'); } if (/lens$/i.test(o.material.name)) { o.material.color.set('#080b12'); o.material.opacity = 0.5; o.material.roughness = 0.05; o.material.envMapIntensity = 1; } });
    return s;
  }));
  const placer = (group, jobs) => {
    const put = (name, x, y, z, ry = 0, scale = 1, image = null) => { // `image` lights up the model's own display
      jobs.push(load(name).then((s) => {
        const o = s.clone(); o.position.set(x, 0, z); o.rotation.y = ry; o.scale.setScalar(scale); o.userData.y = y;
        if (image) o.traverse((m) => { if (m.isMesh && m.material.name === 'screen') { m.material = M.screen(image); m.castShadow = false; } });
        group.add(o);
      }));
    };
    // Many copies of the parts of one model, each part drawn in a single go. `spots` maps a part to its placements.
    put.many = (name, spots) => {
      jobs.push(load(name).then((s) => {
        s.updateMatrixWorld(true);
        s.traverse((o) => {
          const list = o.isMesh && (spots[o.name] ?? spots[o.parent?.name]); if (!list?.length) return;
          const all = new THREE.InstancedMesh(o.geometry, o.material, list.length);
          list.forEach((m, i) => all.setMatrixAt(i, m.clone().multiply(o.matrixWorld)));
          all.receiveShadow = true; group.add(all);
        });
      }));
    };
    put.light = low;
    return put;
  };
  const furnish = async (f, fn) => {
    const jobs = [], g = new THREE.Group();
    if (f) { g.add(buildFloor(M, f)); await pause(); }
    fn(g, M, placer(g, jobs));
    await Promise.all(jobs);
    if (dead) return;
    g.children.forEach((o) => { if ('y' in o.userData) o.position.y = o.userData.y; });
    g.updateMatrixWorld(true);
    floors[f].add(g);
    if (f === 0) g.children.forEach((o) => { const s = new THREE.Box3().setFromObject(o).getSize(new THREE.Vector3()); if (Math.max(s.x, s.y, s.z) < (low ? 1 : 0.35)) trinkets.push(o); });
    await renderer.compileAsync(indoor, camera).catch(() => {});
    if (dead) return;
    // Hand pictures to the graphics chip one per frame, then rehearse the floor in a single hidden pixel.
    const pictures = new Set();
    floors[f].traverse((o) => [o.material].flat().forEach((m) => m && Object.values(m).forEach((v) => v?.isTexture && v !== room && pictures.add(v))));
    pictures.forEach((t) => warm.push(() => renderer.initTexture(t)));
    warm.push(() => rehearse(f), () => { furnished = f + 1; });
    dirty = true;
  };

  const pause = () => new Promise((r) => setTimeout(r, 30));
  // How far a visitor can walk while rooms are still arriving: the closed door, then the foot of the stairs.
  const GATES = [1.25, 5.8, LENGTH];
  let furnished = 0, waiting = false;
  const trinkets = []; // ornaments too small to see from the garden
  const warm = [], scout = new THREE.PerspectiveCamera(100, 1, 0.05, 60);
  const show = (f) => floors.forEach((g, i) => { g.visible = i === f; });
  const rehearse = (f) => {
    const before = lit, [x, y, z] = LIGHTS[f].key;
    light(f); show(f); keys[f].shadow.needsUpdate = true;
    renderer.setScissorTest(true); renderer.setScissor(0, 0, 1, 1);
    [0, Math.PI].forEach((turn) => { scout.position.set(x, y, z); scout.rotation.set(-0.3, turn, 0, 'YXZ'); scout.updateMatrixWorld(); renderer.render(indoor, scout); });
    renderer.setScissorTest(false);
    if (before >= 0) light(before);
    dirty = true;
  };
  const draw = () => { renderer.info.reset(); renderer.clear(); renderer.render(indoor, camera); renderer.render(outdoor, camera); };

  // ---------- camera ----------
  const pose = {};
  let target = 0, now = 0, walked = 0, lastX = 0, lastZ = 0, doorAt = -1, shadeAt = -9, close = true, view = [1, 1], kick = 0, floor = 0;
  let clear = 0; // share of a tall screen left free above the headline
  const peak = new THREE.Vector3();
  const seat = (w, h, t) => { // on tall screens, fit the whole house above the headline
    const lift = smooth(0.95, 0.1, t);
    if (!clear || !lift) return 0;
    camera.clearViewOffset(); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    const at = (x, y, z) => (1 - peak.set(x, y, z).project(camera).y) / 2;
    const roof = Math.min(at(4.9, 13.4, -6), at(-4.9, 13.4, -6)), base = Math.max(at(6.8, -0.4, 0.9), at(-6.8, -0.4, 0.9)), room = clear - 0.015 - 84 / h;
    const zoom = Math.min(1, Math.max(0.45, room / (base - roof)));
    camera.fov += ((2 * Math.atan(Math.tan((camera.fov * Math.PI) / 360) / zoom) * 180) / Math.PI - camera.fov) * lift;
    return (0.5 + (base - 0.5) * zoom - (clear - 0.015)) * h * lift;
  };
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
    if (!wide && t > 2) { const back = 0.3 * pose.shift; camera.position.x += Math.sin(pose.yaw) * back; camera.position.z += Math.cos(pose.yaw) * back; }
    const raise = wide ? 0 : seat(w, h, t) + h * 0.13 * pose.shift * smooth(1.4, 2.4, t);
    camera.setViewOffset(w, h, wide ? -w * 0.15 * pose.shift : 0, raise, w, h);
    camera.updateProjectionMatrix();

    const open = smooth(DOOR[0], DOOR[1], t) * 1.72;
    if (Math.abs(open - doorAt) > 0.004) { doorAt = open; doors.forEach((d) => { d.rotation.y = -d.userData.side * open; }); }
    // The moonlit garden is redrawn for the door's shadow alone, so phones only do it when the door comes to rest.
    if (Math.abs(open - shadeAt) > (low ? 1.7 : 0.03)) { shadeAt = open; moon.shadow.needsUpdate = true; }
    floor = pose.y > 7.3 ? 2 : pose.y > 3.6 ? 1 : 0;
    light(floor);
    floors.forEach((g, i) => { g.visible = i === floor || (pose.z < 0 && pose.x > 2.5 && Math.abs(pose.y - 1.6 - i * 3.6) < 3.7); });
    const near = pose.z < 5; if (near !== close) { close = near; trinkets.forEach((o) => { o.visible = near; }); }
    porch.intensity = floor ? 0 : 11;
  };

  // Draws the garden a few times and waits for the graphics chip to finish, before any room is downloaded.
  const canKeepUp = () => {
    const gl = renderer.getContext(), pixel = new Uint8Array(4);
    let best = Infinity;
    for (let i = 0; i < 4; i++) { // the first go also prepares the materials
      const start = performance.now();
      draw(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
      const took = performance.now() - start;
      if (i) best = Math.min(best, took);
      if (i && took > 200) break;
    }
    return best < 26;
  };

  // ---------- loop: draws only while something changes ----------
  const finest = Math.min(window.devicePixelRatio || 1, low ? 2.5 : 2);
  let rest = 0, sharp = false, turned = 0, pace = 0;
  let raf = 0, last = 0, active = true, spent = 0, frames = 0, before = 0, settled = false, slow = 0;
  // Trades sharpness for smoothness, and gives it back if sharpness was not the problem.
  const tune = (dt) => {
    spent += dt; frames++;
    if (frames < 24) return;
    const mean = spent / frames; spent = frames = 0;
    slow = mean > 0.034 ? slow + 1 : 0; // under 30 pictures a second, three times in a row
    if (slow > 2) { slow = -999; if (onSlow()) return; }
    if (settled) return;
    const set_ = (r) => { ratio = r; renderer.setPixelRatio(r); };
    if (before && mean > before * 0.93) { set_(Math.min(top, ratio / 0.82)); settled = true; return; }
    before = 0;
    if (mean > 0.0195 && ratio > 0.95) { before = mean; set_(Math.max(0.95, ratio * 0.82)); }
  };
  const loop = (time) => {
    raf = requestAnimationFrame(loop);
    const dt = Math.min(0.05, (time - last) / 1000); last = time;
    if (!active || !ready) return;
    if (warm.length) warm.shift()();
    const drift = !calm && now < SKY_SEEN && time - turned > 30; // the Earth keeps turning while the visitor stands in the garden
    const goal = Math.min(target, GATES[furnished]), held = target > goal + 0.05;
    if (held !== waiting) { waiting = held; onWait(held); }
    const gap = goal - now, moving = Math.abs(gap) > 0.0008;
    // Standing still costs nothing, so use the screen's full sharpness; drop back the moment they walk.
    if (moving) { rest = time; if (sharp) { sharp = false; renderer.setPixelRatio(ratio); } } else if (!sharp && time - rest > 160 && !warm.length) { sharp = true; if (finest > ratio) { renderer.setPixelRatio(finest); dirty = true; } }
    if (moving) {
      // Eases away and eases in, so one scroll feels like one smooth walk to the next stop.
      if (calm) now = goal;
      else {
        const w = 2 / 0.34, x = w * dt, fade = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x), reach = Math.max(-1.7, Math.min(1.7, -gap)), push = (pace + w * reach) * dt;
        const next = now - reach + (reach + push) * fade; pace = (pace - w * push) * fade;
        if (next > goal === gap > 0) { now = goal; pace = 0; } else now = next;
      }
      dirty = true;
      if (!warm.length) tune(dt);
    } else if (kick > 0.002) dirty = true;
    if (!dirty) { if (drift) { sky.draw(camera, Math.min(0.1, (time - turned) / 1000)); turned = time; } return; }
    dirty = false;
    place(now, dt);
    draw(); sky.draw(camera, Math.min(0.1, (time - turned) / 1000)); turned = time;
    onMove(now);
  };

  const resize = () => { const r = canvas.parentElement.getBoundingClientRect(); if (!r.width) return; // another phone screen is open
    view = [Math.max(1, r.width), Math.max(1, r.height)]; renderer.setSize(view[0], view[1], false); sky.resize(view[0], view[1]); dirty = true; };
  const watch = new ResizeObserver(resize); watch.observe(canvas.parentElement);
  const seen = new IntersectionObserver(([e]) => { active = e.isIntersecting; dirty = true; }); seen.observe(canvas.parentElement);
  manager.onProgress = (_u, n, total) => { if (!ready) onProgress(n / total); };

  // The house from the garden first; rooms arrive floor by floor behind the closed door.
  (async () => {
    await sky.loaded;
    if (dead) return;
    const jobs = [], put = placer(outside, jobs);
    [-1, 1].forEach((s) => { put('street_lamp_02', s * 1.62, 2.05, 0.02, 0, 0.62); put('planter_box_01', s * 1.62, -0.03, 1.0, 0, 0.75); });
    [-1, 1].forEach((s) => halo(s * 1.62, 2.55, 0.45, 1.3, outside));
    await Promise.all(jobs);
    if (dead) return;
    outside.children.forEach((o) => { if ('y' in o.userData) o.position.y = o.userData.y; });
    await renderer.compileAsync(outdoor, camera).catch(() => {});
    if (dead) return;
    moon.shadow.needsUpdate = true; resize(); place(now, 0); draw(); sky.draw(camera, 0);
    if ((built > (low ? 850 : 1100) || !canKeepUp()) && onSlow()) return; // the visitor gets pictures instead, and no room is downloaded
    ready = true; dirty = true; onReady();
    await invited;
    const [shots, mark] = await roomPictures();
    if (dead) return;
    setPhotos(shots, mark);
    await pause(); await furnish(0, furnishGround); await furnish(1, furnishStudio);
  })().catch((e) => { if (!dead) onReady(e); });

  const built = performance.now() - born; // how long this processor needed to put the house together
  raf = requestAnimationFrame(loop);
  return {
    openRooms: () => openRooms(),
    go: (t) => { target = Math.min(LENGTH, Math.max(0, t)); },
    clearance: (share) => { clear = share; dirty = true; },
    rooms: () => furnished,
    jump: (t) => { target = now = t; pace = 0; dirty = true; },
    info: () => ({ ...renderer.info.render, ratio, now, sky: sky.clock() }),
    dispose: () => {
      dead = true; cancelAnimationFrame(raf); watch.disconnect(); seen.disconnect();
      [indoor, outdoor].forEach((scene) => scene.traverse((o) => { o.geometry?.dispose(); [o.material].flat().forEach((m) => { if (!m) return; Object.values(m).forEach((v) => v?.isTexture && v.dispose()); m.dispose(); }); }));
      pmrem.dispose(); renderer.dispose(); renderer.forceContextLoss(); sky.dispose();
    },
  };
}
