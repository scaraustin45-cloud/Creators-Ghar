import { CanvasTexture, SRGBColorSpace } from 'three';

const W = 1024, H = 576;

export function make(draw, w = W, h = H, sharp = 4) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = sharp;
  return t;
}
export const box = (g, x, y, w, h, c, r = 0) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
export const text = (g, s, x, y, size, c = '#cfd3da', weight = 400) => { g.fillStyle = c; g.font = `${weight} ${size}px "Hanken Grotesk", sans-serif`; g.fillText(s, x, y); };

// Mountain photographs, cropped to fill any frame, and the MrXetri channel logo.
let shots = [], logo = null;
export const setPhotos = (list, mark) => { shots = list; logo = mark; };
export function peaks(g, x, y, w, h, seed = 0) {
  const img = shots[seed % shots.length], k = Math.max(w / img.width, h / img.height), sw = w / k, sh = h / k;
  g.drawImage(img, (img.width - sw) * (((seed * 0.37) % 1) * 0.6 + 0.2), (img.height - sh) / 2, sw, sh, x, y, w, h);
}

// Pieces shared by the phone and tablet screens.
export const dot = (g, x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
export const tri = (g, x, y, w, h, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(x, y); g.lineTo(x + w, y + h / 2); g.lineTo(x, y + h); g.fill(); };
export const avatar = (g, x, y, r) => { dot(g, x, y, r, '#000'); if (!logo) return; g.save(); g.beginPath(); g.arc(x, y, r, 0, 7); g.clip(); g.drawImage(logo, x - r, y - r, r * 2, r * 2); g.restore(); };
const youtube = (g, x, y, k) => { box(g, x, y, 60 * k, 42 * k, '#ff0033', 12 * k); tri(g, x + 23 * k, y + 11 * k, 18 * k, 20 * k, '#fff'); text(g, 'YouTube', x + 72 * k, y + 36 * k, 42 * k, '#fff', 600); };
const status = (g, w, c) => { text(g, '9:41', 44, 58, 32, c, 600); box(g, w / 2 - 72, 24, 144, 42, '#000', 21); g.strokeStyle = c; g.lineWidth = 3; g.beginPath(); g.roundRect(w - 96, 35, 46, 23, 7); g.stroke(); box(g, w - 91, 40, 30, 13, c, 3); };
const home = (g, w, h, c) => box(g, w / 2 - 84, h - 16, 168, 6, c, 3);
const video = (g, x, y, w, h, n, len) => { g.save(); g.beginPath(); g.roundRect(x, y, w, h, 16); g.clip(); peaks(g, x, y, w, h, n); g.restore(); g.font = '600 26px "Hanken Grotesk", sans-serif'; const s = g.measureText(len).width; box(g, x + w - s - 32, y + h - 48, s + 20, 36, 'rgba(0,0,0,.82)', 7); text(g, len, x + w - s - 22, y + h - 21, 26, '#fff', 600); };

export const screens = {
  // The television shows the MrXetri channel.
  tv: () => make((g, w, h) => {
    box(g, 0, 0, w, h, '#030507');
    const haze = g.createRadialGradient(270, 300, 20, 270, 300, 620); haze.addColorStop(0, '#0b4f86'); haze.addColorStop(0.5, '#062339'); haze.addColorStop(1, '#030507');
    g.fillStyle = haze; g.fillRect(0, 0, w, h);
    const x = 270, y = 288, r = 190;
    g.save(); g.beginPath(); g.arc(x, y, r, 0, 7); g.clip(); box(g, x - r, y - r, r * 2, r * 2, '#000'); if (logo) g.drawImage(logo, x - r, y - r, r * 2, r * 2); g.restore();
    g.strokeStyle = '#19a4ff'; g.lineWidth = 5; g.beginPath(); g.arc(x, y, r + 7, 0, 7); g.stroke();
    g.fillStyle = '#fff'; g.font = '118px Gloock, Georgia, serif'; g.fillText('MrXetri', 512, 292);
    text(g, 'youtube.com/@MrXetri', 518, 348, 34, '#a9c9e2', 500);
    box(g, 516, 384, 232, 68, '#ff1f2e', 34); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(548, 403); g.lineTo(548, 433); g.lineTo(573, 418); g.fill(); text(g, 'Subscribe', 588, 429, 30, '#fff', 600);
  }),

  // Camera displays: a framed shot with recording marks, and a small self view.
  lcd: (seed, rec) => make((g, w, h) => {
    peaks(g, 0, 0, w, h, seed); g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 1.5;
    [1, 2].forEach((i) => { g.beginPath(); g.moveTo((w * i) / 3, 0); g.lineTo((w * i) / 3, h); g.moveTo(0, (h * i) / 3); g.lineTo(w, (h * i) / 3); g.stroke(); });
    box(g, 0, 0, w, 40, 'rgba(0,0,0,.5)'); box(g, 0, h - 40, w, 40, 'rgba(0,0,0,.5)'); g.fillStyle = '#ff3b3b'; g.beginPath(); g.arc(24, 20, 8, 0, 7); g.fill();
    text(g, rec, 40, 27, 20, '#fff', 600); text(g, '4K  50p', w - 92, 27, 20, '#fff', 600); text(g, 'f/2.8   1/100   ISO 400', 20, h - 13, 20, '#fff', 500);
  }, 512, 300),
  art: (seed, wide) => make((g, w, h) => peaks(g, 0, 0, w, h, seed), wide ? 900 : 512, 640),

  // An Instagram profile, drawn large enough to read on a small phone.
  instagram: () => make((g, w, h) => {
    box(g, 0, 0, w, h, '#fbfbfc'); status(g, w, '#111');
    const tint = g.createLinearGradient(28, 158, 80, 106); [[0, '#ffc93d'], [0.4, '#f5432f'], [0.7, '#d62a80'], [1, '#6c3bd8']].forEach(([at, c]) => tint.addColorStop(at, c));
    box(g, 28, 106, 52, 52, tint, 15); g.strokeStyle = '#fff'; g.lineWidth = 4.5; g.beginPath(); g.roundRect(38, 116, 32, 32, 10); g.stroke(); g.beginPath(); g.arc(54, 132, 8, 0, 7); g.stroke(); dot(g, 64, 122, 2.6, '#fff');
    text(g, 'Instagram', 96, 147, 42, '#111', 600);
    const ring = g.createLinearGradient(30, 350, 190, 190); [[0, '#ffc93d'], [0.45, '#f5432f'], [1, '#a62bb8']].forEach(([at, c]) => ring.addColorStop(at, c));
    dot(g, 116, 268, 84, ring); dot(g, 116, 268, 77, '#fbfbfc'); avatar(g, 116, 268, 70);
    text(g, 'MrXetri', 224, 258, 50, '#111', 600); text(g, 'Video creator', 226, 304, 32, '#5b5f66', 500);
    box(g, 28, 380, 236, 70, '#1877f2', 16); box(g, 276, 380, 236, 70, '#e6e7ea', 16);
    g.textAlign = 'center'; text(g, 'Follow', 146, 426, 33, '#fff', 600); text(g, 'Message', 394, 426, 33, '#111', 600); g.textAlign = 'left';
    for (let i = 0; i < 9; i++) box(g, 71 + (i % 3) * 13, 484 + Math.floor(i / 3) * 13, 10, 10, '#111');
    g.strokeStyle = '#a3a6ac'; g.lineWidth = 4; g.beginPath(); g.roundRect(252, 484, 36, 36, 9); g.stroke(); tri(g, 264, 493, 15, 18, '#a3a6ac');
    g.beginPath(); g.arc(450, 496, 10, 0, 7); g.moveTo(432, 522); g.arc(450, 524, 18, Math.PI, 0); g.stroke();
    box(g, 0, 540, w, 2, '#dcdde0'); box(g, 0, 538, 180, 4, '#111');
    for (let i = 0; i < 9; i++) { const x = (i % 3) * 181, y = 546 + Math.floor(i / 3) * 181; peaks(g, x, y, 178, 178, [1, 0, 2, 3, 1, 0, 2, 3, 1][i] + i * 4); if (i % 4 === 1) tri(g, x + 142, y + 14, 20, 24, '#fff'); }
    box(g, 0, h - 88, w, 88, '#fbfbfc'); box(g, 0, h - 88, w, 2, '#dcdde0'); g.strokeStyle = '#111'; g.lineWidth = 4.5; g.lineJoin = 'round';
    g.beginPath(); g.moveTo(44, h - 34); g.lineTo(44, h - 56); g.lineTo(62, h - 70); g.lineTo(80, h - 56); g.lineTo(80, h - 34); g.closePath(); g.stroke();
    g.beginPath(); g.arc(166, h - 55, 14, 0, 7); g.moveTo(176, h - 45); g.lineTo(186, h - 34); g.stroke(); g.beginPath(); g.roundRect(253, h - 70, 35, 35, 9); g.moveTo(270, h - 62); g.lineTo(270, h - 43); g.moveTo(261, h - 52); g.lineTo(280, h - 52); g.stroke();
    g.beginPath(); g.roundRect(356, h - 70, 35, 35, 9); g.stroke(); tri(g, 368, h - 61, 14, 17, '#111'); avatar(g, 478, h - 52, 19); home(g, w, h, '#111');
  }, 540, 1140, 8),

  // The YouTube channel page on a phone.
  channel: () => make((g, w, h) => {
    box(g, 0, 0, w, h, '#0f0f0f'); status(g, w, '#fff'); youtube(g, 28, 108, 1); g.strokeStyle = '#fff'; g.lineWidth = 5; g.beginPath(); g.arc(482, 128, 14, 0, 7); g.moveTo(492, 139); g.lineTo(504, 151); g.stroke();
    peaks(g, 0, 178, w, 170, 2); avatar(g, 102, 424, 72);
    text(g, 'MrXetri', 196, 422, 54, '#fff', 600); text(g, '@MrXetri', 198, 468, 34, '#aaa', 500);
    box(g, 28, 514, w - 56, 74, '#f1f1f1', 37); g.textAlign = 'center'; text(g, 'Subscribe', w / 2, 563, 36, '#0f0f0f', 600); g.textAlign = 'left';
    ['Home', 'Videos', 'Shorts'].forEach((s, i) => text(g, s, 34 + i * 158, 646, 34, i === 1 ? '#fff' : '#aaa', 600)); box(g, 0, 666, w, 2, '#303030'); box(g, 186, 662, 122, 6, '#fff', 3);
    video(g, 24, 688, w - 48, 266, 0, '12:48'); video(g, 24, 972, w - 48, 266, 7, '9:05');
    home(g, w, h, '#fff');
  }, 540, 1140, 8),

  // YouTube playing full width on the tablet.
  watch: () => make((g, w, h) => {
    box(g, 0, 0, w, h, '#0f0f0f'); youtube(g, 30, 20, 1); box(g, 400, 18, 340, 48, '#222', 24); text(g, 'MrXetri', 426, 52, 28, '#ddd', 500); avatar(g, w - 54, 42, 24);
    g.save(); g.beginPath(); g.roundRect(30, 86, 730, 411, 18); g.clip(); peaks(g, 30, 86, 730, 411, 3); const dim = g.createLinearGradient(0, 380, 0, 497); dim.addColorStop(0, 'rgba(0,0,0,0)'); dim.addColorStop(1, 'rgba(0,0,0,.8)'); g.fillStyle = dim; g.fillRect(30, 380, 730, 117);
    box(g, 50, 446, 690, 7, 'rgba(255,255,255,.35)', 3); box(g, 50, 446, 270, 7, '#ff0033', 3); dot(g, 320, 449, 10, '#ff0033'); tri(g, 52, 464, 18, 21, '#fff'); text(g, '4:12 / 11:30', 86, 484, 24, '#fff', 500); g.restore();
    dot(g, 395, 280, 54, 'rgba(0,0,0,.6)'); tri(g, 379, 252, 46, 56, '#fff');
    text(g, 'A morning above the clouds', 30, 552, 40, '#fff', 600); avatar(g, 66, 622, 36); text(g, 'MrXetri', 118, 634, 38, '#fff', 600); box(g, 300, 590, 196, 62, '#f1f1f1', 31); text(g, 'Subscribe', 330, 632, 31, '#0f0f0f', 600);
    [[520, 'Like'], [644, 'Share']].forEach(([x, s]) => { box(g, x, 590, 112, 62, '#272727', 31); text(g, s, x + (s === 'Like' ? 28 : 20), 631, 29, '#fff', 600); });
    [[1, '8:20'], [6, '14:02'], [4, '6:47']].forEach(([n, len], i) => video(g, 786, 86 + i * 196, 286, 180, n, len));
    home(g, w, h, '#fff');
  }, 1100, 740, 8),

  page: () => make((g, w, h) => {
    box(g, 0, 0, w, h, '#f6f1e6'); g.fillStyle = '#26221c'; g.font = '30px "Courier New", monospace';
    ['EXT. MOUNTAIN PATH - DAWN', '', 'Snow lifts off the ridge.', 'ASHA (20s) checks her', 'camera, breath in the air.', '', '          ASHA', '   One more take. Then', '   we chase the light.', '', 'She walks. We follow.'].forEach((s, i) => g.fillText(s, 46, 96 + i * 52));
  }, 560, 760),
};

// Lit window seen from the garden: warm room light between linen curtains.
export const windowGlow = () => make((g, w, h) => {
  const f = g.createRadialGradient(w / 2, h * 0.35, 10, w / 2, h * 0.5, h * 0.75);
  f.addColorStop(0, '#ffe3ad'); f.addColorStop(0.55, '#e39a4c'); f.addColorStop(1, '#6b3a1b');
  g.fillStyle = f; g.fillRect(0, 0, w, h);
  for (let x = 0; x < w; x++) {
    const edge = Math.min(x, w - x) / w;
    if (edge < 0.32) { const fold = Math.sin(x * 0.32) * 0.5 + Math.sin(x * 0.13) * 0.5; g.fillStyle = `rgba(${fold > 0 ? '255,214,158' : '96,52,24'},${0.16 + Math.abs(fold) * 0.3})`; g.fillRect(x, 0, 1, h); }
  }
}, 128, 256);

export const softBlob = (inner = 'rgba(0,0,0,.75)', outer = 'rgba(0,0,0,0)') => make((g, w, h) => {
  const f = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
  f.addColorStop(0, inner); f.addColorStop(0.45, inner.replace(/[\d.]+\)$/, (n) => `${parseFloat(n) * 0.55})`)); f.addColorStop(1, outer);
  g.fillStyle = f; g.fillRect(0, 0, w, h);
}, 128, 128);

// Light that falls away from a hidden strip: bright along the top edge.
export const fallOff = () => make((g, w, h) => {
  const f = g.createLinearGradient(0, 0, 0, h);
  [[0, 1], [0.12, 0.62], [0.3, 0.3], [0.6, 0.08], [1, 0]].forEach(([at, a]) => f.addColorStop(at, `rgba(255,255,255,${a})`));
  g.fillStyle = f; g.fillRect(0, 0, w, h);
}, 8, 128);
