import { useEffect, useRef, useState } from 'react';

const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (n) => Math.min(1, Math.max(0, n));

export const Split = ({ text }) => text.split(' ').map((word, i) => (
  <span key={i} aria-hidden="true"><span className="word">{[...word].map((ch, j) => <span key={j} className="ch">{ch}</span>)}</span> </span>
));

export function CursorFX() {
  const ring = useRef(null);
  useEffect(() => {
    if (calm() || !window.matchMedia('(pointer: fine)').matches) return;
    let x = -100, y = -100, rx = x, ry = y, frame, held;
    const move = (e) => {
      x = e.clientX; y = e.clientY;
      const btn = e.target.closest('.btn, .join'), card = e.target.closest('.people article, .tiles button');
      if (held && held !== btn) held.style.translate = '';
      held = btn;
      if (btn) { const r = btn.getBoundingClientRect(); btn.style.translate = `${(x - r.left - r.width / 2) * 0.15}px ${(y - r.top - r.height / 2) * 0.25}px`; }
      if (card) { const r = card.getBoundingClientRect(); card.style.setProperty('--mx', `${x - r.left}px`); card.style.setProperty('--my', `${y - r.top}px`); }
      ring.current.classList.toggle('big', !!e.target.closest('a, button'));
      document.querySelectorAll('.hero .ch').forEach((ch) => {
        const r = ch.getBoundingClientRect(), near = clamp(1 - Math.hypot(x - r.left - r.width / 2, y - r.top - r.height / 2) / 130);
        ch.style.translate = `0 ${-near * 14}px`;
        ch.style.color = near > 0.45 ? 'var(--lime)' : '';
      });
    };
    const tick = () => { rx += (x - rx) * 0.16; ry += (y - ry) * 0.16; if (ring.current) ring.current.style.transform = `translate(${rx}px, ${ry}px)`; frame = requestAnimationFrame(tick); };
    window.addEventListener('pointermove', move);
    tick();
    return () => { window.removeEventListener('pointermove', move); cancelAnimationFrame(frame); };
  }, []);
  return <div ref={ring} className="cursor" aria-hidden="true" />;
}

// Letters leave the house and travel down a branch into the heading as you scroll.
export function BranchHeading({ text }) {
  const h = useRef(null), line = useRef(null);
  useEffect(() => {
    const update = () => {
      const el = h.current, house = document.querySelector('.house')?.getBoundingClientRect(), r = el.getBoundingClientRect();
      const p = calm() || !house ? 1 : clamp(window.scrollY / Math.max(1, r.top + window.scrollY - window.innerHeight * 0.35));
      line.current.style.strokeDashoffset = 1 - p;
      el.querySelectorAll('.fly').forEach((s, i) => {
        const q = clamp(p * 1.6 - i * 0.05), e = 1 - (1 - q) ** 3;
        const dx = house ? house.left + house.width / 2 - r.left - s.offsetLeft : 0, dy = house ? house.top + house.height * 0.6 - r.top : 0;
        s.style.transform = `translate(${dx * (1 - e)}px, ${dy * (1 - e)}px) scale(${0.3 + 0.7 * e})`;
        s.style.opacity = clamp(q * 3);
      });
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => { window.removeEventListener('scroll', update); window.removeEventListener('resize', update); };
  }, []);
  return (
    <>
      <svg className="branch" viewBox="0 0 1000 240" preserveAspectRatio="none" aria-hidden="true"><path ref={line} pathLength="1" d="M760 0 C760 130 620 90 470 140 S90 130 40 240 M620 108 q50 10 70 50 M300 160 q-10 -45 -60 -60" /></svg>
      <h2 ref={h} aria-label={text}>{[...text].map((ch, i) => <span key={i} className="fly" aria-hidden="true">{ch === ' ' ? '\u00a0' : ch}</span>)}</h2>
    </>
  );
}

export function ThemePicker() {
  const [theme, setTheme] = useState(() => { try { return localStorage.getItem('cg_theme') || 'aurora'; } catch { return 'aurora'; } });
  useEffect(() => { document.querySelector('.cg').dataset.theme = theme; try { localStorage.setItem('cg_theme', theme); } catch { /* storage off */ } }, [theme]);
  return <div className="themes">{['aurora', 'violet', 'marigold'].map((t) => <button key={t} data-t={t} aria-pressed={theme === t} onClick={() => setTheme(t)}>{t}</button>)}</div>;
}
