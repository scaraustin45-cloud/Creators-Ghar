import { useCallback, useEffect, useRef, useState } from 'react';
import { STEPS, STOPS, along } from '../house/timeline';
import { chosenByHand, startKind, tooSlow } from '../house/power';
import { t } from '../lib/lang';
import { money } from '../lib/profile';
import { stepScroll } from '../lib/steps';
import Face from './Face';
import './HouseWalk.css';

let engine = null;
const loadEngine = () => (engine ??= import('../house/engine'));
// Fetched alongside the page, not after it. Someone who opens a link to a job or a profile does not pay for the house.
if (startKind === '3d' && /^(#house)?$/.test(window.location.hash)) loadEngine().catch(() => {});

// The same tour as pictures, for devices that cannot draw the 3D house.
const PICTURES = ['camera', 'video', 'thumbnail', 'graphic'];
const PATIENCE = 9000; // milliseconds a visitor waits for the 3D before the pictures take over

const isCalm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const inAddress = () => window.location.hash === '#house'; // so the phone's back button leaves the house

const Door = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 21h16M6 21V4h12v17" /><path className="door-leaf" d="M6 4h12v17H6zM15 12.500v1" /></svg>;

// The house at night with the headline over it. "Step inside" opens the tour on the full screen.
export default function HouseWalk({ shown, names, people, onPick, onOpen, onPerson, onPost, children, ref }) {
  const section = useRef(null), stage = useRef(null), house = useRef(null), after = useRef(null), opener = useRef(null), now = useRef(0);
  const [kind, setKind] = useState(startKind); // '3d' or 'pictures'
  const [state, setState] = useState(startKind === '3d' ? 'loading' : 'ready');
  const [loaded, setLoaded] = useState(0);
  const [step, setStep] = useState(() => (inAddress() ? 1 : 0)); // 0 is the garden, then each stop, then the end
  const [arrived, setArrived] = useState(-1); // the stop the 3D camera has reached
  const [waiting, setWaiting] = useState(false);
  const [underBar, setUnderBar] = useState(true); // the top bar is see-through only over the house
  const touring = step > 0;
  const [wanted, setWanted] = useState(shown); // true once the house has been on the screen
  if (!wanted && (shown || touring)) setWanted(true);
  const stop = kind === 'pictures' ? step - 1 : arrived;

  useEffect(() => {
    const watch = new IntersectionObserver(([e]) => setUnderBar(e.isIntersecting), { rootMargin: '-60px 0px -88% 0px' });
    watch.observe(section.current);
    return () => watch.disconnect();
  }, []);

  // ---------- in and out ----------
  const enter = useCallback(() => {
    opener.current = document.activeElement;
    if (!inAddress()) window.history.pushState({ house: true }, '', '#house');
    setStep(1);
  }, []);
  const out = useCallback(() => {
    const then = after.current; after.current = null;
    setStep(0);
    if (then) setTimeout(then, 60); // once the browser has put the page back where it was
  }, []);
  const leave = useCallback((then) => {
    after.current = typeof then === 'function' ? then : null;
    if (window.history.state?.house) window.history.back();
    else { window.history.replaceState(null, '', window.location.pathname); out(); }
  }, [out]);
  useEffect(() => {
    const look = () => { if (inAddress()) setStep((s) => s || 1); else out(); };
    window.addEventListener('popstate', look); window.addEventListener('hashchange', look);
    return () => { window.removeEventListener('popstate', look); window.removeEventListener('hashchange', look); };
  }, [out]);
  useEffect(() => { if (ref) ref.current = { enter }; }, [ref, enter]);

  useEffect(() => {
    if (!touring) return undefined;
    const page = document.documentElement, before = page.style.overflow;
    page.style.overflow = 'hidden';
    stage.current.focus({ preventScroll: true });
    return () => { page.style.overflow = before; opener.current?.focus?.({ preventScroll: true }); };
  }, [touring]);

  // One scroll, swipe or arrow key, one stop. It lives through the whole tour, so it can tell one flick from the next.
  useEffect(() => { now.current = step; }, [step]);
  useEffect(() => (touring && state === 'ready' ? stepScroll(stage.current, { last: STEPS - 1, at: () => now.current - 1, go: (n) => setStep(n + 1) }) : undefined), [touring, state]);

  const onKeyDown = (e) => {
    if (!touring) return;
    if (e.key === 'Escape') leave();
    if (e.key !== 'Tab') return;
    const stops = [...stage.current.querySelectorAll('button')].filter((b) => b.checkVisibility({ visibilityProperty: true }) && !b.closest('[inert]')), last = stops.at(-1), at = document.activeElement;
    if (e.shiftKey ? at === stops[0] || at === stage.current : at === last) { e.preventDefault(); (e.shiftKey ? last : stops[0])?.focus(); }
  };

  // ---------- the 3D house ----------
  // Swaps it for pictures in place. `forGood` remembers that for the next visit.
  const settle = useCallback((forGood) => { tooSlow(forGood); setWaiting(false); setKind('pictures'); setState('ready'); }, []);
  const loading = wanted && kind === '3d' && (state === 'loading' || waiting);
  useEffect(() => {
    if (!loading) return undefined;
    const late = setTimeout(() => { if (!document.hidden && !chosenByHand()) settle(false); }, PATIENCE);
    return () => clearTimeout(late);
  }, [loading, settle]);

  useEffect(() => {
    if (kind !== '3d' || !wanted) return undefined;
    const el = stage.current, canvas = document.createElement('canvas');
    canvas.setAttribute('aria-hidden', 'true');
    el.prepend(canvas);
    let gone = false;
    const onMove = (at) => setArrived(at > along(STEPS) - 0.35 ? STOPS.length : STOPS.findIndex((s) => at >= s.from && at <= s.to));
    // Tall screens stack the headline under the house, so the house needs to know where it starts.
    const copy = el.querySelector('.hero-copy');
    const measure = () => house.current?.clearance(el.clientHeight > el.clientWidth ? copy.offsetTop / el.clientHeight : 0);
    loadEngine()
      .then(({ createHouse }) => {
        if (gone) return;
        const low = window.matchMedia('(pointer: coarse)').matches || Math.min(window.innerWidth, window.innerHeight) < 700;
        house.current = createHouse(canvas, { low, calm: isCalm(), onMove, onWait: setWaiting, onSlow: () => { if (chosenByHand()) return false; settle(true); return true; }, onProgress: setLoaded, onReady: (error) => { if (gone) return; if (error) { console.error(error); settle(false); return; } setState('ready'); } });
        if (import.meta.env.DEV) window.__house = house.current;
        measure();
      })
      .catch((error) => { console.error('3D house unavailable:', error); if (!gone) settle(false); });
    const sized = new ResizeObserver(measure); sized.observe(copy); sized.observe(el);
    return () => { gone = true; sized.disconnect(); house.current?.dispose(); house.current = null; canvas.remove(); };
  }, [kind, wanted, settle]);

  useEffect(() => {
    if (state !== 'ready' || !house.current) return;
    if (step) { house.current.openRooms(); house.current.go(along(step)); } else house.current.jump(0);
  }, [step, state, kind]);

  const here = touring && STOPS[stop];
  return (
    <section ref={section} className="walk" data-state={state} data-kind={kind} data-touring={touring || undefined} data-under-bar={underBar}>
      <div ref={stage} className="walk-stage" onKeyDown={onKeyDown} {...(touring && { role: 'dialog', 'aria-modal': true, 'aria-label': t('Inside the house'), tabIndex: -1 })}>
        <picture className="walk-poster" aria-hidden="true"><source media="(max-aspect-ratio: 1/1)" srcSet="/house/front-tall.webp" /><img src="/house/front-wide.webp" alt="" fetchPriority="high" /></picture>
        {kind === 'pictures' && touring && <div className="walk-pictures" aria-hidden="true">{PICTURES.map((name, i) => { const at = Math.min(stop, PICTURES.length - 1); return Math.abs(i - at) < 2 && <picture key={name} data-on={i === at || undefined}><source media="(max-aspect-ratio: 1/1)" srcSet={`/house/still/${name}-tall.webp`} /><img src={`/house/still/${name}-wide.webp`} alt="" decoding="async" /></picture>; })}</div>}
        <div className="walk-shade" aria-hidden="true" />
        <div className="hero-copy" inert={touring}>
          {children}
          {/* Pointing at the button already starts fetching the first room. */}
          <button type="button" className="step-in" onPointerEnter={() => house.current?.openRooms()} onClick={enter}><Door />{t('Step inside the house')}</button>
        </div>
        {!touring && <p className="walk-hint" aria-hidden="true">{t('People and jobs are just below')}</p>}

        {touring && (
          <>
            {loading && <p className="walk-wait" role="status">{t('Getting the next room ready')}{state === 'loading' && <span style={{ transform: `scaleX(${loaded})` }} />}</p>}
            {here && (
              <div className="walk-caption" key={stop}>
                <p className="walk-floor">{t('Room {n} of {all}', { n: stop + 1, all: STOPS.length })}</p>
                <h2>{names[here.craft]}</h2>
                <p className="on-wide">{t(here.line)}</p>
                <ul aria-label={t('Example projects')}>{here.examples.map((e) => <li key={e}>{t(e)}</li>)}</ul>
                <div className="row">
                  <button type="button" className="btn" onClick={() => leave(() => onPick(here.craft))}>{t('See freelancers')}</button>
                  <button type="button" className="btn ghost" onClick={() => setStep(stop + 2)}>{t('Next')}{STOPS[stop + 1] && <span className="on-wide">: {names[STOPS[stop + 1].craft]}</span>}</button>
                </div>
              </div>
            )}
            {stop === STOPS.length && (
              <div className="walk-end">
                <div>
                  <h2>{t('These people are ready to work.')}</h2>
                  <ul>{people.map((p) => <li key={p.id}><button type="button" onClick={() => leave(() => onPerson(p))}><Face name={p.name} photo={p.avatarUrl} /><span><b>{p.name}{!p.isDbProfile && <em>{t('Sample')}</em>}</b><small>{t(p.role)}</small></span><strong>{money(p.rate)}</strong></button></li>)}</ul>
                  <div className="row">
                    <button type="button" className="btn" onClick={() => leave(() => onOpen('freelancers'))}>{t('See everyone')}</button>
                    <button type="button" className="btn ghost" onClick={() => leave(onPost)}>{t('Post a job')}</button>
                  </div>
                </div>
              </div>
            )}
            <nav className="walk-rail" aria-label={t('Rooms')}>{STOPS.map((s, i) => <button type="button" key={s.craft} aria-current={i === stop || undefined} data-seen={i <= step - 1 || undefined} onClick={() => setStep(i + 1)}><span>{names[s.craft]}</span></button>)}</nav>
            <button type="button" className="walk-leave" onClick={leave}>{t('Leave')}<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg></button>
          </>
        )}
      </div>
    </section>
  );
}
