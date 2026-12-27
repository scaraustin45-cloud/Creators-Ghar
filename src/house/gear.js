import * as THREE from 'three';

// The camera room: an off-white rack packed with real gear, and the bendy tripod on the table.
const HALF = Math.PI / 2;

// Parts of gearwall.glb: [name, width on the shelf in metres, resting turn].
const SMALL = [['at1', 0.15], ['leica', 0.145], ['pentax', 0.16], ['zenit', 0.145], ['eos60d', 0.15], ['xt2', 0.14], ['eos400d', 0.135], ['rolleiflex', 0.11], ['hasselblad', 0.12], ['mamiya', 0.13], ['super8', 0.09], ['cinema', 0.14], ['sigma', 0.075], ['sigma', 0.075], ['gopro', 0.075]];
const LONG = [['telelens', 0.16, HALF], ['vhsc', 0.13, 0.5], ['betacam', 0.3, 0.75]];

// Builds the rack from x0 to x1 against the wall at z, and returns where every piece of gear stands.
export function gearWall(b, group, M, x0, x1, z) {
  const spots = { tripod: [] }, bays = 4, w = (x1 - x0) / bays, depth = 0.4, mid = z + depth / 2, high = 2.98, k = 1.32;
  let n = 77; const r = () => { n = (n * 16807) % 2147483647; return n / 2147483647; };
  const recent = [], fresh = (list) => { const left = list.filter(([name]) => !recent.includes(name)); if (!left.length) return fresh(SMALL); const it = left[Math.floor(r() * left.length)]; recent.push(it[0]); if (recent.length > 5) recent.shift(); return it; };
  const place = (name, x, y, dz, turn, scale) => (spots[name] ??= []).push(new THREE.Matrix4().compose(new THREE.Vector3(x, y, mid + dz), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), turn), new THREE.Vector3().setScalar(scale)));

  b.box(M.chalkBack, x1 - x0, high, 0.02, (x0 + x1) / 2, high / 2, z + 0.062);
  for (let i = 0; i <= bays; i++) b.box(M.chalk, 0.036, high, depth, x0 + i * w, high / 2, mid);
  b.box(M.chalk, x1 - x0 + 0.1, 0.06, depth + 0.04, (x0 + x1) / 2, high + 0.03, mid + 0.01);
  const levels = [0.07, 0.62, 0.93, 1.22, 1.51, 1.8, 2.12, 2.5];
  levels.forEach((y, row) => {
    b.box(M.chalk, x1 - x0, 0.026, depth - 0.01, (x0 + x1) / 2, y, mid);
    if (!row) return;
    // A warm light strip under each shelf, washing down the back panel
    b.box(M.led, x1 - x0 - 0.06, 0.006, 0.012, (x0 + x1) / 2, y - 0.017, z + depth - 0.05);
    const wash = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0 - 0.05, 0.26), M.wash('#7d5c38')); wash.position.set((x0 + x1) / 2, y - 0.1, z + 0.074); group.add(wash);
  });

  for (let bay = 0; bay < bays; bay++) {
    const left = x0 + bay * w + 0.05, right = left + w - 0.1;
    levels.forEach((y, row) => {
      const top = y + 0.013;
      if (!row) { // heavy cases and bags at the bottom
        if (bay % 2) [0.24, 0.66].forEach((dx) => place('hardcase', left + dx, top, 0, (r() - 0.5) * 0.2, 0.78)); else [0.2, 0.56, 0.86].forEach((dx, i) => place(i === 1 ? 'hardcase' : 'bag', left + dx, top, 0.02, (r() - 0.5) * 0.4, i === 1 ? 0.74 : 0.95));
        return;
      }
      const wide = row === levels.length - 1 || (row === 1 && bay !== 1);
      let x = left + r() * 0.04;
      for (let guard = 0; guard < 26; guard++) {
        const [name, size, rest = 0] = wide && r() < 0.5 ? fresh(LONG) : r() < 0.06 && !recent.includes('slate') ? fresh([['slate', 0.24]]) : r() < 0.1 ? fresh(LONG.slice(0, 2)) : fresh(SMALL);
        const scale = name === 'slate' || name === 'betacam' ? 0.75 : k, across = size * scale;
        if (x + across > right) { recent.pop(); continue; }
        place(name, x + across / 2, top, name === 'slate' ? -0.1 : 0.03 + (r() - 0.5) * 0.05, rest + (r() - 0.5) * 0.5, scale);
        if (r() < 0.6 && size < 0.16 && name !== 'slate') place(r() < 0.5 ? 'sigma' : SMALL[Math.floor(r() * 7)][0], x + across / 2 + 0.03, top, -0.12, (r() - 0.5) * 0.6, k); // a second row behind
        x += across + 0.004 + r() * 0.014;
      }
    });
  }
  return spots;
}

// Three bendy legs of ball joints with grey grip rings, as tall as 0.22 m.
export function gorillapod(b, M, x, y, z, turn) {
  b.frame = new THREE.Matrix4().makeRotationY(turn).setPosition(x, y, z);
  for (let leg = 0; leg < 3; leg++) {
    const a = (leg / 3) * Math.PI * 2 + 0.5, dir = new THREE.Vector3(Math.cos(a), 0, Math.sin(a)), at = new THREE.Vector3(), next = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
    const path = (t, out) => out.copy(dir).multiplyScalar(0.016 + 0.125 * t ** 0.8 + 0.02 * Math.sin(t * 5 + leg)).setY(0.185 * (1 - t) ** 1.15 + 0.014);
    // Spaced evenly along the bend, so every ball touches the next
    const trail = [], joints = 12; let far = 0;
    for (let i = 0; i <= 200; i++) { path(i / 200, next); if (i) far += next.distanceTo(at); at.copy(next); trail.push(far); }
    for (let i = 0; i < joints; i++) {
      const t = trail.findIndex((d) => d >= (far * i) / (joints - 1) - 1e-6) / 200; path(t, at); path(Math.min(1, t + 0.05), next); if (t === 1) path(0.95, next).sub(at).negate(); else next.sub(at);
      const q = new THREE.Quaternion().setFromUnitVectors(up, next.normalize());
      b.add(M.gadget, new THREE.SphereGeometry(0.0125, 18, 12), at.x, at.y, at.z);
      b.add(i === joints - 1 ? M.shell : M.rubber, new THREE.TorusGeometry(0.0112, 0.0042, 8, 22).rotateX(HALF).applyQuaternion(q), at.x, at.y, at.z);
      if (i === joints - 1) b.add(M.shell, new THREE.SphereGeometry(0.0135, 18, 12), at.x, at.y, at.z);
    }
  }
  b.add(M.gadget, new THREE.CylinderGeometry(0.021, 0.024, 0.022, 28), 0, 0.2, 0); b.add(M.shell, new THREE.TorusGeometry(0.0215, 0.0025, 8, 30), 0, 0.21, 0, 0, HALF); b.add(M.gadget, new THREE.CylinderGeometry(0.008, 0.008, 0.014, 18), 0, 0.217, 0); b.box(M.gadget, 0.046, 0.007, 0.04, 0, 0.2275, 0);
  b.frame = null;
}
