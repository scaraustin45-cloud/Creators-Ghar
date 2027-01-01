import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';

// Home, Talent, Jobs and Me are separate screens with their own address, so the back button works.
const SCREENS = { talent: 'freelancers', jobs: 'jobs', me: 'bookings' };
export const addressOf = (tab) => `#${Object.keys(SCREENS).find((k) => SCREENS[k] === tab)}`;
const inAddress = () => SCREENS[window.location.hash.slice(1)] || null;
export const infoInAddress = () => /^#(privacy|terms|contact)$/.exec(window.location.hash)?.[1] || null;
export const onPhone = () => window.matchMedia('(max-width: 900px)').matches;
const toTop = (top = 0) => window.scrollTo({ top, behavior: 'instant' });

window.history.scrollRestoration = 'manual'; // usePlace puts every screen where it belongs

export function usePlace() {
  const [tab, setTab] = useState(() => inAddress() || 'freelancers');
  const [home, setHome] = useState(() => !inAddress());
  const homeScroll = useRef(0), first = useRef(true);

  useEffect(() => {
    const look = () => {
      if (/^#(profile-|job\/|house$)/.test(window.location.hash) || infoInAddress()) return; // these open on top of the current screen
      const next = inAddress();
      if (next) setTab(next);
      setHome(!next);
    };
    window.addEventListener('popstate', look); window.addEventListener('hashchange', look);
    return () => { window.removeEventListener('popstate', look); window.removeEventListener('hashchange', look); };
  }, []);

  // Every screen starts at its top; Home comes back where it was left.
  useLayoutEffect(() => {
    if (first.current) { first.current = false; return; }
    toTop(home ? homeScroll.current : 0);
  }, [home, tab]);

  const open = useCallback((next) => {
    if (home) { homeScroll.current = window.scrollY; window.history.pushState({ screen: true }, '', addressOf(next)); }
    else if (next === tab) toTop();
    else window.history.replaceState(window.history.state, '', addressOf(next)); // back always leads Home
    setTab(next); setHome(false);
  }, [home, tab]);

  const goHome = useCallback(() => {
    if (home) { toTop(); return; }
    homeScroll.current = 0;
    if (window.history.state?.screen) window.history.back();
    else { window.history.replaceState(null, '', window.location.pathname); setHome(true); }
  }, [home]);

  return { tab, home, open, goHome };
}
