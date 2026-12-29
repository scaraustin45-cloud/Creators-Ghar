// Turns one scroll, swipe or key press into one step. `at()` gives the current step (or -1 when the
// section is not filling the screen), `go(step)` moves there. Returns a function that switches it off.
export function stepScroll(section, { last, at, go }) {
  let until = 0, seen = 0, size = 0, touch = null;
  // Returns true when the section took the movement, so the page itself must stay still.
  const step = (way) => {
    const now = at(), next = now + way;
    if (now < 0 || next < 0 || next > last) return false;
    go(next); until = performance.now() + 650;
    return true;
  };
  const onWheel = (e) => {
    if (e.ctrlKey || !e.deltaY || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    const time = performance.now(), power = Math.abs(e.deltaY) * (e.deltaMode ? 33 : 1);
    const fresh = time - seen > 140 || power > size * 1.4 || (power >= 90 && time > until + 350); // not the tail of the last flick
    seen = time; size = power;
    const way = Math.sign(e.deltaY), now = at();
    if (now < 0 || now + way < 0 || now + way > last) { if (time < until) e.preventDefault(); return; }
    e.preventDefault();
    if (time >= until && fresh) step(way);
  };
  const onKey = (e) => {
    const box = e.target.closest?.('input, textarea, select, [contenteditable], [role="dialog"], .cg-modals');
    if (e.defaultPrevented || e.ctrlKey || e.altKey || e.metaKey || (box && box !== section)) return;
    const way = { ArrowDown: 1, PageDown: 1, ArrowUp: -1, PageUp: -1 }[e.key] ?? (e.key === ' ' && !e.target.closest?.('button, a') ? (e.shiftKey ? -1 : 1) : 0);
    if (way && step(way)) e.preventDefault();
  };
  const onStart = (e) => { touch = e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY, mine: null } : null; };
  const onMove = (e) => {
    if (!touch || e.touches.length > 1) return;
    const dx = touch.x - e.touches[0].clientX, dy = touch.y - e.touches[0].clientY;
    if (touch.mine === null) {
      if (Math.hypot(dx, dy) < 4) return;
      const now = at(), next = now + Math.sign(dy);
      touch.mine = Math.abs(dy) > Math.abs(dx) && now >= 0 && next >= 0 && next <= last;
    }
    if (!touch.mine) return;
    if (e.cancelable) e.preventDefault();
    if (!touch.done && Math.abs(dy) > 30) { touch.done = true; step(Math.sign(dy)); }
  };
  window.addEventListener('wheel', onWheel, { passive: false });
  window.addEventListener('keydown', onKey);
  section.addEventListener('touchstart', onStart, { passive: true });
  section.addEventListener('touchmove', onMove, { passive: false });
  return () => { window.removeEventListener('wheel', onWheel); window.removeEventListener('keydown', onKey); section.removeEventListener('touchstart', onStart); section.removeEventListener('touchmove', onMove); };
}
