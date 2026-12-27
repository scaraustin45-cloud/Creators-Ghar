import { useEffect, useRef } from 'react';

const open = [];
let locks = 0;

// For anything that opens on top of the site. The page behind is out of reach, Escape only reaches the top one,
// and the keyboard goes back to where it was afterwards. `lock` also stops the page behind from scrolling.
export function useScreen(onClose, { lock = false } = {}) {
  const close = useRef(onClose);
  useEffect(() => { close.current = onClose; });
  useEffect(() => {
    const me = {}, before = document.activeElement, behind = () => document.querySelectorAll('.cg > :not(.cg-modals)');
    open.push(me);
    if (lock) locks += 1;
    const set = () => {
      behind().forEach((el) => { el.inert = open.length > 0; });
      document.documentElement.style.overflow = locks ? 'hidden' : '';
    };
    set();
    const esc = (e) => { if (e.key === 'Escape' && !e.defaultPrevented && open.at(-1) === me && close.current) { e.preventDefault(); close.current(); } };
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('keydown', esc);
      open.splice(open.indexOf(me), 1);
      if (lock) locks -= 1;
      set();
      before?.focus?.({ preventScroll: true });
    };
  }, [lock]);
}
