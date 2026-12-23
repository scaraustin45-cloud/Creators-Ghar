import { useEffect, useRef } from 'react';

// "Ghar": a slowly turning house whose corners are the people who build content together.
const P = [[-1,.9,-.8],[1,.9,-.8],[1,.9,.8],[-1,.9,.8],[-1,-.25,-.8],[1,-.25,-.8],[1,-.25,.8],[-1,-.25,.8],[0,-1.15,-.8],[0,-1.15,.8]];
const EDGES = [[0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],[0,4],[1,5],[2,6],[3,7],[4,8],[5,8],[7,9],[6,9],[8,9]];
const LABELS = { 9: 'Creator', 3: 'Video editor', 2: 'Thumbnail artist', 4: 'Motion designer', 5: 'Scriptwriter' };

export default function HouseNetwork() {
  const ref = useRef(null);
  useEffect(() => {
    const c = ref.current, g = c.getContext('2d');
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let frame = 0, tilt = 0, target = 0, visible = true;
    const draw = (ms) => {
      const w = c.clientWidth, h = c.clientHeight, d = Math.min(window.devicePixelRatio || 1, 2);
      if (c.width !== Math.round(w * d)) { c.width = Math.round(w * d); c.height = Math.round(h * d); }
      g.setTransform(d, 0, 0, d, 0, 0);
      g.clearRect(0, 0, w, h);
      tilt += (target - tilt) * 0.04;
      const a = 0.6 + Math.sin(ms / 5000) * 0.5 + tilt, s = Math.min(w, h) * 0.3;
      const pts = P.map(([x, y, z]) => {
        const rx = x * Math.cos(a) - z * Math.sin(a), rz = x * Math.sin(a) + z * Math.cos(a);
        const k = 4 / (4 + rz);
        return [w / 2 + rx * s * k, h / 2 + (y + rz * 0.18) * s * k, k];
      });
      EDGES.forEach(([i, j], n) => {
        const [x1, y1, k] = pts[i], [x2, y2] = pts[j];
        g.strokeStyle = `rgba(155,240,160,${0.12 + (k - 0.7) * 0.5})`;
        g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
        if (n % 3 === 0) {
          const t = (ms / 3200 + n * 0.13) % 1;
          g.fillStyle = '#b6ff5c';
          g.beginPath(); g.arc(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t, 2, 0, 7); g.fill();
        }
      });
      g.font = '500 13px "Instrument Sans", sans-serif';
      pts.forEach(([x, y, k], i) => {
        g.fillStyle = LABELS[i] ? '#b6ff5c' : '#4d6b52';
        g.beginPath(); g.arc(x, y, (LABELS[i] ? 5 : 3) * k, 0, 7); g.fill();
        if (LABELS[i]) { g.fillStyle = `rgba(236,242,236,${Math.min(1, k - 0.15)})`; g.textAlign = x > w / 2 ? 'left' : 'right'; g.fillText(LABELS[i], x + (x > w / 2 ? 11 : -11), y + 4); }
      });
      if (!still && visible) frame = requestAnimationFrame(draw);
    };
    const move = (e) => { target = (e.clientX / window.innerWidth - 0.5) * 0.7; };
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; cancelAnimationFrame(frame); frame = requestAnimationFrame(draw); });
    io.observe(c);
    if (!still) window.addEventListener('pointermove', move, { passive: true });
    return () => { cancelAnimationFrame(frame); io.disconnect(); window.removeEventListener('pointermove', move); };
  }, []);
  return <canvas ref={ref} className="house" role="img" aria-label="A house linking creators and freelancers" />;
}
