import { useCallback, useEffect, useRef, useState } from 'react';
import { STEPS, STOPS, along } from '../house/timeline';
import { chosenByHand, startKind, tooSlow } from '../house/power';
import { t } from '../lib/lang';
import { stepScroll } from '../lib/steps';
import './HouseWalk.css';

let engine = null;
const loadEngine = () => (engine ??= import('../house/engine'));
if (startKind === '3d') loadEngine().catch(() => {}); // fetched alongside the page, not after it

// The tour as pictures: the garden, each stop, then the attic window.
const PICTURES = ['front', 'still/camera', 'still/video', 'still/thumbnail', 'still/graphic', 'still/motion', 'still/web', 'still/social', 'still/writing', 'still/window'];
const PATIENCE = 9000; // milliseconds a visitor waits for the 3D before the pictures take over

const FLOORS = ['Living room', 'Edit studio', 'Attic studio'];
const isCalm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Scrolling this section walks the visitor through the 3D house.
export default function HouseWalk({ names, onPick, onOpen, children, ref }) {
  const section = useRef(null), stage = useRef(null), house = useRef(null);
  const [kind, setKind] = useState(startKind); // '3d' or 'pictures'
  const [at, setAt] = useState(0); // which picture is showing
  const [state, setState] = useState(startKind === '3d' ? 'loading' : 'ready');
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

  // Swaps the 3D house for pictures in place. `forGood` remembers it for the next visit.
  const settle = useCallback((forGood) => { tooSlow(forGood); setWaiting(false); setKind('pictures'); setState('ready'); }, []);
  const loading = kind === '3d' && (state === 'loading' || waiting);
  useEffect(() => {
    if (!loading) return undefined;
    const late = setTimeout(() => { if (!document.hidden && !chosenByHand()) settle(false); }, PATIENCE);
    return () => clearTimeout(late);
  }, [loading, settle]);

  useEffect(() => {
    if (kind !== 'pictures') return undefined;
    const el = stage.current;
    const read = () => {
      const box = section.current.getBoundingClientRect(), room = box.height - el.clientHeight;
      if (!box.height) return; // another phone screen is open
      const step = room > 0 ? Math.round(Math.min(1, Math.max(0, -box.top / room)) * STEPS) : 0;
      setAt(step); setStop(step - 1); setInside(step > 0);
      el.style.setProperty('--away', step ? 1 : 0);
    };
    const first = requestAnimationFrame(read);
    window.addEventListener('scroll', read, { passive: true });
    window.addEventListener('resize', read);
    return () => { cancelAnimationFrame(first); window.removeEventListener('scroll', read); window.removeEventListener('resize', read); };
  }, [kind]);

  useEffect(() => {
    if (kind !== '3d') return undefined;
    const el = stage.current, canvas = document.createElement('canvas');
    canvas.setAttribute('aria-hidden', 'true');
    el.prepend(canvas);
    let gone = false;

    const read = () => {
      const box = section.current.getBoundingClientRect();
      if (!box.height) return; // another phone screen is open
      house.current?.go(along((-box.top / Math.max(1, box.height - el.clientHeight)) * STEPS));
    };
    let away = -1;
    const onMove = (t) => {
      const next = Math.min(1, t * 1.5);
      if (next !== away) { away = next; el.style.setProperty('--away', next); }
      setStop(t > 19.3 ? STOPS.length : STOPS.findIndex((s) => t >= s.from && t <= s.to));
      setInside(t > 0.6);
    };
    loadEngine()
      .then(({ createHouse }) => {
        if (gone) return;
        const low = window.matchMedia('(pointer: coarse)').matches || Math.min(window.innerWidth, window.innerHeight) < 700;
        house.current = createHouse(canvas, { low, calm: isCalm(), onMove, onWait: setWaiting, onSlow: () => { if (chosenByHand()) return false; settle(true); return true; }, onProgress: setLoaded, onReady: (error) => { if (gone) return; if (error) { console.error(error); settle(false); return; } setState('ready'); read(); } });
        if (import.meta.env.DEV) window.__house = house.current;
        measure(); read();
      })
      .catch((error) => { console.error('3D house unavailable:', error); if (!gone) settle(false); });

    // Tall screens stack the headline under the house, so the house needs to know where it starts.
    const copy = el.querySelector('.hero-copy');
    const measure = () => house.current?.clearance(el.clientHeight > el.clientWidth ? copy.offsetTop / el.clientHeight : 0);
    const sized = new ResizeObserver(measure); sized.observe(copy); sized.observe(el);
    window.addEventListener('scroll', read, { passive: true });
    window.addEventListener('resize', read);
    return () => { gone = true; sized.disconnect(); window.removeEventListener('scroll', read); window.removeEventListener('resize', read); house.current?.dispose(); house.current = null; canvas.remove(); };
  }, [kind, settle]);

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
    const at = () => { const box = el.getBoundingClientRect(), room = box.height - stage.current.clientHeight; return !box.height || box.top > 2 || -box.top > room + 2 ? -1 : Math.round((-box.top / room) * STEPS); };
    return stepScroll(el, { last: STEPS, at, go: toStep });
  }, [state, toStep]);
  useEffect(() => { if (ref) ref.current = { walkTo }; }, [ref, walkTo]);

  const here = STOPS[stop];
  return (
    <section ref={section} className="walk" data-state={state} data-kind={kind} data-inside={inside} data-under-bar={underBar} style={{ '--steps': STEPS }}>
      <div ref={stage} className="walk-stage">
        <picture className="walk-poster" aria-hidden="true"><source media="(max-aspect-ratio: 1/1)" srcSet="/house/front-tall.webp" /><img src="/house/front-wide.webp" alt="" fetchPriority="high" /></picture>
        {kind === 'pictures' && <div className="walk-pictures" aria-hidden="true">{PICTURES.map((name, i) => Math.abs(i - at) < 2 && <picture key={name} data-on={i === at || undefined}><source media="(max-aspect-ratio: 1/1)" srcSet={`/house/${name}-tall.webp`} /><img src={`/house/${name}-wide.webp`} alt="" decoding="async" /></picture>)}</div>}
        <div className="walk-shade" aria-hidden="true" />
        <div className="hero-copy" inert={inside}>{children}</div>

        {state === 'loading' && <p className="walk-loading" role="status"><span style={{ transform: `scaleX(${loaded})` }} />{t('Opening the house')}</p>}

        {state === 'ready' && (
          <>
            <p className="walk-hint" aria-hidden="true"><span className="on-wide">{t('Scroll to walk in')}</span><span className="on-phone">{t('Swipe up to see the skills inside')}</span></p>
            {waiting && <p className="walk-wait" role="status">{t('Getting the next room ready')}</p>}
            {here && (
              <div className="walk-caption" key={stop}>
                <p className="walk-floor"><span className="on-wide">{t(FLOORS[here.floor])}</span><span className="on-phone">{t('Skill {n} of {all}', { n: stop + 1, all: STOPS.length })}</span></p>
                <h2>{names[here.craft]}</h2>
                <p className="on-wide">{t(here.line)}</p>
                <ul aria-label={t('Example projects')}>{here.examples.map((e) => <li key={e}>{t(e)}</li>)}</ul>
                <div className="row">
                  <button type="button" className="btn" onClick={() => onPick(here.craft)}>{t('See freelancers')}</button>
                  <button type="button" className="btn ghost" onClick={() => walkTo(stop + 1)}>{STOPS[stop + 1] ? <>{t('Next')}<span className="on-wide">: {names[STOPS[stop + 1].craft]}</span></> : t('Finish')}</button>
                </div>
              </div>
            )}
            {stop === STOPS.length && (
              <div className="walk-caption" key="end">
                <h2>{t('That is the whole house.')}</h2>
                <p>{t('Now pick what you came for.')}</p>
                <div className="row">
                  <button type="button" className="btn" onClick={() => onOpen('freelancers')}>{t('Find a freelancer')}</button>
                  <button type="button" className="btn ghost" onClick={() => onOpen('jobs')}>{t('Find work')}</button>
                </div>
              </div>
            )}
            <div className="walk-steps on-phone" aria-hidden="true"><p>{t('House tour: skills you can hire')}</p><div>{STOPS.map((s, i) => <i key={s.craft} data-on={i <= stop || undefined} />)}</div></div>
            <nav className="walk-rail" aria-label={t('Skills in the house')} inert={!inside}>
              {FLOORS.map((floor, f) => (
                <div key={floor}>
                  <span>{t(floor)}</span>
                  {STOPS.map((s, i) => s.floor === f && <button type="button" key={s.craft} aria-current={i === stop || undefined} onClick={() => walkTo(i)}>{names[s.craft]}</button>)}
                </div>
              ))}
            </nav>
            <button type="button" className="walk-skip" inert={!inside} onClick={() => walkTo(STOPS.length)}><span className="on-wide">{t('Skip the tour')}</span><span className="on-phone">{t('Skip')}</span></button>
          </>
        )}
      </div>
    </section>
  );
}
