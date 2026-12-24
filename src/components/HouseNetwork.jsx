import { useEffect, useRef } from 'react';

const ROLES = ['Creators', 'Video editors', 'Designers', 'Writers'];
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const wall = (x1, z1, x2, z2, n) => ({ q: [[x1, -.25, z1], [x2, -.25, z2], [x2, .8, z2], [x1, .8, z1]], n });
const WALLS = [wall(-1, .75, 1, .75, [0, 1]), wall(1, -.75, -1, -.75, [0, -1]), wall(1, .75, 1, -.75, [1, 0]), wall(-1, -.75, -1, .75, [-1, 0])];
const ROOF = [-1, 1].map((d) => ({ d, q: [[0, -1.12, -.92], [0, -1.12, .92], [d * 1.18, -.16, .92], [d * 1.18, -.16, -.92]] }));

export default function HouseNetwork() {
  const ref = useRef(null);
  useEffect(() => {
    const c = ref.current, g = c.getContext('2d');
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let frame, mx = 0, tilt = 0;
    const draw = (ms) => {
      const w = c.clientWidth, h = c.clientHeight, d = Math.min(window.devicePixelRatio || 1, 2);
      if (c.width !== Math.round(w * d)) { c.width = Math.round(w * d); c.height = Math.round(h * d); }
      g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h);
      tilt += (mx - tilt) * 0.05;
      const a = Math.sin(ms / 4500) * 0.3 - 0.55 + tilt, s = Math.min(w, h) * 0.29, cos = Math.cos(a), sin = Math.sin(a);
      const pr = ([x, y, z]) => { const rz = z * cos - x * sin, k = 5 / (5 - rz); return [w / 2 + (x * cos + z * sin) * s * k, h / 2 + (y + rz * 0.22) * s * k]; };
      const poly = (pts, fill) => { g.beginPath(); pts.map(pr).forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fillStyle = fill; g.fill(); };
      const line = (p, q, color, size = 1) => { g.beginPath(); g.moveTo(...pr(p)); g.lineTo(...pr(q)); g.strokeStyle = color; g.lineWidth = size; g.stroke(); };
      const at = (q, u, v) => mix(mix(q[0], q[1], u), mix(q[3], q[2], u), v);
      const box = (q, u1, v1, u2, v2, fill) => poly([at(q, u1, v1), at(q, u2, v1), at(q, u2, v2), at(q, u1, v2)], fill);
      const lamp = (q, u1, v1, u2, v2) => {
        box(q, u1 - .025, v1 - .04, u2 + .025, v2 + .05, '#4a2a18');
        g.shadowColor = '#ffc766'; g.shadowBlur = 22; box(q, u1, v1, u2, v2, '#ffd98a'); g.shadowBlur = 0;
        const um = (u1 + u2) / 2, vm = (v1 + v2) / 2;
        line(at(q, um, v1), at(q, um, v2), '#4a2a18', 3); line(at(q, u1, vm), at(q, u2, vm), '#4a2a18', 3);
      };
      // ground and soft shadow
      const gy = h / 2 + s * 0.98;
      const shade = g.createRadialGradient(w / 2, gy, s * 0.3, w / 2, gy, s * 2.1);
      shade.addColorStop(0, 'rgba(0,0,0,.65)'); shade.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = shade; g.beginPath(); g.ellipse(w / 2, gy, s * 2.1, s * 0.55, 0, 0, 7); g.fill();
      const roof = (r) => {
        poly(r.q, r.d * -sin > 0 ? '#6f9cc0' : '#4f789b');
        for (let i = 1; i <= 9; i++) {
          line(at(r.q, 0, i / 9), at(r.q, 1, i / 9), 'rgba(20,30,50,.55)', 2);
          for (let j = 0; j < 12; j++) { const u = (j + (i % 2) / 2) / 12; line(at(r.q, u, (i - 1) / 9), at(r.q, u, i / 9), 'rgba(20,30,50,.3)'); }
        }
        line(r.q[0], r.q[1], '#2f1b10', 6); line(r.q[3], r.q[2], '#2f1b10', 4);
      };
      const near = (r) => r.d * -sin > 0;
      ROOF.filter((r) => !near(r)).forEach(roof);
      WALLS.forEach(({ q, n }) => {
        const facing = n[1] * cos - n[0] * sin;
        if (facing <= 0) return;
        poly(q, '#ead7b7');
        if (n[1]) poly([q[0], q[1], [0, -1.05, q[0][2]]], '#e3cda9');
        box(q, 0, .8, 1, 1, '#9a4f35');
        for (let i = 0; i < 4; i++) {
          line(at(q, 0, .8 + i * .05), at(q, 1, .8 + i * .05), '#d9b99a');
          for (let j = 0; j < 14; j++) { const u = (j + (i % 2) / 2) / 14; line(at(q, u, .8 + i * .05), at(q, u, .85 + i * .05), '#d9b99a'); }
        }
        box(q, 0, 0, 1, .045, '#5c3620');
        if (n[1] === 1) {
          box(q, .41, .42, .59, 1, '#3b2012'); box(q, .43, .45, .57, 1, '#6b3d22'); box(q, .455, .5, .545, .7, '#57301b'); box(q, .455, .74, .545, .95, '#57301b'); box(q, .535, .71, .55, .735, '#ffd98a');
          lamp(q, .1, .3, .3, .62); lamp(q, .7, .3, .9, .62);
          lamp([[-.22, -.72, .76], [.22, -.72, .76], [.22, -.36, .76], [-.22, -.36, .76]], 0, 0, 1, 1);
        } else { lamp(q, .18, .28, .4, .6); lamp(q, .6, .28, .82, .6); }
        const dim = `rgba(40,18,6,${0.45 - facing * 0.4})`;
        poly(q, dim);
        if (n[1]) poly([q[0], q[1], [0, -1.05, q[0][2]]], dim);
      });
      ROOF.filter(near).forEach(roof);
      // chimney and smoke
      const cx = .5, cz = -.3, top = -1.18, low = -.66;
      if (cos > 0) poly([[cx - .12, top, cz + .12], [cx + .12, top, cz + .12], [cx + .12, low, cz + .12], [cx - .12, low, cz + .12]], '#9a4f35');
      if (-sin > 0) poly([[cx + .12, top, cz + .12], [cx + .12, top, cz - .12], [cx + .12, low, cz - .12], [cx + .12, low, cz + .12]], '#7b3d29');
      for (let i = 0; i < 4; i++) { const t = (ms / 3500 + i / 4) % 1, [x, y] = pr([cx, top, cz]); g.fillStyle = `rgba(244,233,212,${0.28 * (1 - t)})`; g.beginPath(); g.arc(x + Math.sin(t * 5) * 10, y - t * s * 0.7, 5 + t * 18, 0, 7); g.fill(); }
      g.font = '600 13px Manrope, sans-serif'; g.textAlign = 'center';
      ROLES.forEach((name, i) => {
        const t = ms / 7000 + (i * Math.PI) / 2, x = w / 2 + Math.cos(t) * Math.min(w / 2 - 70, s * 2.2), y = h / 2 + Math.sin(t) * s * 0.4 + (i % 2 ? s * 0.55 : -s * 1.15), tw = g.measureText(name).width + 28;
        g.fillStyle = '#f4e9d4'; g.beginPath(); g.roundRect(x - tw / 2, y - 16, tw, 32, 16); g.fill();
        g.fillStyle = '#2b1a12'; g.fillText(name, x, y + 4);
      });
      if (!still) frame = requestAnimationFrame(draw);
    };
    const move = (e) => { mx = (e.clientX / window.innerWidth - 0.5) * 0.9; };
    window.addEventListener('pointermove', move);
    frame = requestAnimationFrame(draw);
    return () => { cancelAnimationFrame(frame); window.removeEventListener('pointermove', move); };
  }, []);
  return <canvas ref={ref} className="house" role="img" aria-label="A lit Nepali home with creators, editors, designers and writers around it" />;
}
