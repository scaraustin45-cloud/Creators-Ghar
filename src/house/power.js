// Decides whether this device shows the live 3D house or the same tour as still pictures.
// Office computers, older laptops and cheap phones cannot draw the 3D house smoothly.
const KEY = 'cg_house'; // '3d' or 'pictures' when chosen by hand, 'slow' and the time when the 3D was tried and lagged
const read = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
const write = (value) => { try { localStorage.setItem(KEY, value); } catch { /* storage is off: decided again next time */ } };

// No real graphics chip, or one known to be too slow.
const NO_CHIP = /swiftshader|llvmpipe|softpipe|software|basic render|vmware|virtualbox|svga3d|parallels/i;
const OLD_CHIP = /intel.*\bu?hd graphics|intel.*\bgma\b|mali-(4\d\d|t\d+|g31|g51|g52)|powervr|radeon.{0,8}\br[2-5]\b|radeon hd|geforce (gt )?[2-7]\d\dm?\b/i;
function weakChip() {
  try {
    const gl = document.createElement('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat: true });
    if (!gl) return true;
    const info = gl.getExtension('WEBGL_debug_renderer_info');
    const chip = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    const adreno = Number(/adreno\D{0,8}(\d{3})/i.exec(chip)?.[1]);
    return NO_CHIP.test(chip) || OLD_CHIP.test(chip) || adreno < 616 || adreno === 702;
  } catch { return true; }
}
function decide() {
  const known = read();
  if (known?.startsWith('slow')) { if (Date.now() - Number(known.slice(5)) < 30 * 86400000) return 'pictures'; } // then try again
  else if (known) return known === '3d' ? '3d' : 'pictures';
  const net = navigator.connection;
  if (net?.saveData || /2g|3g/.test(net?.effectiveType || '')) return 'pictures';
  if (navigator.deviceMemory <= 2 || navigator.hardwareConcurrency <= 2 || weakChip()) return 'pictures';
  return '3d';
}

// `data-light` also switches off the page's costly decorations (see light.css).
const mark = (kind) => { document.documentElement.toggleAttribute('data-light', kind === 'pictures'); return kind; };
export const startKind = mark(decide());
export const isLight = () => document.documentElement.hasAttribute('data-light');
export const chosenByHand = () => read() === '3d';
export const tooSlow = (forGood) => { if (forGood) write(`slow ${Date.now()}`); mark('pictures'); };
export const pickHouse = (kind) => { write(kind); window.scrollTo({ top: 0, behavior: 'instant' }); window.location.reload(); };
