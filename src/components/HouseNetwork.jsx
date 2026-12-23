import { useEffect, useRef } from 'react';

const V = [[-1,.8,-.75],[1,.8,-.75],[1,.8,.75],[-1,.8,.75],[-1,-.25,-.75],[1,-.25,-.75],[1,-.25,.75],[-1,-.25,.75],[0,-1.05,-.75],[0,-1.05,.75]];
const FACES = [{ p: [0,1,5,8,4], n: [0,-1] }, { p: [2,3,7,9,6], n: [0,1] }, { p: [1,2,6,5], n: [1,0] }, { p: [3,0,4,7], n: [-1,0] }, { p: [4,8,9,7], n: [-.7,0], roof: true }, { p: [8,5,6,9], n: [.7,0], roof: true }];
const PANES = [[[-.65,.05,.76],[-.25,.05,.76],[-.25,.4,.76],[-.65,.4,.76]], [[.25,.05,.76],[.65,.05,.76],[.65,.4,.76],[.25,.4,.76]], [[-.14,.3,.76],[.14,.3,.76],[.14,.8,.76],[-.14,.8,.76]]];
const ROLES = ['Creators', 'Video editors', 'Designers', 'Writers'];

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
      const css = getComputedStyle(c), a1 = css.getPropertyValue('--lime').trim(), a2 = css.getPropertyValue('--accent2').trim();
      tilt += (mx - tilt) * 0.05;
      const a = Math.sin(ms / 4200) * 0.45 - 0.35 + tilt, s = Math.min(w, h) * 0.23;
      const pr = ([x, y, z]) => { const rx = x * Math.cos(a) + z * Math.sin(a), rz = z * Math.cos(a) - x * Math.sin(a), k = 5 / (5 - rz); return [w / 2 + rx * s * k, h / 2 + (y + rz * 0.22) * s * k, rz]; };
      const path = (pts) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); };
      g.strokeStyle = a2; g.globalAlpha = 0.3;
      [1.55, 2].forEach((r) => { g.beginPath(); g.ellipse(w / 2, h / 2 + s * 0.85, s * r, s * r * 0.26, 0, 0, 7); g.stroke(); });
      const chips = ROLES.map((name, i) => { const t = ms / 6000 + (i * Math.PI) / 2; return { name, x: w / 2 + Math.cos(t) * Math.min(w / 2 - 70, s * 2.3), y: h / 2 + Math.sin(t) * s * 0.55 + (i % 2 ? s * 0.5 : -s * 0.9), front: Math.sin(t) > 0 }; });
      const chip = (q) => {
        const [tx, ty] = pr([0, -0.3, 0]);
        g.globalAlpha = 0.5; g.strokeStyle = a1; g.beginPath(); g.moveTo(tx, ty); g.quadraticCurveTo((tx + q.x) / 2, q.y - 40, q.x, q.y); g.stroke();
        g.globalAlpha = 1; g.font = '600 13px Manrope, sans-serif';
        const tw = g.measureText(q.name).width + 28;
        g.fillStyle = '#10151c'; g.beginPath(); g.roundRect(q.x - tw / 2, q.y - 16, tw, 32, 16); g.fill(); g.stroke();
        g.fillStyle = '#fff'; g.textAlign = 'center'; g.fillText(q.name, q.x, q.y + 4);
      };
      chips.filter((q) => !q.front).forEach(chip);
      FACES.map((f) => ({ ...f, pts: f.p.map((i) => pr(V[i])) }))
        .sort((x, y) => x.pts.reduce((t, p) => t + p[2], 0) / x.pts.length - y.pts.reduce((t, p) => t + p[2], 0) / y.pts.length)
        .forEach((f) => {
          const facing = f.n[1] * Math.cos(a) - f.n[0] * Math.sin(a);
          path(f.pts);
          g.globalAlpha = 1; g.fillStyle = '#121a22'; g.fill();
          g.globalAlpha = (f.roof ? 0.3 : 0.08) + Math.max(0, facing) * 0.18; g.fillStyle = f.roof ? a2 : a1; g.fill();
          g.globalAlpha = 0.8; g.strokeStyle = a1; g.lineWidth = 1.2; g.stroke();
          if (f.p[0] === 2 && facing > 0) PANES.forEach((q) => { path(q.map(pr)); g.globalAlpha = 0.9; g.shadowColor = a1; g.shadowBlur = 18; g.fillStyle = a1; g.fill(); g.shadowBlur = 0; });
        });
      chips.filter((q) => q.front).forEach(chip);
      g.globalAlpha = 1;
      if (!still) frame = requestAnimationFrame(draw);
    };
    const move = (e) => { mx = (e.clientX / window.innerWidth - 0.5) * 0.9; };
    window.addEventListener('pointermove', move);
    frame = requestAnimationFrame(draw);
    return () => { cancelAnimationFrame(frame); window.removeEventListener('pointermove', move); };
  }, []);
  return <canvas ref={ref} className="house" role="img" aria-label="A house connecting creators, editors, designers and writers" />;
}
