import { CanvasTexture, SRGBColorSpace } from 'three';

const W = 1024, H = 576;
const pick = (a, i) => a[i % a.length];
const rnd = (seed) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

function make(draw, w = W, h = H) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
const box = (g, x, y, w, h, c, r = 0) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
const text = (g, s, x, y, size, c = '#cfd3da', weight = 400) => { g.fillStyle = c; g.font = `${weight} ${size}px "Hanken Grotesk", sans-serif`; g.fillText(s, x, y); };

// Mountain photographs, cropped to fill any frame, and the MrXetri channel logo.
let shots = [], logo = null;
export const setPhotos = (list, mark) => { shots = list; logo = mark; };
function peaks(g, x, y, w, h, seed = 0) {
  const img = shots[seed % shots.length], k = Math.max(w / img.width, h / img.height), sw = w / k, sh = h / k;
  g.drawImage(img, (img.width - sw) * (((seed * 0.37) % 1) * 0.6 + 0.2), (img.height - sh) / 2, sw, sh, x, y, w, h);
}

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

  video: () => make((g, w) => {
    box(g, 0, 0, W, H, '#16171a');
    box(g, 0, 0, w, 26, '#222327');
    ['File', 'Edit', 'Clip', 'Sequence', 'Colour', 'Export'].forEach((s, i) => text(g, s, 14 + i * 78, 18, 13));
    peaks(g, 300, 38, 470, 264, 22);
    box(g, 12, 38, 276, 264, '#1d1e22');
    for (let i = 0; i < 9; i++) peaks(g, 22 + (i % 3) * 88, 50 + Math.floor(i / 3) * 82, 80, 48, 31 + i);
    box(g, 782, 38, 230, 264, '#1d1e22');
    [[860, 110, '#d46a4c'], [940, 110, '#4c8ad4'], [900, 170, '#e0c068']].forEach(([x, y, c]) => { g.strokeStyle = c; g.lineWidth = 7; g.beginPath(); g.arc(x, y, 28, 0, 5.2); g.stroke(); });
    for (let i = 0; i < 4; i++) { box(g, 800, 222 + i * 19, 190, 4, '#35373d', 2); box(g, 800, 222 + i * 19, 60 + i * 31, 4, '#e9b872', 2); }
    box(g, 12, 314, 1000, 250, '#1a1b1f');
    const r = rnd(5);
    ['#7a5cc4', '#5a78cf', '#3f8fb8', '#3c9a74', '#2f8060'].forEach((c, row) => {
      let x = 70 + r() * 30;
      const y = 346 + row * 42;
      text(g, row < 3 ? `V${3 - row}` : `A${row - 2}`, 26, y + 22, 13, '#8b9099');
      while (x < 990) {
        const len = 40 + r() * 150;
        box(g, x, y, Math.min(len, 1004 - x), 34, c, 3);
        if (row > 2) { g.strokeStyle = '#bff0d8'; g.lineWidth = 1; g.beginPath(); for (let i = 4; i < Math.min(len, 1004 - x) - 4; i += 3) { const a = 2 + r() * 12; g.moveTo(x + i, y + 17 - a); g.lineTo(x + i, y + 17 + a); } g.stroke(); }
        x += len + (r() > 0.7 ? 26 : 3);
      }
    });
    box(g, 520, 318, 2, 244, '#ff5a4e');
  }),

  thumb: () => make((g) => {
    box(g, 0, 0, W, H, '#1b1c20');
    box(g, 0, 0, 54, H, '#26272c');
    for (let i = 0; i < 10; i++) box(g, 16, 24 + i * 40, 22, 22, i === 2 ? '#e9b872' : '#494c55', 5);
    peaks(g, 80, 44, 680, 383, 40);
    g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 14;
    text(g, '7 DAYS', 112, 176, 112, '#ffffff', 800);
    text(g, 'TO BASE CAMP', 114, 246, 58, '#ffd27a', 800);
    g.shadowBlur = 0;
    g.strokeStyle = '#5aa7ff'; g.lineWidth = 2; g.strokeRect(104, 80, 430, 182);
    [[104, 80], [534, 80], [104, 262], [534, 262]].forEach(([x, y]) => box(g, x - 5, y - 5, 10, 10, '#fff'));
    for (let i = 0; i < 4; i++) peaks(g, 80 + i * 172, 446, 160, 90, 60 + i);
    box(g, 782, 44, 226, 492, '#24252a');
    ['Headline', 'Subtitle', 'Shadow', 'Mountains', 'Sky'].forEach((s, i) => { box(g, 796, 64 + i * 52, 198, 42, i === 0 ? '#3a4a63' : '#2d2f35', 5); text(g, s, 846, 91 + i * 52, 16); box(g, 804, 71 + i * 52, 32, 28, pick(['#fff', '#ffd27a', '#111', '#6d6683', '#f0a873'], i), 3); });
  }),

  graphic: () => make((g) => {
    box(g, 0, 0, W, H, '#e9e6e0');
    box(g, 0, 0, W, 30, '#2a2b30');
    box(g, 70, 60, 400, 480, '#0f2b2a');
    g.strokeStyle = '#e9b872'; g.lineWidth = 7;
    for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(270, 250, 26 + i * 20, Math.PI, 0); g.stroke(); }
    g.beginPath(); g.moveTo(120, 252); g.lineTo(420, 252); g.stroke();
    text(g, 'Himal Coffee', 142, 340, 42, '#f1e7d5', 600); text(g, 'Roasted in Kathmandu', 160, 378, 21, '#e9b872');
    [['#0f2b2a', 520], ['#e9b872', 610], ['#f1e7d5', 700], ['#a4472f', 790], ['#50746c', 880]].forEach(([c, x]) => box(g, x, 70, 78, 78, c, 6));
    box(g, 520, 180, 200, 240, '#a4472f', 8); box(g, 750, 180, 208, 240, '#f7f3ea', 8);
    g.strokeStyle = '#f1e7d5'; g.lineWidth = 4; for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(620, 310, 18 + i * 15, Math.PI, 0); g.stroke(); }
    g.strokeStyle = '#2f80ed'; g.lineWidth = 2; g.beginPath(); g.moveTo(770, 390); g.bezierCurveTo(800, 200, 900, 420, 940, 220); g.stroke();
    [[770, 390], [940, 220], [852, 310]].forEach(([x, y]) => box(g, x - 5, y - 5, 10, 10, '#2f80ed'));
  }),

  motion: () => make((g) => {
    box(g, 0, 0, W, H, '#101116');
    const glow = g.createRadialGradient(420, 190, 10, 420, 190, 230); glow.addColorStop(0, '#3a2350'); glow.addColorStop(1, '#101116');
    g.fillStyle = glow; g.fillRect(0, 0, 800, 380);
    for (let i = 0; i < 46; i++) { g.strokeStyle = `hsla(${18 + i * 5}, 85%, ${58 + i * 0.3}%, .75)`; g.lineWidth = 1.5; g.beginPath(); g.ellipse(420, 190, 150, 12 + i * 3.1, (i / 46) * Math.PI, 0, Math.PI * 2); g.stroke(); }
    box(g, 810, 0, 214, 380, '#1a1b22');
    ['Position', 'Rotation', 'Scale', 'Opacity', 'Glow', 'Blur'].forEach((s, i) => { text(g, s, 828, 42 + i * 54, 15); box(g, 828, 54 + i * 54, 170, 5, '#33353f', 2); box(g, 828, 54 + i * 54, 40 + ((i * 47) % 120), 5, '#e9b872', 2); });
    box(g, 0, 380, W, 196, '#16171d');
    ['#ff8a5c', '#7fd1ff', '#d7a6ff'].forEach((c, k) => { g.strokeStyle = c; g.lineWidth = 3; g.beginPath(); g.moveTo(40, 540 - k * 20); for (let i = 0; i < 4; i++) { const x = 40 + i * 240; g.bezierCurveTo(x + 110, 540 - k * 20 - (i % 2 ? 0 : 0), x + 130, 420 + k * 24 + (i % 2) * 90, x + 240, (i % 2 ? 540 : 420) - k * (i % 2 ? 20 : -24)); } g.stroke(); });
    box(g, 470, 384, 2, 190, '#fff');
  }),

  code: () => make((g) => {
    box(g, 0, 0, W, H, '#0e131b'); box(g, 0, 0, 190, H, '#121924');
    ['src', '  pages', '    index.jsx', '    booking.jsx', '  styles', '    theme.css', 'package.json'].forEach((s, i) => text(g, s, 18, 44 + i * 30, 16, i === 2 ? '#e9b872' : '#7f8a9b'));
    const r = rnd(9), cols = ['#c792ea', '#82aaff', '#c3e88d', '#f78c6c', '#89ddff', '#d6deeb'];
    for (let i = 0; i < 20; i++) {
      text(g, String(i + 1), 208, 40 + i * 27, 15, '#3f4a5c');
      let x = 246 + [0, 1, 2, 2, 3, 3, 2, 1, 1, 0][i % 10] * 26;
      const n = 1 + Math.floor(r() * 4);
      for (let k = 0; k < n; k++) { const len = 30 + r() * 90; box(g, x, 29 + i * 27, len, 11, pick(cols, Math.floor(r() * 6)), 4); x += len + 12; }
    }
    box(g, 690, 24, 316, 528, '#f4efe6', 8); peaks(g, 690, 24, 316, 210, 77);
    text(g, 'Trek with us', 716, 290, 34, '#1b2430', 700); box(g, 716, 312, 230, 10, '#b9b2a5', 4); box(g, 716, 332, 190, 10, '#b9b2a5', 4); box(g, 716, 366, 130, 40, '#a4472f', 20);
    for (let i = 0; i < 3; i++) peaks(g, 716 + i * 92, 434, 82, 92, 88 + i);
  }),

  social: () => make((g, w, h) => {
    box(g, 0, 0, w, h, '#0f1116'); peaks(g, 0, 90, w, 400, 53);
    g.fillStyle = '#e9b872'; g.beginPath(); g.arc(44, 48, 24, 0, 7); g.fill();
    text(g, 'himal.coffee', 82, 56, 26, '#fff', 600);
    ['#ff5a6e', '#fff', '#fff'].forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.arc(40 + i * 56, 530, 17, 0, 7); g.fill(); });
    text(g, '12,480 likes', 24, 592, 26, '#fff', 600); box(g, 24, 616, 380, 14, '#4a4f5a', 6); box(g, 24, 642, 270, 14, '#4a4f5a', 6);
    for (let i = 0; i < 3; i++) peaks(g, 24 + i * 148, 690, 136, 180, 90 + i);
  }, 480, 900),

  planner: () => make((g) => {
    box(g, 0, 0, W, H, '#f3efe7'); text(g, 'Content plan', 40, 62, 38, '#1c2330', 700);
    for (let i = 0; i < 21; i++) { const x = 40 + (i % 7) * 136, y = 92 + Math.floor(i / 7) * 156; box(g, x, y, 126, 146, '#fff', 8); text(g, String(i + 1), x + 10, y + 24, 17, '#7a7f88'); if (i % 3 !== 1) peaks(g, x + 10, y + 34, 106, 66, 100 + i); if (i % 2) box(g, x + 10, y + 112, 80, 12, pick(['#e9b872', '#a4472f', '#50746c'], i), 6); }
  }),

  script: () => make((g) => {
    box(g, 0, 0, W, H, '#2b2d33'); box(g, 0, 0, W, 34, '#1d1f24'); text(g, 'First Light, draft 3', 24, 23, 16); box(g, 262, 54, 500, 540, '#f7f4ec');
    g.fillStyle = '#26221c'; g.font = '21px "Courier New", monospace';
    ['EXT. MOUNTAIN PATH - DAWN', '', 'Snow lifts off the ridge. ASHA (20s)', 'checks her camera.', '', '               ASHA', '     One more take. Then', '     we chase the light.', '', 'She walks. We follow.', '', 'CUT TO:', '', 'INT. TEA HOUSE - MORNING'].forEach((t, i) => g.fillText(t, 298, 104 + i * 33));
  }),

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
