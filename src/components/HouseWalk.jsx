import { useCallback, useEffect, useRef, useState } from 'react';
import { STEPS, STOPS, along } from '../house/timeline';
import { stepScroll } from '../lib/steps';
import './HouseWalk.css';

const engine = import('../house/engine'); // fetched alongside the page, not after it

const FLOORS = ['Living room', 'Edit studio', 'Attic studio'];
const isCalm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Scrolling this section walks the visitor through the 3D house.
export default function HouseWalk({ names, onPick, children, ref }) {
  const section = useRef(null), stage = useRef(null), house = useRef(null);
  const [state, setState] = useState('loading'); // loading, ready or failed
  const [loaded, setLoaded] = useState(0);
  const [stop, setStop] = useState(-1);
  const [inside, setInside] = useState(false);
  const [underBar, setUnderBar] = useState(true); // the top bar is see-through only over the house
  useEffect(() => {
    const watch = new IntersectionObserver(([e]) => setUnderBar(e.isIntersecting), { rootMargin: '-60px 0px -88% 0px' });
    watch.observe(section.current);
    return () => watch.disconnect();
  }, []);
  const [waiting, setWaiting] = useState(false);

  useEffect(() => {
    const el = stage.current, canvas = document.createElement('canvas');
    canvas.setAttribute('aria-hidden', 'true');
    el.prepend(canvas);
    let gone = false;

    const read = () => {
      const box = section.current.getBoundingClientRect();
      house.current?.go(along((-box.top / Math.max(1, box.height - el.clientHeight)) * STEPS));
    };
    let away = -1;
    const onMove = (t) => {
      const next = Math.min(1, t * 1.5);
      if (next !== away) { away = next; el.style.setProperty('--away', next); }
      setStop(STOPS.findIndex((s) => t >= s.from && t <= s.to));
      setInside(t > 0.6);
    };
    engine
      .then(({ createHouse }) => {
        if (gone) return;
        const low = window.matchMedia('(pointer: coarse)').matches || Math.min(window.innerWidth, window.innerHeight) < 700;
        house.current = createHouse(canvas, { low, calm: isCalm(), onMove, onWait: setWaiting, onProgress: setLoaded, onReady: (error) => { if (error) console.error(error); setState(error ? 'failed' : 'ready'); read(); } });
        if (import.meta.env.DEV) window.__house = house.current;
        measure(); read();
      })
      .catch((error) => { console.error('3D house unavailable:', error); if (!gone) setState('failed'); });

    // Tall screens stack the headline under the house, so the house needs to know where it starts.
    const copy = el.querySelector('.hero-copy');
    const measure = () => house.current?.clearance(el.clientHeight > el.clientWidth ? copy.offsetTop / el.clientHeight : 0);
    const sized = new ResizeObserver(measure); sized.observe(copy); sized.observe(el);
    window.addEventListener('scroll', read, { passive: true });
    window.addEventListener('resize', read);
    return () => { gone = true; sized.disconnect(); window.removeEventListener('scroll', read); window.removeEventListener('resize', read); house.current?.dispose(); house.current = null; canvas.remove(); };
  }, []);

  // Jump the page; the camera then runs through the house to catch up.
  const toStep = useCallback((step) => {
    const el = section.current, top = el.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top: Math.round(top + (step / STEPS) * (el.offsetHeight - stage.current.clientHeight)), behavior: 'instant' });
  }, []);
  const walkTo = useCallback((i) => {
    const el = section.current;
    if (i < STOPS.length) toStep(i + 1);
    else window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY + el.offsetHeight - 60, behavior: 'instant' });
  }, [toStep]);

  // One scroll, one stop.
  useEffect(() => {
    if (state !== 'ready') return undefined;
    const el = section.current;
    const at = () => { const box = el.getBoundingClientRect(), room = box.height - stage.current.clientHeight; return box.top > 2 || -box.top > room + 2 ? -1 : Math.round((-box.top / room) * STEPS); };
    return stepScroll(el, { last: STEPS, at, go: toStep });
  }, [state, toStep]);
  useEffect(() => { if (ref) ref.current = { walkTo }; }, [ref, walkTo]);

  const here = STOPS[stop];
  return (
    <section ref={section} className="walk" data-state={state} data-inside={inside} data-under-bar={underBar} style={{ '--steps': STEPS }}>
      <div ref={stage} className="walk-stage">
        {state !== 'failed' && <picture className="walk-poster" aria-hidden="true"><source media="(max-aspect-ratio: 1/1)" srcSet="/house/front-tall.webp" /><img src="/house/front-wide.webp" alt="" fetchPriority="high" /></picture>}
        <div className="walk-shade" aria-hidden="true" />
        <div className="hero-copy" inert={inside && state !== 'failed'}>{children}</div>

        {state === 'loading' && <p className="walk-loading" role="status"><span style={{ transform: `scaleX(${loaded})` }} />Opening the house</p>}
        {state === 'failed' && <ul className="walk-list">{names.map((name, i) => <li key={name}><button type="button" className="btn ghost small" onClick={() => onPick(i)}>{name}</button></li>)}</ul>}

        {state === 'ready' && (
          <>
            <p className="walk-hint" aria-hidden="true">Scroll to walk in</p>
            {waiting && <p className="walk-wait" role="status">Getting the next room ready</p>}
            {here && (
              <div className="walk-caption" key={stop}>
                <p className="walk-floor">{FLOORS[here.floor]}</p>
                <h2>{names[here.craft]}</h2>
                <p>{here.line}</p>
                <ul aria-label="Example projects">{here.examples.map((e) => <li key={e}>{e}</li>)}</ul>
                <div className="row">
                  <button type="button" className="btn" onClick={() => onPick(here.craft)}>See talent</button>
                  <button type="button" className="btn ghost" onClick={() => walkTo(stop + 1)}>{STOPS[stop + 1] ? `Next: ${names[STOPS[stop + 1].craft]}` : 'Leave the house'}</button>
                </div>
              </div>
            )}
            <nav className="walk-rail" aria-label="Crafts in the house" inert={!inside}>
              {FLOORS.map((floor, f) => (
                <div key={floor}>
                  <span>{floor}</span>
                  {STOPS.map((s, i) => s.floor === f && <button type="button" key={s.craft} aria-current={i === stop || undefined} onClick={() => walkTo(i)}>{names[s.craft]}</button>)}
                </div>
              ))}
            </nav>
            <button type="button" className="walk-skip" inert={!inside} onClick={() => walkTo(STOPS.length)}>Skip the tour</button>
          </>
        )}
      </div>
    </section>
  );
}
