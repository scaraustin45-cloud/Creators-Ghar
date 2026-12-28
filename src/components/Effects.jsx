import { useEffect, useRef, useState } from 'react';
import { isNepali } from '../lib/lang';
import { isLight } from '../house/power';
import { onPhone } from '../lib/place';

const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (n) => Math.min(1, Math.max(0, n));

export const Split = ({ text }) => text.split(' ').map((word, i) => (
  <span key={i} aria-hidden="true"><span className="word">{isNepali() ? word : [...word].map((ch, j) => <span key={j} className="ch">{ch}</span>)}</span> </span>
));

export function CursorFX() {
  const ring = useRef(null);
  useEffect(() => {
    if (calm() || isLight() || !window.matchMedia('(pointer: fine)').matches) return;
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
    const tick = () => { if (isLight()) return; rx += (x - rx) * 0.16; ry += (y - ry) * 0.16; if (ring.current) ring.current.style.transform = `translate(${rx}px, ${ry}px)`; frame = requestAnimationFrame(tick); };
    window.addEventListener('pointermove', move);
    tick();
    return () => { window.removeEventListener('pointermove', move); cancelAnimationFrame(frame); };
  }, []);
  return <div ref={ring} className="cursor" aria-hidden="true" />;
}

// Text leaves the house and settles into place as you scroll to "How it works".
export const Fly = ({ text, letters }) => (letters && !isNepali() ? [...text] : text.split(' ')).map((part, i) => (
  <span key={i} aria-hidden="true"><span className="fly">{part === ' ' ? '\u00a0' : part}</span>{letters && !isNepali() ? '' : ' '}</span>
));

export function useFlyIn() {
  useEffect(() => {
    if (calm() || onPhone() || isLight()) return; // on a phone the words simply stay put
    let spots = [], end = 1, start = 0, shown = -1;
    const update = () => {
      const at = clamp((window.scrollY - start) / (end - start));
      if (at === shown) return; // nothing to move while the visitor is in the house or past this section
      shown = at;
      spots.forEach(({ el, dx, dy }, i) => {
        const q = clamp(at * 1.7 - (i / spots.length) * 0.7), e = 1 - (1 - q) ** 3;
        el.style.transform = `translate(${dx * (1 - e)}px, ${dy * (1 - e)}px) scale(${0.3 + 0.7 * e})`;
        el.style.opacity = clamp(q * 3);
      });
    };
    const measure = () => {
      end = Math.max(1, document.getElementById('how').getBoundingClientRect().top + window.scrollY - window.innerHeight * 0.2);
      start = end - window.innerHeight * 0.8;
      spots = [...document.querySelectorAll('#how .fly')].map((el) => {
        el.style.transform = '';
        const r = el.getBoundingClientRect();
        return { el, dx: window.innerWidth / 2 - r.left, dy: -window.innerHeight * 0.4 };
      });
      shown = -1;
      update();
    };
    measure();
    document.fonts.ready.then(measure);
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', measure);
    const grown = new ResizeObserver(measure);
    grown.observe(document.querySelector('main'));
    return () => { grown.disconnect(); window.removeEventListener('scroll', update); window.removeEventListener('resize', measure); };
  }, []);
}

export function ThemePicker() {
  const [theme, setTheme] = useState(() => { try { return localStorage.getItem('cg_theme') || 'aurora'; } catch { return 'aurora'; } });
  useEffect(() => { document.querySelector('.cg').dataset.theme = theme; try { localStorage.setItem('cg_theme', theme); } catch { /* storage off */ } }, [theme]);
  return <div className="themes">{['aurora', 'violet', 'marigold'].map((t) => <button key={t} data-t={t} aria-pressed={theme === t} onClick={() => setTheme(t)}>{t}</button>)}</div>;
}
