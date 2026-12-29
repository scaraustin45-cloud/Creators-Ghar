import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';

// On a phone the site works like an app: Home, Talent, Jobs and Me are separate screens with their own
// address, so the back button works. On a wide screen it is one page and only the tab changes.
const SCREENS = { talent: 'freelancers', jobs: 'jobs', me: 'bookings' };
const addressOf = (tab) => `#${Object.keys(SCREENS).find((k) => SCREENS[k] === tab)}`;
const inAddress = () => SCREENS[window.location.hash.slice(1)] || null;
export const infoInAddress = () => /^#(privacy|terms|contact)$/.exec(window.location.hash)?.[1] || null;
export const onPhone = () => window.matchMedia('(max-width: 900px)').matches;
const toMarket = () => document.getElementById('marketplace')?.scrollIntoView({ behavior: 'instant' });

export function usePlace() {
  const [tab, setTab] = useState(() => inAddress() || 'freelancers');
  const [home, setHome] = useState(() => !inAddress());
  const homeScroll = useRef(0), first = useRef(true);

  useEffect(() => {
    if (inAddress() && !onPhone()) toMarket();
    const look = () => {
      if (window.location.hash.startsWith('#profile-') || infoInAddress()) return; // these open on top of the current screen
      const next = inAddress();
      if (next) setTab(next);
      if (next || onPhone()) setHome(!next);
    };
    window.addEventListener('popstate', look); window.addEventListener('hashchange', look);
    return () => { window.removeEventListener('popstate', look); window.removeEventListener('hashchange', look); };
  }, []);

  // Every screen starts at its top; Home comes back where it was left.
  useLayoutEffect(() => {
    if (first.current) { first.current = false; return; }
    if (onPhone()) window.scrollTo({ top: home ? homeScroll.current : 0, behavior: 'instant' });
  }, [home, tab]);

  const open = useCallback((next) => {
    if (onPhone()) {
      if (home) { homeScroll.current = window.scrollY; window.history.pushState({ screen: true }, '', addressOf(next)); }
      else if (next === tab) window.scrollTo({ top: 0, behavior: 'instant' });
      else window.history.replaceState(window.history.state, '', addressOf(next)); // back always leads Home
    }
    setTab(next); setHome(false);
  }, [home, tab]);

  const goHome = useCallback(() => {
    if (home) window.scrollTo({ top: 0, behavior: 'instant' });
    else if (window.history.state?.screen) { homeScroll.current = 0; window.history.back(); }
    else { homeScroll.current = 0; window.history.replaceState(null, '', window.location.pathname); setHome(true); }
  }, [home]);

  return { tab, home, open, goHome, toMarket };
}
