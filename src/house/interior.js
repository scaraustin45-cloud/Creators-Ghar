import * as THREE from 'three';
import { Bag, foliage } from './architecture';
import { gearWall, gorillapod } from './gear';
import { apps } from './apps';
import { screens } from './screens';

const HALF = Math.PI / 2;

// Coloured light behind a screen, washing the wall.
function backlight(group, M, color, x, y, z, ry, w, h) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), M.wash(color)); m.position.set(x, y, z); m.rotation.y = ry; group.add(m); }
const bulb = (group, M, x, y, z, size) => { const s = new THREE.Sprite(M.halo); s.position.set(x, y, z); s.scale.setScalar(size); group.add(s); };

// A flat slab with rounded corners, standing on y = 0 with its face at z = 0.
function slab(w, h, d, r) {
  const s = new THREE.Shape(), x = w / 2, e = 0.0012, k = r - e;
  s.moveTo(-x + r, e); s.lineTo(x - r, e); s.absarc(x - r, r, k, -HALF, 0); s.lineTo(x - e, h - r); s.absarc(x - r, h - r, k, 0, HALF); s.lineTo(-x + r, h - e); s.absarc(-x + r, h - r, k, HALF, Math.PI); s.lineTo(-x + e, r); s.absarc(-x + r, r, k, Math.PI, Math.PI * 1.5);
  return new THREE.ExtrudeGeometry(s, { depth: d - e * 2, bevelThickness: e, bevelSize: e, bevelSegments: 2, curveSegments: 10 }).translate(0, 0, e - d);
}
// Metal body, black glass, lit screen. `rim` is the black border; returns the leaning frame for extras.
function device(b, group, M, image, x, y, z, ry, lean, w, h, d, r, rim) {
  const frame = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(-lean, ry, 0, 'YXZ')).setPosition(x, y, z);
  b.frame = frame; b.add(M.metal, slab(w, h, d, r)); b.add(M.gadget, slab(w - 0.005, h - 0.005, 0.003, r - 0.0025), 0, 0.0025, 0.0014); b.frame = null;
  const lit = new THREE.Mesh(new THREE.ShapeGeometry(corners(w - rim * 2, h - rim * 2, Math.max(0.004, r - rim)), 10), M.screen(image)), p = lit.geometry.attributes.position, uv = lit.geometry.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / (w - rim * 2) + 0.5, p.getY(i) / (h - rim * 2) + 0.5);
  lit.applyMatrix4(frame.clone().multiply(new THREE.Matrix4().makeTranslation(0, h / 2, 0.0024))); group.add(lit);
  return frame;
}
const corners = (w, h, r) => { const s = new THREE.Shape(), x = w / 2, y = h / 2; s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.absarc(x - r, -y + r, r, -HALF, 0); s.lineTo(x, y - r); s.absarc(x - r, y - r, r, 0, HALF); s.lineTo(-x + r, y); s.absarc(-x + r, y - r, r, HALF, Math.PI); s.lineTo(-x, -y + r); s.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5); return s; };
function phone(b, group, M, image, x, y, z, ry) {
  b.frame = device(b, group, M, image, x, y + 0.02, z, ry, 0.24, 0.153, 0.316, 0.012, 0.023, 0.0055);
  b.box(M.metal, 0.002, 0.034, 0.005, 0.0772, 0.225, -0.006); b.box(M.metal, 0.07, 0.007, 0.03, 0, -0.0035, -0.001); b.box(M.metal, 0.034, 0.17, 0.006, 0, 0.082, -0.016); // side key, ledge, spine
  b.frame = new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z); b.add(M.metal, new THREE.CylinderGeometry(0.056, 0.058, 0.008, 40), 0, 0.004, -0.02); b.box(M.metal, 0.034, 0.02, 0.008, 0, 0.014, -0.012); b.frame = null;
}
function tablet(b, group, M, image, x, y, z, ry, w, h) {
  const lean = 0.36; b.frame = device(b, group, M, image, x, y + 0.012, z, ry, lean, w, h, 0.0125, 0.024, 0.017);
  b.add(M.glassy, new THREE.CylinderGeometry(0.0028, 0.0028, 0.001, 18), 0, h - 0.0088, 0.0022, 0, HALF); b.add(M.metal, slab(0.05, 0.004, 0.004, 0.0019), w / 2 - 0.07, h - 0.001, -0.004); // camera, power key
  b.frame = new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z);
  b.add(M.key, slab(w + 0.006, 0.17, 0.006, 0.012), 0, 0, -0.215, 0, 0.46); b.box(M.key, w + 0.006, 0.006, 0.25, 0, 0.003, -0.09); b.box(M.key, w + 0.006, 0.016, 0.008, 0, 0.008, 0.014); // folio case
  b.add(M.linen, new THREE.CylinderGeometry(0.0045, 0.0045, 0.17, 18), 0.03, 0.0048, 0.12, 0.12, 0, HALF); b.add(M.metal, new THREE.CylinderGeometry(0.0045, 0.0012, 0.016, 18), -0.0624, 0.0048, 0.1312, 0.12, 0, -HALF); b.frame = null; // pencil
}

// The light a lit display throws on the wall behind it and on the desk in front.
function aura(group, M, color, x, top, z, ry, w) {
  const s = Math.sin(ry), c = Math.cos(ry); backlight(group, M, color, x - 0.33 * s, top + 0.2 + w * 0.28, z - 0.33 * c, ry, w * 2.7, w * 1.7);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w * 1.5, 0.8), M.wash(color)); m.material.opacity = 0.42; m.rotation.set(-HALF, 0, ry); m.position.set(x + 0.2 * s, top + 0.006, z + 0.2 * c); m.renderOrder = 2; group.add(m);
}

// A sheet of coloured light: flat on a desk, or upright when `up` is given.
function glow(group, M, color, x, y, z, w, h, strength, up) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), M.wash(color)); m.material.color.multiplyScalar(strength); if (up === undefined) m.rotation.x = -HALF; else m.rotation.y = up; m.position.set(x, y, z); m.renderOrder = 2; group.add(m); }

// The gaming PC: light from its fans fills the case and spills over the desk and the wall.
function gamingPC(group, M, put, x, y, z, ry, k) {
  const s = Math.sin(ry), c = Math.cos(ry), at = (dx, dz) => [x + (dx * c + dz * s) * k, z + (dz * c - dx * s) * k];
  put('pc_tower', x, y, z, ry, k); contact(group, M, x, y, z, 0.42 * k, 0.72 * k, ry, M.soft);
  [['#b01cff', 0.33, -0.13, 0.5, 1.1], ['#0a7dff', 0.3, 0.12, 0.5, 1]].forEach(([color, dy, dz, size, power]) => { const [gx, gz] = at(0.045, dz); glow(group, M, color, gx, y + dy * k, gz, size * k, size * k, power, ry - HALF); });
  const [ax, az] = at(-0.3, 0.02), [bx, bz] = at(0.02, 0.42); glow(group, M, '#c81cff', ax, y + 0.007, az, 0.75 * k, 0.8 * k, 0.75); glow(group, M, '#14a8ff', bx, y + 0.008, bz, 0.7 * k, 0.6 * k, 0.7);
  backlight(group, M, '#a22cff', x + 0.08, y + 0.4, -9.74, 0, 1.7, 1.5);
}

// Walnut desk on black steel legs.
function desk(b, M, x, y, z, ry, w = 2.0, d = 0.85, top = M.walnut) {
  const s = Math.sin(ry), c = Math.cos(ry), put = (m, bw, bh, bd, dx, dy, dz) => b.box(m, bw, bh, bd, x + dx * c + dz * s, y + dy, z - dx * s + dz * c, ry);
  put(top, w, 0.045, d, 0, 0.7375, 0);
  [-1, 1].forEach((k) => { [-1, 1].forEach((e) => put(M.iron, 0.045, 0.715, 0.045, k * (w / 2 - 0.08), 0.3575, e * (d / 2 - 0.07))); put(M.iron, 0.045, 0.045, d - 0.14, k * (w / 2 - 0.08), 0.03, 0); });
  put(M.iron, w - 0.2, 0.04, 0.03, 0, 0.69, -d / 2 + 0.07);
  put(top, 0.5, 0.15, d - 0.16, w / 2 - 0.36, 0.64, 0); put(M.brass, 0.12, 0.012, 0.018, w / 2 - 0.36, 0.64, d / 2 - 0.07);
}

function picture(group, b, M, image, x, y, z, ry, w, h) {
  const s = Math.sin(ry), c = Math.cos(ry), put = (m, bw, bh, dx, dy, dz, bd) => b.box(m, bw, bh, bd, x + dx * c + dz * s, y + dy, z - dx * s + dz * c, ry);
  [-1, 1].forEach((k) => { put(M.brass, 0.035, h + 0.07, k * (w / 2 + 0.0175), 0, 0.02, 0.04); put(M.brass, w, 0.035, 0, k * (h / 2 + 0.0175), 0.02, 0.04); });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), M.print(image));
  mesh.position.set(x + 0.012 * s, y, z + 0.012 * c); mesh.rotation.y = ry; mesh.receiveShadow = true; group.add(mesh);
}

function rug(b, M, x, y, z, w, d, mat = M.rug) { b.box(mat, w, 0.018, d, x, y + 0.009, z); if (mat === M.rug) [-1, 1].forEach((k) => { b.box(M.runner, w - 0.2, 0.004, 0.05, x, y + 0.019, z + k * (d / 2 - 0.12)); b.box(M.runner, 0.05, 0.004, d - 0.2, x + k * (w / 2 - 0.12), y + 0.019, z); }); }

// Walnut bookcase filled with cloth-bound books.
function bookcase(b, M, x, y, z, seed, w = 1.5, h = 2.35) {
  let n = seed; const r = () => { n = (n * 16807) % 2147483647; return n / 2147483647; };
  [-1, 1].forEach((k) => b.box(M.walnut, 0.04, h, 0.32, x + k * (w / 2 - 0.02), y + h / 2, z)); b.box(M.walnut, w, h, 0.02, x, y + h / 2, z - 0.15); b.box(M.walnut, w + 0.08, 0.05, 0.36, x, y + h + 0.02, z + 0.01);
  for (let i = 0; i < 6; i++) {
    const sy = y + 0.1 + i * ((h - 0.12) / 6); b.box(M.walnut, w - 0.06, 0.03, 0.3, x, sy, z); b.box(M.brass, w - 0.08, 0.006, 0.006, x, sy, z + 0.152);
    let bx = x - w / 2 + 0.06; const stop = x + w / 2 - 0.08 - r() * 0.35;
    while (bx < stop) { const t = 0.018 + r() * 0.03, bh = 0.2 + r() * 0.1, lean = r() > 0.93 ? 0.14 : 0; b.box(M.books[Math.floor(r() * M.books.length)], t, bh, 0.17 + r() * 0.05, bx + t / 2, sy + 0.015 + bh / 2, z + 0.02, 0, 0, lean); bx += t + 0.0015 + lean * 0.12; }
  }
}

// Indoor olive tree in a stone pot.
function tree(b, group, M, x, y, z, h = 1.9, count = 4200) {
  b.add(M.pot, new THREE.CylinderGeometry(0.21, 0.15, 0.36, 28), x, y + 0.18, z); b.add(M.under, new THREE.CylinderGeometry(0.19, 0.19, 0.01, 24), x, y + 0.355, z);
  b.add(M.bark, new THREE.CylinderGeometry(0.014, 0.026, h * 0.62, 8), x, y + 0.35 + h * 0.3, z, 0, 0.03, 0.03);
  [[0.2, 0.5], [2.4, 0.42], [4.3, 0.55]].forEach(([a, t]) => b.add(M.bark, new THREE.CylinderGeometry(0.006, 0.012, 0.6, 6), x + Math.cos(a) * 0.13, y + h * 0.68, z + Math.sin(a) * 0.13, 0, Math.sin(a) * t, -Math.cos(a) * t));
  const R = Math.random;
  group.add(foliage(M.leaf, count, (p, n) => { const a = R() * 6.283, u = R(), k = Math.floor(R() * 7); n.set(Math.cos(a), R() - 0.2, Math.sin(a)).normalize(); p.set(x + Math.cos(k * 0.9) * 0.2 + n.x * 0.24 * u, y + h * 0.72 + (k % 4) * 0.15 + (R() - 0.5) * 0.3, z + Math.sin(k * 0.9) * 0.2 + n.z * 0.24 * u); return 1.15; }, 0.021));
}

// Soft contact shadow that grounds each object.
function contact(group, M, x, y, z, w, d, ry = 0, mat = M.contact) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat);
  m.rotation.set(-HALF, 0, ry); m.position.set(x, y + 0.004, z); m.renderOrder = 1; group.add(m);
}

export function furnishGround(group, M, put) {
  const b = new Bag();
  // Lounge: television on the left wall, sofa facing the entrance
  put('modern_wooden_cabinet', -6.5, 0, -5.0, HALF);
  b.box(M.gadget, 0.035, 1.12, 1.96, -6.74, 1.62, -5.0);
  const tv = new THREE.Mesh(new THREE.PlaneGeometry(1.92, 1.08), M.screen(screens.tv())); tv.position.set(-6.72, 1.62, -5.0); tv.rotation.y = HALF; group.add(tv);
  backlight(group, M, '#1f8fe6', -6.775, 1.62, -5.0, HALF, 4.2, 2.9);
  rug(b, M, -4.2, 0, -5.5, 3.9, 3.5);
  put('sofa_03', -4.2, 0.018, -7.35, 0); put('modern_coffee_table_01', -4.2, 0.018, -5.7, HALF, 1.25);
  put('mid_century_lounge_chair', -2.3, 0.018, -5.3, -HALF - 0.35, 0.92); put('modern_arm_chair_01', -4.5, 0.018, -3.5, Math.PI - 0.25);
  put('ceramic_vase_01', -4.55, 0.51, -5.7, 0, 0.7); put('brass_vase_03', -6.5, 0.68, -4.05, 0, 1.4);
  put('side_table_01', -2.45, 0, -7.4, 0); put('desk_lamp_arm_01', -2.45, 0.62, -7.45, 2.4, 0.8);
  [[-4.2, -7.35, 3.4, 1.6], [-4.2, -5.7, 2.1, 1.4], [-2.3, -5.3, 1.5, 1.6], [-4.5, -3.5, 1.4, 1.5], [-6.5, -5.0, 1.1, 3.1], [-2.45, -7.4, 0.9, 0.9]].forEach(([x, z, w, d]) => contact(group, M, x, 0.02, z, w, d));
  tree(b, group, M, -6.3, 0, -8.9, 2.2); tree(b, group, M, -6.25, 0, -1.2, 1.9); tree(b, group, M, 4.0, 0, -0.95, 2.0);

  // Marble fireplace on the back wall
  const fx = -0.85, fz = -9.62;
  [-1, 1].forEach((s) => { b.box(M.marble, 0.26, 1.06, 0.3, fx + s * 0.72, 0.53, fz); b.box(M.marble, 0.32, 0.12, 0.36, fx + s * 0.72, 0.06, fz); });
  b.box(M.marble, 1.7, 0.24, 0.3, fx, 1.18, fz); b.box(M.marble, 1.9, 0.07, 0.42, fx, 1.335, fz + 0.03); b.box(M.marble, 1.9, 0.04, 0.6, fx, 0.02, fz + 0.32);
  b.box(M.soot, 1.18, 1.06, 0.04, fx, 0.53, fz - 0.1);
  [[-0.16, 0.1, 0.15], [0.14, 0.1, -0.2], [0, 0.2, 0.6]].forEach(([dx, dy, r]) => b.add(M.bark, new THREE.CylinderGeometry(0.05, 0.06, 0.62, 10), fx + dx, dy + 0.02, fz + 0.06, r, 0, HALF));
  const fire = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.8), M.fire); fire.position.set(fx, 0.46, fz + 0.08); group.add(fire); bulb(group, M, fx, 0.5, fz + 0.35, 2.4);
  picture(group, b, M, screens.art(18), fx, 2.16, -9.78, 0, 1.0, 1.25);
  put('ceramic_vase_01', fx - 0.68, 1.37, fz + 0.02, 0, 0.62); put('brass_vase_03', fx + 0.66, 1.37, fz + 0.02, 0, 1.2);

  // The photography table
  const tx = 1.9, top = 0.76;
  desk(b, M, tx, 0, -7.6, 0, 1.9, 0.95, M.chalk); contact(group, M, tx, 0.02, -7.6, 2.4, 1.5); rug(b, M, tx, 0, -7.2, 2.9, 2.3);
  const wall = gearWall(b, group, M, 0.32, 4.5, -9.8);
  // On phones the gear further back reuses the light copies already loaded for the rack.
  const show = (name, x, y, z, ry, k) => { if (put.light && wall[name]) wall[name].push(new THREE.Matrix4().makeRotationY(ry).scale(new THREE.Vector3(k, k, k)).setPosition(x, y, z)); else put(`cam_${name}`, x, y, z, ry, k); };
  // [model, across, depth, turn, scale, shadow width]
  [['eos60d', 0.05, -7.3, 0.28, 1.4, 0.3], ['xt2', 0.37, -7.29, -0.3, 1.35, 0.24], ['at1', -0.27, -7.38, 0.42, 1.35, 0.25], ['mavic', 0.6, -7.8, -0.42, 0.9, 0.5]].forEach(([name, dx, z, ry, k, w]) => { put(`cam_${name}`, tx + dx, top, z, ry, k); contact(group, M, tx + dx, top - 0.002, z + 0.01, w, w * 0.8, ry, M.soft); });
  gorillapod(b, M, tx - 0.4, top, -7.72, 0.3); show('gopro', tx - 0.4, top + 0.232, -7.72, 0.3, 1.5); contact(group, M, tx - 0.4, top - 0.002, -7.72, 0.3, 0.3, 0, M.soft);
  show('tripod', tx + 0.98, 0, -8.5, 2.6, 0.8); show('cinema', tx + 0.98, 1.037, -8.5, -0.42, 1.8); contact(group, M, tx + 0.98, 0.004, -8.5, 1.1, 1.1);
  put('cam_softbox', 4.2, 0, -8.3, -0.7, 1); contact(group, M, 4.2, 0.004, -8.3, 1.0, 1.0);
  for (let i = 0; i < 4; i++) { const p = new THREE.Mesh(new THREE.PlaneGeometry(0.19, 0.13), M.print(screens.art(40 + i, true))); p.rotation.set(-HALF, 0, 0.45 - i * 0.32); p.position.set(tx - 0.66 + i * 0.075, top + 0.002 + i * 0.0014, -7.36 + (i % 2) * 0.04); p.receiveShadow = true; group.add(p); }
  put.many('gearwall', wall);
  put('Chandelier_03', -0.4, 3.4, -4.6, 0, 1.05); bulb(group, M, -0.4, 2.6, -4.6, 1.5);
  put('ClassicConsole_01', 2.6, 0, -0.75, Math.PI); put('ceramic_vase_01', 2.3, 0.95, -0.75, 0, 0.9); put('brass_vase_03', 2.95, 0.95, -0.75, 0, 1.3);
  rug(b, M, 0, 0, -1.7, 1.5, 2.2, M.runner);
  picture(group, b, M, screens.art(33), 6.62, 1.9, -1.2, -HALF, 0.7, 0.9);
  b.into(group);
}

export function furnishStudio(group, M, put) {
  const y = 3.6, b = new Bag(), top = y + 0.76;
  // Video editing: two screens, audio monitors, control keyboard
  rug(b, M, 1.0, y, -8.1, 3.2, 2.2); desk(b, M, 0.98, y, -9.2, 0, 2.9, 0.95); contact(group, M, 0.98, y + 0.02, -9.1, 3.4, 1.5);
  aura(group, M, '#4a5dff', 0.76, top, -9.3, 0, 0.9); put('pc_gaming', put.light ? 0.79 : 0.76, top, -9.28, 0.02, put.light ? 1.25 : 1.4, apps.video()); if (!put.light) put('pc_gaming', -0.06, top, -9.14, 0.45, 1.12, apps.channel()); // out of view on a phone
  put('pc_rgbkeys', 0.76, top, -8.92, 0.02, 1.08); put('pc_razer', 1.12, top, -8.92, -0.08, 1.08); gamingPC(group, M, put, put.light ? 1.51 : 1.56, top, -9.24, 0.72, put.light ? 0.98 : 1.06);
  put('pc_krk', 1.24, top, -9.52, -0.05, 0.95); if (!put.light) put('pc_krk', 0.27, top, -9.52, 0.05, 0.95);
  [[0.76, -9.24, 0.8, 0.45], [-0.06, -9.1, 0.65, 0.4], [0.76, -8.92, 0.6, 0.24], [1.12, -8.92, 0.13, 0.2], [1.24, -9.5, 0.3, 0.36]].forEach(([x, z, w, d]) => contact(group, M, x, top, z, w, d, 0, M.soft));
  put('mid_century_lounge_chair', 2.75, y, -7.9, -0.9, 0.85);
  // Thumbnails
  desk(b, M, -3.4, y, -9.2, 0, 1.9, 0.85); contact(group, M, -3.4, y + 0.02, -9.1, 2.4, 1.4); rug(b, M, -3.4, y, -8.2, 2.6, 1.8);
  aura(group, M, '#ff7a35', -3.4, top, -9.28, 0, 0.93); put('pc_display', -3.4, top, -9.28, 0, 1.3, apps.thumb()); put('pc_whitekeys', -3.45, top, -8.95, 0, 1.08); put('pc_magic', -3.09, top, -8.94, -0.06, 1.08);
  [[-3.4, -9.25, 0.5, 0.42], [-3.45, -8.95, 0.56, 0.2], [-3.09, -8.94, 0.12, 0.18]].forEach(([x, z, w, d]) => contact(group, M, x, top, z, w, d, 0, M.soft));
  put('desk_lamp_arm_01', -4.2, top + 0.07, -9.2, -2.5, 0.75); put('potted_plant_04', -2.62, top, -9.25, 0, 0.95);
  // Graphic design: pen tablet and printed posters
  desk(b, M, -6.3, y, -4.7, HALF, 2.0, 0.85); contact(group, M, -6.2, y + 0.02, -4.7, 1.4, 2.5);
  aura(group, M, '#16b8a0', -6.42, top, -4.75, HALF, 0.88); put('pc_imac', -6.42, top, -4.75, HALF, 1.62, apps.graphic());
  put('pc_wacom', -6.03, top, -4.74, HALF, 1); put('pc_pen', -6.12, top, -5.12, HALF, 1.05);
  [[-6.4, -4.75, 0.36, 0.46], [-6.03, -4.74, 0.4, 0.56], [-6.12, -5.12, 0.14, 0.14]].forEach(([x, z, w, d]) => contact(group, M, x, top, z, w, d, 0, M.soft));
  [0, 1, 2].forEach((i) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 0.25), M.print(screens.art(70 + i))); p.rotation.set(-HALF, 0, HALF + 0.2 - i * 0.25); p.position.set(-6.08, top + 0.002 + i * 0.001, -4.02 + i * 0.05); group.add(p); });
  put('ceramic_vase_01', -6.45, top, -5.5, 0, 0.6);
  // Walls and corners
  picture(group, b, M, screens.art(81), -1.15, y + 2.0, -9.77, 0, 1.1, 1.45); picture(group, b, M, screens.art(82, true), -6.77, y + 2.05, -7.4, HALF, 0.9, 1.2); picture(group, b, M, screens.art(83), -6.77, y + 2.05, -2.4, HALF, 0.9, 1.2);
  put('sofa_03', -1.6, y, -1.35, Math.PI, 0.92); contact(group, M, -1.6, y + 0.02, -1.35, 3.2, 1.6); put('round_wooden_table_01', 1.7, y, -4.3, 0, 0.62); put('brass_vase_03', 1.7, y + 0.62, -4.3, 0, 1.4); contact(group, M, 1.7, y + 0.02, -4.3, 1.4, 1.4);
  picture(group, b, M, screens.art(86), 5.67, y + 1.95, -9.77, 0, 0.95, 1.25); bookcase(b, M, 3.75, y, -9.6, 17); tree(b, group, M, -6.2, y, -9.15, 2.1); tree(b, group, M, 3.9, y, -0.95, 2.0);
  [[1.0, -7.2], [-3.4, -7.2]].forEach(([x, z]) => put('modern_ceiling_lamp_01', x, y + 2.23, z, 0, 1));
  b.into(group);
}

export function furnishAttic(group, M, put) {
  const y = 7.2, b = new Bag(), top = y + 0.76;
  // Motion graphics
  rug(b, M, 1.0, y, -8.1, 3.2, 2.2); desk(b, M, 1.0, y, -9.2, 0, 2.2, 0.9); contact(group, M, 1.0, y + 0.02, -9.1, 2.8, 1.5);
  aura(group, M, '#a03cff', 1.0, top, -9.3, 0, 1.12); put('pc_curved', 1.0, top, -9.3, 0, 1.5, apps.motion()); put('pc_keys', 0.95, top, -8.95, 0, 1.12); put('pc_mouse', 1.3, top, -8.94, -0.08, 1.08);
  [[1.0, -9.24, 0.7, 0.42], [0.95, -8.95, 0.46, 0.2], [1.3, -8.94, 0.13, 0.2]].forEach(([x, z, w, d]) => contact(group, M, x, top, z, w, d, 0, M.soft));
  put('desk_lamp_arm_01', 1.86, top + 0.07, -9.2, 2.5, 0.75); put('brass_vase_03', 0.12, top, -9.2, 0, 1.2);
  // Web development: laptop and a second screen
  desk(b, M, -3.2, y, -9.2, 0, 2.0, 0.85); contact(group, M, -3.2, y + 0.02, -9.1, 2.5, 1.4); rug(b, M, -3.2, y, -8.2, 2.6, 1.8);
  const wx = put.light ? -3.36 : -3.5; // a phone sees less of the desk
  aura(group, M, '#1fa2ff', wx, top, -9.34, 0.08, 0.9); put('pc_display', wx, top, -9.3, 0.08, put.light ? 1 : 1.22, apps.code());
  put('pc_macbook', -2.79, top, -9.02, -0.34, 1.05, apps.site()); put('pc_keys', wx - 0.02, top, -8.95, 0, 1.12); put('pc_magic', wx + 0.29, top, -8.94, -0.06, 1.08);
  [[wx, -9.27, 0.48, 0.4, 0], [wx - 0.02, -8.95, 0.46, 0.2, 0], [wx + 0.29, -8.94, 0.12, 0.18, 0], [-2.79, -9.02, 0.5, 0.42, -0.34]].forEach(([x, z, w, d, ry]) => contact(group, M, x, top, z, w, d, ry, M.soft));
  put('potted_plant_04', -4.05, top, -9.05, 1, 1);
  // Social media: lounge corner with phones and a planner
  rug(b, M, -5.3, y, -5.1, 2.8, 3.2); put('round_wooden_table_01', -5.6, y, -5.1, 0, 0.72); contact(group, M, -5.6, y + 0.02, -5.1, 1.6, 1.6);
  const ty = y + 0.72;
  tablet(b, group, M, screens.watch(), -5.7, ty, -5.1, HALF, 0.47, 0.324);
  phone(b, group, M, screens.instagram(), -5.4, ty, -4.77, HALF + 0.22);
  phone(b, group, M, screens.channel(), -5.4, ty, -5.43, HALF - 0.22);
  put('brass_vase_03', -5.93, ty, -5.42, 0, 1.1); put('modern_arm_chair_01', -5.7, y, -6.75, 0.35); put('modern_arm_chair_01', -5.8, y, -3.3, Math.PI - 0.5);
  picture(group, b, M, screens.art(91, true), -6.77, y + 1.9, -5.1, HALF, 1.5, 1.0);
  // Scriptwriting: a writing desk under the dormer window
  desk(b, M, 0, y, -1.75, Math.PI, 1.9, 0.85); contact(group, M, 0, y + 0.02, -1.8, 2.4, 1.4); rug(b, M, 0, y, -3.0, 2.6, 1.8);
  put('pc_macbook', 0.14, top, -1.82, Math.PI + 0.1, 1.05, apps.script()); contact(group, M, 0.14, top, -1.82, 0.5, 0.42, 0.1, M.soft); put('book_encyclopedia_set_01', 0.88, top, -1.55, Math.PI, 0.95); put('desk_lamp_arm_01', -0.72, top + 0.06, -1.6, -0.6, 0.75);
  [0, 1, 2].forEach((i) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(0.21, 0.297), M.print(screens.page())); p.rotation.set(-HALF, 0, Math.PI + 0.28 - i * 0.16); p.position.set(-0.32 + i * 0.012, top + 0.002 + i * 0.0012, -1.95); group.add(p); });
  b.add(M.brass, new THREE.CylinderGeometry(0.005, 0.003, 0.14, 10), -0.2, top + 0.012, -2.0, 0.4, 0, HALF);
  bookcase(b, M, 3.75, y, -9.6, 53); bookcase(b, M, -2.3, y, -1.33, 29, 1.5, 2.2); tree(b, group, M, -6.25, y, -9.1, 1.8); tree(b, group, M, 1.9, y, -1.6, 1.8); picture(group, b, M, screens.art(94), 5.67, y + 1.7, -9.77, 0, 0.95, 1.2); picture(group, b, M, screens.art(97, true), -1.1, y + 1.75, -9.77, 0, 1.3, 0.92); put('modern_ceiling_lamp_01', -1.2, y + 1.75, -5.6, 0, 1);
  b.into(group);
}
