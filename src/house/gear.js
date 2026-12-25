import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// Modern filming gear, modelled at real size (metres), each facing +z and standing on y = 0.
const HALF = Math.PI / 2;
const cyl = (r0, r1, h, n = 28, open = false) => new THREE.CylinderGeometry(r0, r1, h, n, 1, open);
const soft = (b, m, w, h, d, r, x, y, z, ry = 0, rx = 0, rz = 0) => b.add(m, new RoundedBoxGeometry(w, h, d, 3, r), x, y, z, ry, rx, rz);
const barrel = (b, m, r, len, x, y, z, n = 36) => b.add(m, cyl(r, r, len, n), x, y, z + len / 2, 0, HALF);

function rod(b, m, from, to, r0, r1 = r0) {
  const a = new THREE.Vector3(...from), c = new THREE.Vector3(...to), dir = c.clone().sub(a), g = cyl(r1, r0, dir.length(), 14);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize()));
  b.add(m, g, ...a.add(c).multiplyScalar(0.5).toArray());
}

function lens(b, M, x, y, z, r, len, ring = M.accent) {
  const p = [[0.84, 0], [0.84, 0.08], [1, 0.1], [1, 0.3], [0.965, 0.31], [0.965, 0.36], [1, 0.37], [1, 0.7], [1.05, 0.73], [1.05, 0.98], [1.0, 1], [0.92, 1], [0.86, 0.9], [0.8, 0.84], [0, 0.8]].map(([a, t]) => new THREE.Vector2(a * r, t * len));
  b.add(M.body, new THREE.LatheGeometry(p, 48), x, y, z, 0, HALF);
  [[0.2, 0.15], [0.53, 0.26]].forEach(([at, w]) => { for (let i = 0; i < 44; i++) { const a = (i / 44) * Math.PI * 2; b.box(M.rubber, r * 0.05, r * 0.085, len * w, x + Math.cos(a) * r * 1.01, y + Math.sin(a) * r * 1.01, z + len * at, 0, 0, a); } });
  b.add(ring, cyl(r * 1.056, r * 1.056, len * 0.025, 48, true), x, y, z + len * 0.92, 0, HALF);
  const R = r * 1.25, cap = Math.asin(0.82 / 1.25);
  b.add(M.glassy, new THREE.SphereGeometry(R, 32, 12, 0, Math.PI * 2, 0, cap), x, y, z + len * 0.95 - R, 0, HALF);
  b.add(M.metal, new THREE.TorusGeometry(r * 0.83, r * 0.018, 8, 48), x, y, z + len * 0.885);
}

function legs(b, M, h, spread, k = 1) {
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.5, at = (t) => [Math.cos(a) * (0.02 * k + (spread - 0.02 * k) * t), h * (1 - t), Math.sin(a) * (0.02 * k + (spread - 0.02 * k) * t)];
    rod(b, M.body, at(0), at(0.56), 0.0115 * k, 0.0105 * k); rod(b, M.metal, at(0.5), at(0.98), 0.0075 * k); rod(b, M.accent, at(0.535), at(0.565), 0.0135 * k); rod(b, M.rubber, at(0.95), at(1), 0.011 * k);
  }
  b.add(M.body, cyl(0.026 * k, 0.03 * k, 0.035 * k), 0, h, 0); rod(b, M.metal, [0, h * 0.72, 0], [0, h + 0.05 * k, 0], 0.009 * k);
  b.add(M.metal, new THREE.SphereGeometry(0.02 * k, 24, 16), 0, h + 0.055 * k, 0); b.add(M.body, cyl(0.026 * k, 0.024 * k, 0.026 * k), 0, h + 0.044 * k, 0); soft(b, M.body, 0.055 * k, 0.012 * k, 0.07 * k, 0.003 * k, 0, h + 0.078 * k, 0);
  rod(b, M.body, [0.02 * k, h + 0.06 * k, -0.02 * k], [0.05 * k, h - 0.02 * k, -0.17 * k], 0.006 * k); rod(b, M.rubber, [0.043 * k, h, -0.13 * k], [0.053 * k, h - 0.026 * k, -0.19 * k], 0.01 * k);
}

// Full-frame mirrorless with a zoom and its screen flipped out to the front.
function mirrorless(b, M, lcd) {
  soft(b, M.body, 0.132, 0.082, 0.038, 0.009, 0, 0.041, 0); soft(b, M.rubber, 0.037, 0.079, 0.036, 0.013, -0.052, 0.04, 0.02); soft(b, M.rubber, 0.03, 0.05, 0.0395, 0.004, 0.05, 0.034, 0);
  soft(b, M.body, 0.05, 0.034, 0.05, 0.008, 0.004, 0.088, 0.002); b.box(M.metal, 0.02, 0.003, 0.02, 0.004, 0.1065, -0.004); [-1, 1].forEach((s) => b.box(M.metal, 0.003, 0.006, 0.02, 0.004 + s * 0.0095, 0.108, -0.004));
  [[-0.05, 0.013, 0.012, -0.004], [-0.028, 0.0085, 0.008, 0.006], [0.05, 0.0125, 0.01, 0]].forEach(([x, r, h, z]) => { b.add(M.body, cyl(r, r, h, 30), x, 0.082 + h / 2, z); b.add(M.metal, cyl(r * 0.72, r * 0.72, 0.001, 30), x, 0.0826 + h, z); });
  b.add(M.metal, cyl(0.0065, 0.0065, 0.006, 20), -0.056, 0.083, 0.024); b.add(M.accent, cyl(0.0045, 0.0045, 0.004, 18), -0.036, 0.084, 0.02);
  b.add(M.metal, cyl(0.034, 0.034, 0.006, 40), 0.008, 0.043, 0.021, 0, HALF); lens(b, M, 0.008, 0.043, 0.022, 0.0365, 0.112);
  [-1, 1].forEach((s) => b.add(M.metal, new THREE.TorusGeometry(0.0055, 0.0014, 8, 18), s * 0.069, 0.071, 0, HALF));
  soft(b, M.body, 0.08, 0.056, 0.007, 0.003, 0.113, 0.044, -0.012, -0.12); b.box(M.body, 0.012, 0.03, 0.008, 0.07, 0.044, -0.014); lcd('photo', 0.07, 0.0465, 0.1135, 0.044, -0.0079, -0.12);
}

// Action camera on a pocket grip.
function action(b, M, lcd) {
  for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2 + 0.3; rod(b, M.rubber, [0, 0.03, 0], [Math.cos(a) * 0.05, 0.004, Math.sin(a) * 0.05], 0.007, 0.005); }
  rod(b, M.rubber, [0, 0.02, 0], [0, 0.085, 0], 0.0135, 0.012); [0.034, 0.045, 0.056, 0.067].forEach((y) => b.add(M.body, new THREE.TorusGeometry(0.0132, 0.0012, 6, 24), 0, y, 0, 0, HALF)); b.box(M.body, 0.014, 0.018, 0.014, 0, 0.09, 0);
  b.add(M.accent, cyl(0.004, 0.004, 0.026, 16), 0, 0.09, 0, 0, 0, HALF);
  const y = 0.125; soft(b, M.body, 0.072, 0.051, 0.033, 0.0065, 0, y, 0); soft(b, M.body, 0.032, 0.032, 0.012, 0.004, 0.0165, y + 0.006, 0.018);
  b.add(M.metal, new THREE.TorusGeometry(0.0118, 0.001, 8, 32), 0.0165, y + 0.006, 0.0243); b.add(M.glassy, new THREE.SphereGeometry(0.017, 24, 10, 0, 6.2832, 0, 0.74), 0.0165, y + 0.006, 0.0116, 0, HALF);
  soft(b, M.gadget, 0.028, 0.028, 0.002, 0.0008, -0.0175, y + 0.006, 0.0166); lcd('self', 0.0245, 0.0245, -0.0175, y + 0.006, 0.0178, 0);
  b.box(M.accent, 0.013, 0.0022, 0.0012, 0.0165, y - 0.0165, 0.0168); soft(b, M.accent, 0.015, 0.003, 0.012, 0.001, -0.018, y + 0.0262, 0); [-1, 1].forEach((s) => b.box(M.rubber, 0.0012, 0.03, 0.02, s * 0.0362, y, 0));
}

// Folding camera drone, arms out.
function drone(b, M) {
  const y = 0.072; soft(b, M.shell, 0.088, 0.05, 0.2, 0.018, 0, y, 0); soft(b, M.shell, 0.066, 0.03, 0.15, 0.013, 0, y + 0.024, -0.012); soft(b, M.body, 0.05, 0.008, 0.09, 0.003, 0, y + 0.0375, -0.024); soft(b, M.body, 0.078, 0.024, 0.02, 0.008, 0, y + 0.004, 0.094);
  [-1, 1].forEach((s) => b.add(M.glassy, new THREE.SphereGeometry(0.0085, 18, 12), s * 0.024, y + 0.006, 0.0985)); [0, 1, 2, 3].forEach((i) => b.box(M.lamp, 0.005, 0.0015, 0.0035, -0.013 + i * 0.0087, y + 0.0418, -0.05));
  [[1, 0.115, 0.012], [-1, 0.115, 0.012], [1, -0.12, -0.012], [-1, -0.12, -0.012]].forEach(([s, z, up], i) => {
    const m = [s * 0.165, y + up, z]; rod(b, M.shell, [s * 0.036, y + up * 0.6, z * 0.55], m, 0.011, 0.0085);
    b.add(M.body, cyl(0.0165, 0.0165, 0.03), m[0], m[1] + 0.012, m[2]); b.add(M.metal, cyl(0.0125, 0.0165, 0.006), m[0], m[1] + 0.03, m[2]); rod(b, M.shell, [m[0], m[1], m[2]], [m[0], z > 0 ? 0 : 0.03, m[2]], 0.0085, 0.0055);
    const turn = 0.5 + i * 1.15; [0, Math.PI].forEach((o) => { const blade = new THREE.SphereGeometry(0.056, 20, 8).scale(1, 0.022, 0.15), a = turn + o; b.add(M.body, blade, m[0] + Math.cos(a) * 0.058, m[1] + 0.035, m[2] - Math.sin(a) * 0.058, a, 0.12); b.box(M.accent, 0.012, 0.0016, 0.009, m[0] + Math.cos(a) * 0.104, m[1] + 0.036, m[2] - Math.sin(a) * 0.104, a); });
  });
  b.box(M.body, 0.01, 0.03, 0.01, 0.024, y - 0.028, 0.092); soft(b, M.body, 0.044, 0.042, 0.04, 0.012, 0, y - 0.03, 0.098); barrel(b, M.body, 0.0155, 0.012, 0, y - 0.03, 0.115); b.add(M.glassy, new THREE.SphereGeometry(0.017, 24, 10, 0, 6.2832, 0, 0.92), 0, y - 0.03, 0.1125, 0, HALF); b.add(M.metal, new THREE.TorusGeometry(0.0152, 0.0012, 8, 32), 0, y - 0.03, 0.1272);
}

// Rigged cinema camera: cage, matte box, rails, microphone, monitor.
function cinema(b, M, lcd, y = 0) {
  soft(b, M.body, 0.112, 0.118, 0.17, 0.007, 0, y + 0.085, -0.02); soft(b, M.gadget, 0.086, 0.106, 0.05, 0.006, 0, y + 0.085, -0.13); soft(b, M.body, 0.06, 0.016, 0.12, 0.003, 0, y + 0.014, 0);
  [-1, 1].forEach((s) => { for (let i = 0; i < 9; i++) b.box(M.rubber, 0.0016, 0.05, 0.0045, s * 0.0566, y + 0.1, -0.09 + i * 0.0095); [0.028, 0.145].forEach((h) => b.box(M.metal, 0.006, 0.006, 0.16, s * 0.061, y + h, -0.02)); [-0.095, 0.055].forEach((z) => b.box(M.metal, 0.006, 0.122, 0.006, s * 0.061, y + 0.087, z)); rod(b, M.metal, [s * 0.03, y + 0.02, -0.12], [s * 0.03, y + 0.02, 0.22], 0.0068); });
  [[0.05, 0.05], [0.05, 0.066], [0.036, 0.05], [0.036, 0.066], [0.022, 0.05]].forEach(([z, h]) => b.add(M.metal, cyl(0.0045, 0.0045, 0.004, 16), 0.058, y + h, z, 0, 0, HALF)); b.add(M.accent, cyl(0.0085, 0.0085, 0.006, 20), 0.058, y + 0.115, 0.045, 0, 0, HALF);
  b.add(M.metal, cyl(0.043, 0.043, 0.012, 40), 0, y + 0.085, 0.07, 0, HALF); lens(b, M, 0, y + 0.085, 0.074, 0.043, 0.13, M.lamp);
  const mz = 0.215; [-1, 1].forEach((s) => { b.box(M.body, 0.006, 0.108, 0.055, s * 0.07, y + 0.085, mz); b.box(M.body, 0.146, 0.006, 0.055, 0, y + 0.085 + s * 0.054, mz); }); b.box(M.body, 0.15, 0.003, 0.09, 0, y + 0.158, mz + 0.05, 0, -0.3);
  [-0.06, 0.04].forEach((z) => rod(b, M.body, [0, y + 0.14, z], [0, y + 0.192, z], 0.008)); rod(b, M.rubber, [0, y + 0.196, -0.085], [0, y + 0.196, 0.075], 0.0125);
  rod(b, M.rubber, [-0.05, y + 0.19, -0.06], [-0.05, y + 0.19, 0.16], 0.0125); rod(b, M.metal, [-0.05, y + 0.15, 0], [-0.05, y + 0.185, 0], 0.005);
  rod(b, M.metal, [0.03, y + 0.17, 0.05], [0.075, y + 0.2, 0.07], 0.005); soft(b, M.body, 0.15, 0.094, 0.014, 0.004, 0.115, y + 0.235, 0.075, 0.12); lcd('film', 0.138, 0.0776, 0.1158, y + 0.235, 0.0826, 0.12);
}

// Lays gear out. `list` rows: [kind, x, y, z, turn, scale, tripod height].
export function gear(b, group, M, images, list) {
  list.forEach(([kind, x, y, z, turn, scale, stand = 0]) => {
    const frame = new THREE.Matrix4().makeRotationY(turn).setPosition(x, y, z).multiply(new THREE.Matrix4().makeScale(scale, scale, scale));
    const lcd = (image, w, h, lx, ly, lz, ry) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), M.screen(images[image])); m.applyMatrix4(frame.clone().multiply(new THREE.Matrix4().makeRotationY(ry).setPosition(lx, ly, lz))); group.add(m); };
    b.frame = frame;
    if (kind === 'cinema') { const k = stand > 0.8 ? 1.7 : 1; if (stand) legs(b, M, stand, stand > 0.8 ? 0.42 : 0.15, k); cinema(b, M, lcd, stand ? stand + 0.084 * k : 0); } else ({ mirrorless, action, drone })[kind](b, M, lcd);
    b.frame = null;
  });
}
