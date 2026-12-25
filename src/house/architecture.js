import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const ROOM = { x0: -6.8, x1: 6.65, z0: -9.8, z1: -0.34, floor: 3.6, height: 3.4 };
export const STAIR = { x0: 4.7, x1: 6.65, top: -7.4, foot: -2, steps: 18 };
const HOLE = [STAIR.x0, STAIR.top, STAIR.x1, STAIR.foot];

// Collects boxes and shapes, then merges them into one mesh per material (few draw calls).
export class Bag {
  parts = new Map();
  frame = null; // optional matrix applied to everything added
  add(mat, geo, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')).setPosition(x, y, z));
    Object.keys(g.attributes).forEach((k) => { if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k); });
    g.clearGroups();
    if (this.frame) g.applyMatrix4(this.frame);
    if (mat.userData.metres) worldUV(g, mat.userData.metres);
    if (!this.parts.has(mat)) this.parts.set(mat, []);
    this.parts.get(mat).push(g);
  }
  box(mat, w, h, d, x, y, z, ry = 0, rx = 0, rz = 0) { this.add(mat, new THREE.BoxGeometry(w, h, d), x, y, z, ry, rx, rz); }
  quad(mat, a, b, c, d) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...d], 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1], 2));
    g.computeVertexNormals();
    this.add(mat, g);
  }
  into(group, { cast = true, receive = true } = {}) {
    for (const [mat, geos] of this.parts) {
      const mesh = new THREE.Mesh(mergeGeometries(geos), mat);
      mesh.castShadow = cast && !mat.transparent && !mat.userData.noCast;
      mesh.receiveShadow = receive;
      group.add(mesh);
      geos.forEach((g) => g.dispose());
    }
    this.parts.clear();
    return group;
  }
}

// Texture coordinates in real metres, so materials keep one scale everywhere.
function worldUV(g, m) {
  const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
    if (ay >= ax && ay >= az) uv.setXY(i, p.getX(i) / m, -p.getZ(i) / m);
    else if (ax > az) uv.setXY(i, p.getZ(i) / m, p.getY(i) / m);
    else uv.setXY(i, p.getX(i) / m, p.getY(i) / m);
  }
}

const rect = (x0, y0, x1, y1) => { const s = new THREE.Shape(); s.moveTo(x0, y0); s.lineTo(x1, y0); s.lineTo(x1, y1); s.lineTo(x0, y1); s.closePath(); return s; };
const hole = (s, x0, y0, x1, y1) => { const p = new THREE.Path(); p.moveTo(x0, y0); p.lineTo(x0, y1); p.lineTo(x1, y1); p.lineTo(x1, y0); p.closePath(); s.holes.push(p); };
const wall = (s, depth) => new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false });

const BAYS = [-5.2, -2.6, 2.6, 5.2];
const WIN = { w: 1.16, low: 0.62, high: 2.86 };

function rail(bag, iron, wood, a, b, gap = 0.13) {
  const len = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.max(2, Math.round(len / gap));
  for (let i = 0; i <= n; i++) {
    const u = i / n, end = i === 0 || i === n;
    bag.box(end ? wood : iron, end ? 0.07 : 0.016, end ? 1.06 : 0.92, end ? 0.07 : 0.016, a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u + (end ? 0.53 : 0.46), a[2] + (b[2] - a[2]) * u);
  }
  const L = Math.hypot(len, b[1] - a[1]), yaw = Math.atan2(b[0] - a[0], b[2] - a[2]), pitch = -Math.atan2(b[1] - a[1], len);
  [[wood, 0.065, 0.045, 0.95], [iron, 0.022, 0.012, 0.12], [iron, 0.022, 0.012, 0.82]].forEach(([m, w, h, y]) => bag.box(m, w, h, L, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + y, (a[2] + b[2]) / 2, yaw, pitch));
}

export function buildExterior(M) {
  const g = new THREE.Group(), b = new Bag();

  // Front wall with real openings, plus an inner lining painted for the rooms.
  const front = (x0, x1) => { const s = rect(x0, 0, x1, 7.2); hole(s, -0.78, 0.001, 0.78, 3.0); [0, 1].forEach((f) => BAYS.forEach((x) => hole(s, x - WIN.w / 2, f * 3.6 + WIN.low, x + WIN.w / 2, f * 3.6 + WIN.high))); hole(s, -0.6, 3.62, 0.6, 6.46); return s; };
  b.add(M.render, wall(front(-7, 7), 0.3), 0, 0, -0.3);
  b.box(M.render, 0.3, 7.2, 10, -6.98, 3.6, -5); b.box(M.render, 0.3, 7.2, 10, 6.98, 3.6, -5); b.box(M.render, 14, 7.2, 0.15, 0, 3.6, -10.05);
  b.box(M.stone, 14.2, 0.55, 10.4, 0, -0.29, -5.02);
  [-1, 1].forEach((s) => { for (let i = 0; i < 20; i++) { const w = i % 2 ? 0.44 : 0.68; b.box(M.stone, w, 0.345, 0.16, s * (7.05 - w / 2), 0.18 + i * 0.36, 0.02); b.box(M.stone, 0.12, 0.345, i % 2 ? 0.68 : 0.44, s * 7.08, 0.18 + i * 0.36, -0.2); } });
  b.box(M.stone, 14.24, 0.2, 0.2, 0, 3.42, 0.03);
  [[14.3, 0.16, 0.24, 6.98], [14.5, 0.14, 0.4, 7.12], [14.8, 0.13, 0.62, 7.25]].forEach(([w, h, d, y]) => b.box(M.stone, w, h, d, 0, y, 0.02 + d / 4));
  for (let x = -6.9; x <= 6.95; x += 0.3) b.box(M.stone, 0.13, 0.13, 0.13, x, 6.84, 0.1);
  [-1, 1].forEach((s) => b.box(M.stone, 0.5, 0.3, 10.4, s * 7.15, 7.12, -5));

  const window_ = (x, y, w, h, french) => {
    [[-1], [1]].forEach(([s]) => b.box(M.stone, 0.17, h + 0.1, 0.12, x + s * (w / 2 + 0.085), y + h / 2, 0.05));
    b.box(M.stone, w + 0.5, 0.2, 0.16, x, y + h + 0.1, 0.07); b.box(M.stone, 0.22, 0.3, 0.2, x, y + h + 0.13, 0.09); b.box(M.stone, w + 0.62, 0.07, 0.26, x, y + h + 0.24, 0.1);
    if (!french) b.box(M.stone, w + 0.5, 0.1, 0.26, x, y - 0.05, 0.09);
    [-1, 1].forEach((s) => b.box(M.frame, 0.07, h, 0.07, x + s * (w / 2 - 0.035), y + h / 2, -0.13));
    [0.035, h - 0.035].forEach((d) => b.box(M.frame, w, 0.07, 0.07, x, y + d, -0.13));
    b.box(M.frame, 0.075, h, 0.08, x, y + h / 2, -0.12);
    [0.3, 0.56, 0.8].forEach((u) => b.box(M.frame, w, 0.032, 0.05, x, y + h * u, -0.13));
    b.add(M.glass, new THREE.PlaneGeometry(w, h), x, y + h / 2, -0.14);
    if (french) return;
    [-1, 1].forEach((s) => {
      const cx = x + s * (w / 2 + 0.17 + 0.31);
      [-1, 1].forEach((e) => b.box(M.shutter, 0.06, h, 0.045, cx + e * 0.25, y + h / 2, 0.04));
      [0.04, h / 2, h - 0.04].forEach((d) => b.box(M.shutter, 0.5, 0.08, 0.045, cx, y + d, 0.04));
      b.box(M.shutter, 0.5, h, 0.01, cx, y + h / 2, 0.012);
      for (let i = 1; i < 26; i++) b.box(M.shutter, 0.46, 0.055, 0.012, cx, y + (h * i) / 26, 0.036, 0, -0.6);
    });
  };
  [0, 1].forEach((f) => BAYS.forEach((x) => window_(x, f * 3.6 + WIN.low, WIN.w, WIN.high - WIN.low)));
  window_(0, 3.64, 1.2, 2.82, true);
  BAYS.forEach((x) => b.add(M.glow, new THREE.PlaneGeometry(WIN.w, WIN.high - WIN.low), x, 3.6 + (WIN.low + WIN.high) / 2, -0.2));
  b.add(M.glow, new THREE.PlaneGeometry(1.2, 2.82), 0, 5.05, -0.2);

  // Entrance: steps, pilasters, pediment and an iron balcony.
  [0, 1, 2].forEach((i) => b.box(M.stone, 3.6 + i * 0.7, 0.17, 0.9 + i * 0.38, 0, -0.1 - i * 0.17, 0.45 + i * 0.19));
  [-1, 1].forEach((s) => { b.box(M.stone, 0.34, 2.9, 0.22, s * 1.0, 1.45, 0.09); b.box(M.stone, 0.44, 0.22, 0.3, s * 1.0, 0.11, 0.11); b.box(M.stone, 0.46, 0.16, 0.32, s * 1.0, 2.94, 0.12); b.box(M.stone, 0.26, 0.42, 0.42, s * 1.12, 3.22, 0.22); });
  b.box(M.stone, 2.56, 0.22, 0.34, 0, 3.12, 0.12);
  b.box(M.stone, 3.1, 0.16, 1.02, 0, 3.52, 0.5);
  rail(b, M.iron, M.iron, [-1.48, 3.6, 0.96], [1.48, 3.6, 0.96], 0.11); [-1, 1].forEach((s) => rail(b, M.iron, M.iron, [s * 1.48, 3.6, 0.04], [s * 1.48, 3.6, 0.96], 0.11));

  // Slate mansard with dormers.
  const e = [-7.35, 7.35, 0.38, -10.4], t = [-6.0, 6.0, -1.0, -9.0], y0 = 7.3, y1 = 10.5;
  b.quad(M.slate, [e[0], y0, e[2]], [e[1], y0, e[2]], [t[1], y1, t[2]], [t[0], y1, t[2]]);
  b.quad(M.slate, [e[1], y0, e[2]], [e[1], y0, e[3]], [t[1], y1, t[3]], [t[1], y1, t[2]]);
  b.quad(M.slate, [e[0], y0, e[3]], [e[0], y0, e[2]], [t[0], y1, t[2]], [t[0], y1, t[3]]);
  b.quad(M.slate, [t[0], y1, t[2]], [t[1], y1, t[2]], [3.4, 11.9, -5], [-3.4, 11.9, -5]);
  b.quad(M.slate, [t[1], y1, t[2]], [t[1], y1, t[3]], [3.4, 11.9, -5], [3.4, 11.9, -5]);
  b.quad(M.slate, [t[0], y1, t[3]], [t[0], y1, t[2]], [-3.4, 11.9, -5], [-3.4, 11.9, -5]);
  b.box(M.lead, 12.1, 0.12, 0.14, 0, y1, t[2]);
  [-4.1, 0, 4.1].forEach((x) => {
    // Open at the back, so the attic looks out through it.
    b.quad(M.render, [x - 0.75, 7.6, -0.1], [x + 0.75, 7.6, -0.1], [x + 0.75, 9.6, -0.1], [x - 0.75, 9.6, -0.1]); b.quad(M.render, [x + 0.75, 7.6, -0.1], [x + 0.75, 7.6, -1.6], [x + 0.75, 9.6, -1.6], [x + 0.75, 9.6, -0.1]); b.quad(M.render, [x - 0.75, 7.6, -1.6], [x - 0.75, 7.6, -0.1], [x - 0.75, 9.6, -0.1], [x - 0.75, 9.6, -1.6]);
    [-1, 1].forEach((s) => b.box(M.stone, 0.16, 1.9, 0.12, x + s * 0.67, 8.55, -0.08));
    b.box(M.stone, 1.7, 0.14, 0.24, x, 9.58, -0.06);
    const tri = new THREE.Shape(); tri.moveTo(-0.9, 0); tri.lineTo(0.9, 0); tri.lineTo(0, 0.55); b.add(M.stone, wall(tri, 0.14), x, 9.64, -0.12);
    b.quad(M.slate, [x + 0.98, 9.62, 0.08], [x + 0.98, 9.62, -1.8], [x, 10.26, -1.8], [x, 10.26, 0.08]); b.quad(M.slate, [x - 0.98, 9.62, -1.8], [x - 0.98, 9.62, 0.08], [x, 10.26, 0.08], [x, 10.26, -1.8]);
    b.add(M.glow, new THREE.PlaneGeometry(1.04, 1.5), x, 8.62, -0.085);
    [-0.52, 0, 0.52].forEach((d) => b.box(M.frame, 0.06, 1.5, 0.05, x + d, 8.62, -0.06)); [-0.75, -0.2, 0.3, 0.75].forEach((d) => b.box(M.frame, 1.1, 0.045, 0.05, x, 8.62 + d, -0.06));
  });
  [-4.9, 4.9].forEach((x) => { b.box(M.stone, 1.1, 3, 0.8, x, 11.4, -6); b.box(M.stone, 1.3, 0.18, 1, x, 12.95, -6); [-0.27, 0.27].forEach((d) => b.add(M.clay, new THREE.CylinderGeometry(0.13, 0.16, 0.5, 12), x + d, 13.25, -6)); });
  b.into(g);

  // Garden
  const lawn = new Bag();
  lawn.add(M.grass, new THREE.CircleGeometry(60, 48), 0, -0.56, 0, 0, -Math.PI / 2);
  lawn.add(M.cobble, new THREE.PlaneGeometry(2.7, 26), 0, -0.545, 14.2, 0, -Math.PI / 2);
  [-1, 1].forEach((s) => lawn.box(M.stone, 0.14, 0.1, 26, s * 1.42, -0.52, 14.2));
  lawn.into(g, { cast: false });
  return g;
}

// Two door leaves on hinges.
export function buildDoor(M) {
  return [-1, 1].map((s) => {
    const pivot = new THREE.Group(), b = new Bag(), w = 0.769, h = 2.94;
    pivot.position.set(s * 0.77, 0.02, -0.17);
    const cx = -s * w / 2;
    b.box(M.lacquer, w, h, 0.055, cx, h / 2, 0);
    [-1, 1].forEach((f) => [[0.45, 0.62], [1.28, 0.8], [2.34, 1.06]].forEach(([y, ph]) => {
      [-1, 1].forEach((k) => { b.box(M.lacquer, 0.035, ph, 0.02, cx + k * 0.27, y, f * 0.034); b.box(M.lacquer, 0.575, 0.035, 0.02, cx, y + (k * ph) / 2, f * 0.034); });
      b.box(M.lacquer, 0.42, ph - 0.14, 0.014, cx, y, f * 0.032);
    }));
    [-1, 1].forEach((f) => { b.box(M.brass, 0.045, 0.24, 0.012, -s * 0.69, 1.12, f * 0.032); b.add(M.brass, new THREE.SphereGeometry(0.036, 20, 14), -s * 0.69, 1.12, f * 0.085); b.add(M.brass, new THREE.CylinderGeometry(0.012, 0.012, 0.06, 10), -s * 0.69, 1.12, f * 0.055, 0, Math.PI / 2); });
    b.add(M.brass, new THREE.TorusGeometry(0.075, 0.013, 10, 28), cx, 1.62, 0.055);
    b.into(pivot);
    pivot.userData.side = s;
    return pivot;
  });
}

const PAINT = ['wall0', 'wall1', 'wall2'];

const HALF_TURN = Math.PI / 2;
export function buildFloor(M, f) {
  const g = new THREE.Group(), b = new Bag(), { x0, x1, z0, z1 } = ROOM, y = f * 3.6, H = f === 2 ? 2.95 : ROOM.height, paint = M[PAINT[f]], trim = f ? paint : M.trim;

  const floor = rect(x0, -z1, x1, -z0); if (f > 0) hole(floor, HOLE[0], -HOLE[3], HOLE[2], -HOLE[1]);
  b.add(M.parquet, new THREE.ShapeGeometry(floor), 0, y, 0, 0, -Math.PI / 2);
  const ceil = rect(x0, z0, x1, z1); if (f < 2) hole(ceil, HOLE[0], HOLE[1], HOLE[2], HOLE[3]);
  b.add(M.ceiling, new THREE.ShapeGeometry(ceil), 0, y + H, 0, 0, Math.PI / 2);
  if (f > 0) { b.box(M.trim, 0.06, 0.3, 5.46, HOLE[0] - 0.0, y - 0.1, -4.7); b.box(M.trim, 1.95, 0.3, 0.06, 5.67, y - 0.1, HOLE[3]); b.box(M.trim, 1.95, 0.24, 0.06, 5.67, y - 0.125, HOLE[1] - 0.02); }

  const plane = (w, x, z, ry) => b.add(paint, new THREE.PlaneGeometry(w, H), x, y + H / 2, z, ry);
  const wx = x1 - x0, wz = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  plane(wx, cx, z0, 0); plane(wz, x0, cz, Math.PI / 2); plane(wz, x1, cz, -Math.PI / 2);
  // Front lining, seen from inside, with the same openings as the facade.
  if (f < 2) {
    const s = rect(x0, 0, x1, H); BAYS.forEach((x) => hole(s, x - WIN.w / 2, WIN.low, x + WIN.w / 2, WIN.high)); f === 0 ? hole(s, -0.78, 0.001, 0.78, 3.0) : hole(s, -0.6, 0.02, 0.6, 2.86);
    b.add(paint, wall(s, 0.03), 0, y, z1);
    BAYS.forEach((x) => { [-1, 1].forEach((k) => { b.box(M.trim, 0.12, WIN.high - WIN.low + 0.2, 0.05, x + k * 0.64, y + 1.74, z1 - 0.02); curtain(b, M.linen, x + k * 0.72, y + 0.04, z1 - 0.13, 0.42, 3.0); }); b.box(M.trim, 1.5, 0.12, 0.09, x, y + WIN.low - 0.05, z1 - 0.04); b.add(M.brass, new THREE.CylinderGeometry(0.016, 0.016, 2.1, 10), x, y + 3.06, z1 - 0.13, 0, 0, Math.PI / 2); });
  } else {
    const s = rect(x0, 0, x1, H); hole(s, -0.52, 0.72, 0.52, 2.18); b.add(paint, wall(s, 0.03), 0, y, -1.13);
    [-1, 1].forEach((k) => b.box(M.trim, 0.1, 1.66, 0.06, k * 0.57, y + 1.45, -1.15)); [0.68, 2.22].forEach((d) => b.box(M.trim, 1.24, 0.1, 0.08, 0, y + d, -1.16));
    // Attic beams and rafters
    for (let z = -1.9; z > z0; z -= 1.55) b.box(M.beam, wx, 0.2, 0.16, cx, y + H - 0.1, z);
    [-3.4, 1.9].forEach((x) => b.box(M.beam, 0.2, 0.26, wz, x, y + H - 0.24, cz));
  }

  // Skirting, cornice and wall panels
  const zf = f === 2 ? -1.13 : z1;
  const runs = [[wx, cx, z0 + 0.02, 0], [wz, x0 + 0.02, cz, Math.PI / 2], [wz, x1 - 0.02, cz, Math.PI / 2]];
  runs.forEach(([w, x, z, ry]) => { b.box(trim, w, 0.17, 0.03, x, y + 0.085, z, ry); if (f < 2) { b.box(M.trim, w, 0.1, 0.1, x, y + H - 0.05, z, ry); b.box(M.trim, w, 0.05, 0.16, x, y + H - 0.025, z, ry); b.box(M.trim, w, 0.03, 0.05, x, y + H - 0.17, z, ry); } });
  [[x0, -0.85], [0.85, HOLE[2]]].forEach(([a, c]) => { if (f < 2) b.box(trim, c - a, 0.17, 0.03, (a + c) / 2, y + 0.085, zf - 0.02); });
  const panel = (cx_, z, w, low, high, ry) => { const t = 0.022; const put = (dx, dy, pw, ph) => b.box(f ? trim : M.gilt, pw, ph, 0.026, ry ? cx_ : cx_ + dx, y + dy, ry ? z + dx : z, ry); [-1, 1].forEach((s) => put(s * w / 2, (low + high) / 2, t, high - low + t)); [low, high].forEach((d) => put(0, d, w, t)); };
  {
    const hi = f === 2 ? 2.5 : 3.0;
    [-5.55, -3.05, -0.55, 1.95, 3.9].forEach((x, i) => { const w = i === 4 ? 1.1 : 2.1; panel(x, z0 + 0.012, w, 0.32, 0.88, 0); panel(x, z0 + 0.012, w, 1.08, hi, 0); });
    [-8.55, -6.1, -3.65, -1.45].forEach((z, i) => { const w = i === 3 ? 1.5 : 2.05; panel(x0 + 0.012, z, w, 0.32, 0.88, Math.PI / 2); panel(x0 + 0.012, z, w, 1.08, hi, Math.PI / 2); });
    runs.slice(0, 2).forEach(([w, x, z, ry]) => b.box(trim, w, 0.045, 0.04, x, y + 0.98, z, ry));
  }

  // Hidden strip lighting washes the walls and ceiling from behind the cornice
  runs.forEach(([w, x, z, ry], i) => {
    const s = i === 2 ? -1 : 1, off = 0.045, h = f === 2 ? 1.1 : 1.35, top = y + H - (f === 2 ? 0.02 : 0.2);
    b.add(M.cove, new THREE.PlaneGeometry(w, h), x + (ry ? s * off : 0), top - h / 2, z + (ry ? 0 : off), s * ry);
    b.add(M.cove, new THREE.PlaneGeometry(w, 0.9), x + (ry ? s * 0.55 : 0), y + H - 0.012, z + (ry ? 0 : 0.55), s * ry, HALF_TURN);
  });

  // Stairs up to the next floor
  if (f < 2) {
    const run = (STAIR.foot - STAIR.top) / STAIR.steps, w = STAIR.x1 - STAIR.x0, mx = (STAIR.x0 + STAIR.x1) / 2;
    for (let i = 0; i < STAIR.steps; i++) {
      const z = STAIR.foot - run * (i + 0.5), h = 0.2 * (i + 1);
      b.box(M.trim, w - 0.04, 0.17, 0.02, mx, y + h - 0.115, STAIR.foot - run * i - 0.01);
      b.box(M.walnut, w, 0.035, run + 0.035, mx, y + h - 0.0175, z + 0.0175);
      b.box(M.runner, 0.95, 0.012, run + 0.03, mx, y + h + 0.006, z + 0.018); b.box(M.runner, 0.95, 0.165, 0.012, mx, y + h - 0.11, STAIR.foot - run * i + 0.006);
      b.box(M.trim, 0.05, 0.36, run, STAIR.x0 + 0.02, y + h - 0.2, z);
      b.box(M.trim, w - 0.1, 0.03, run + 0.02, mx, y + h - 0.24, z);
    }
    rail(b, M.iron, M.walnut, [STAIR.x0 + 0.05, y + 0.1, STAIR.foot - 0.1], [STAIR.x0 + 0.05, y + 3.55, STAIR.top + 0.1], 0.14);
  }
  if (f > 0) rail(b, M.iron, M.walnut, [STAIR.x0 - 0.06, y, STAIR.foot - 0.02], [STAIR.x0 - 0.06, y, STAIR.top], 0.14);
  if (f === 2) rail(b, M.iron, M.walnut, [STAIR.x0 - 0.06, y, STAIR.foot + 0.06], [STAIR.x1 - 0.06, y, STAIR.foot + 0.06], 0.14);
  return b.into(g);
}

export function curtain(b, mat, x, y, z, w, h) {
  const g = new THREE.PlaneGeometry(w, h, 40, 6), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const u = p.getX(i) / w, d = 0.6 + 0.4 * (0.5 - p.getY(i) / h); p.setZ(i, Math.sin(u * 34) * 0.045 * d + Math.sin(u * 13 + 1) * 0.02); p.setX(i, p.getX(i) * (0.86 + 0.14 * d)); }
  g.computeVertexNormals();
  b.add(mat, g, x, y + h / 2, z);
}

// Real leaf geometry: thousands of small folded leaves around a volume.
export function foliage(mat, count, place, size = 0.05) {
  const pos = new Float32Array(count * 18), nor = new Float32Array(count * 18), col = new Float32Array(count * 18);
  const p = new THREE.Vector3(), n = new THREE.Vector3(), a = new THREE.Vector3(), c = new THREE.Vector3(), t = new THREE.Vector3(), color = new THREE.Color();
  for (let i = 0; i < count; i++) {
    const shade = place(p, n);
    a.set(Math.random() - 0.5, Math.random() * 0.9, Math.random() - 0.5).addScaledVector(n, 0.5).normalize();
    c.crossVectors(a, n).normalize().multiplyScalar(size * 0.42); if (!Number.isFinite(c.x)) c.set(size * 0.4, 0, 0);
    const L = size * (0.7 + Math.random() * 0.8);
    color.setHSL(0.21 + Math.random() * 0.07, 0.25 + Math.random() * 0.2, (0.07 + Math.random() * 0.1) * shade);
    const tip = [p.x + a.x * L * 2, p.y + a.y * L * 2, p.z + a.z * L * 2], mid = [p.x + a.x * L, p.y + a.y * L, p.z + a.z * L];
    const v = [p.x, p.y, p.z, mid[0] + c.x, mid[1] + c.y, mid[2] + c.z, ...tip, p.x, p.y, p.z, ...tip, mid[0] - c.x, mid[1] - c.y, mid[2] - c.z];
    pos.set(v, i * 18);
    t.copy(n).lerp(a, 0.25).normalize();
    for (let k = 0; k < 6; k++) { nor.set([t.x, t.y, t.z], i * 18 + k * 3); col.set([color.r, color.g, color.b], i * 18 + k * 3); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const mesh = new THREE.Mesh(g, mat);
  mesh.receiveShadow = true;
  return mesh;
}

export function buildGarden(M, low) {
  const g = new THREE.Group(), k = low ? 0.4 : 1, R = Math.random;
  const ball = (cx, cy, cz, r) => (p, n) => { n.set(R() - 0.5, R() - 0.5, R() - 0.5).normalize(); p.set(cx, cy, cz).addScaledVector(n, r * (0.86 + R() * 0.14)); return 0.65 + 0.6 * (n.y * 0.5 + 0.5); };
  const hedge = (x0, x1, z, d, h) => (p, n) => {
    const s = R(), w = x1 - x0;
    if (s < 0.4) { n.set(0, 1, 0); p.set(x0 + R() * w, h, z + (R() - 0.5) * d); } else if (s < 0.9) { n.set(0, 0.1, 1); p.set(x0 + R() * w, R() * h, z + d / 2); } else { const e = R() < 0.5 ? -1 : 1; n.set(e, 0.1, 0); p.set(e < 0 ? x0 : x1, R() * h, z + (R() - 0.5) * d); }
    p.addScaledVector(n, (R() - 0.6) * 0.09); p.y -= 0.56; return 0.45 + 0.75 * ((p.y + 0.56) / h);
  };
  const cypress = (cx, cz, h, r) => (p, n) => { const u = R() ** 1.25, a = R() * 6.283, rr = r * Math.sin(Math.min(1, u * 1.12 + 0.12) * Math.PI) ** 0.6 * (0.75 + R() * 0.25); n.set(Math.cos(a), 0.35, Math.sin(a)).normalize(); p.set(cx + n.x * rr, -0.5 + u * h, cz + n.z * rr); return 0.5 + u * 0.4; };
  const dark = new Bag();
  [-1, 1].forEach((s) => {
    const [a, c] = s < 0 ? [-6.8, -2.3] : [2.3, 6.8];
    g.add(foliage(M.leaf, 13000 * k, hedge(a, c, 0.85, 0.7, 0.85), low ? 0.045 : 0.028)); dark.box(M.under, c - a - 0.08, 0.78, 0.6, (a + c) / 2, -0.17, 0.83);
    g.add(foliage(M.leaf, 9000 * k, ball(s * 1.62, 0.92, 1.0, 0.42), low ? 0.035 : 0.02)); dark.add(M.under, new THREE.SphereGeometry(0.37, 20, 14), s * 1.62, 0.92, 1.0); dark.add(M.bark, new THREE.CylinderGeometry(0.025, 0.03, 0.8, 8), s * 1.62, 0.3, 1.0);
    g.add(foliage(M.leaf, 9000 * k, hedge(s < 0 ? -2.5 : 2.0, s < 0 ? -2.0 : 2.5, 9, 14, 0.5), low ? 0.05 : 0.036)); dark.box(M.under, 0.44, 0.46, 13.9, s * 2.25, -0.34, 9);
    [[8.9, 0.2, 8.5, 0.8], [11.2, -4, 10, 0.95], [14, 3, 9, 0.9]].forEach(([x, z, h, r]) => { g.add(foliage(M.leaf, 11000 * k, cypress(s * x, z, h, r), low ? 0.12 : 0.07)); dark.add(M.under, new THREE.ConeGeometry(r * 0.72, h * 0.92, 14), s * x, h * 0.44 - 0.5, z); });
  });
  // Grass blades beside the path
  g.add(foliage(M.leaf, 16000 * k, (p, n) => { const s = R() < 0.5 ? -1 : 1; n.set((R() - 0.5) * 0.4, 1, (R() - 0.5) * 0.4).normalize(); p.set(s * (2.5 + R() ** 1.6 * 8), -0.56, 1.6 + R() * 17); return 1.1; }, 0.04));
  // Tree line on the horizon
  dark.add(M.under, new THREE.CylinderGeometry(41, 41, 3.4, 64, 1, true).scale(-1, 1, 1), 0, 1, 0);
  g.add(foliage(M.leaf, 60000 * k, (p, n) => { const a = R() * 6.283, r = 36 + R() * 7, h = 4.6 + 1.6 * Math.sin(a * 7) + 1.3 * Math.sin(a * 23 + 1) + 0.9 * Math.sin(a * 61); n.set(-Math.cos(a), 0.3, -Math.sin(a)).normalize(); p.set(Math.cos(a) * r, -0.6 + R() ** 1.4 * h, Math.sin(a) * r); return 0.35; }, low ? 0.24 : 0.15));
  dark.into(g);
  return g;
}
