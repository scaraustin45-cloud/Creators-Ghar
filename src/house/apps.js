// What the computers in the house are running, drawn as close to real creative software as a texture allows.
import { box, dot, make, peaks, text, tri, avatar } from './screens';

const pick = (a, i) => a[i % a.length];
const rnd = (seed) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

let fine = 1; // phones draw the same pictures with fewer pixels
export const setSharpness = (k) => { fine = k; };
const app = (draw, w = 1600, h = 900) => make((g) => { g.scale(fine, fine); draw(g, w, h); }, Math.round(w * fine), Math.round(h * fine), 8);

const line = (g, pts, c, w = 1) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); };
const frame = (g, x, y, w, h, c, lw = 1) => { g.strokeStyle = c; g.lineWidth = lw; g.strokeRect(x, y, w, h); };
const panel = (g, x, y, w, h, tabs, c = '#1f1f1f', bar = '#181818') => { box(g, x, y, w, h, c); box(g, x, y, w, 26, bar); let tx = x + 12; tabs.forEach((s, i) => { text(g, s, tx, y + 18, 13, i ? '#8a8a8a' : '#e4e4e4', i ? 400 : 600); g.font = '600 13px "Hanken Grotesk", sans-serif'; const w_ = g.measureText(s).width; if (!i) box(g, tx, y + 24, w_, 2, '#4b9cf5'); tx += w_ + 22; }); };
const menu = (g, w, badge, tint, items, title) => { box(g, 0, 0, w, 28, '#2b2b2b'); box(g, 10, 5, 19, 18, tint, 4); text(g, badge, 13, 18, 11, '#fff', 700); let x = 44; items.forEach((s) => { text(g, s, x, 19, 13, '#d0d0d0'); x += g.measureText(s).width + 18; }); g.textAlign = 'center'; text(g, title, w / 2 + 90, 19, 13, '#a8a8a8'); g.textAlign = 'left'; ['#6b6b6b', '#6b6b6b', '#c94f4f'].forEach((c, i) => dot(g, w - 66 + i * 22, 14, 5, c)); };
const slider = (g, x, y, w, at, label, value) => { text(g, label, x, y, 12.5, '#b5b5b5'); g.textAlign = 'right'; text(g, value, x + w, y, 12.5, '#5aa5f7'); g.textAlign = 'left'; box(g, x, y + 8, w, 2.5, '#444', 1); box(g, x, y + 8, w * at, 2.5, '#777', 1); dot(g, x + w * at, y + 9, 5, '#cfcfcf'); };
const clip = (g, x, y, w, h, fn) => { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); fn(); g.restore(); };
const mono = (g, s, x, y, size, c) => { g.fillStyle = c; g.font = `${size}px Consolas, "SF Mono", Menlo, monospace`; g.fillText(s, x, y); return g.measureText(s).width; };

// A video editor mid-project: bins, viewer, colour scopes, and a timeline full of cut clips.
const video = () => app((g, w, h) => {
  const r = rnd(5); box(g, 0, 0, w, h, '#101010');
  menu(g, w, 'Cg', '#6a4bd6', ['File', 'Edit', 'Clip', 'Sequence', 'Markers', 'Graphics', 'View', 'Window', 'Help'], 'Everest Vlog 07 - Edited');
  panel(g, 4, 32, 366, 474, ['Project', 'Effects', 'Audio']);
  box(g, 14, 64, 346, 24, '#141414', 4); text(g, 'Search 48 clips', 24, 81, 12.5, '#777');
  for (let i = 0; i < 12; i++) { const x = 14 + (i % 3) * 117, y = 98 + Math.floor(i / 3) * 100; peaks(g, x, y, 110, 66, i * 5 + 1); if (i === 4) frame(g, x - 1, y - 1, 112, 68, '#4b9cf5', 2); text(g, `A${100 + i * 7}.mov`, x, y + 80, 11.5, '#bdbdbd'); g.textAlign = 'right'; text(g, `0:${10 + ((i * 17) % 48)}`, x + 110, y + 80, 11.5, '#7d7d7d'); g.textAlign = 'left'; }
  panel(g, 374, 32, 828, 474, ['Program: Final Cut 03', 'Source']); peaks(g, 430, 66, 716, 392, 22);
  const vig = g.createLinearGradient(0, 340, 0, 458); vig.addColorStop(0, 'rgba(0,0,0,0)'); vig.addColorStop(1, 'rgba(0,0,0,.65)'); g.fillStyle = vig; g.fillRect(430, 340, 716, 118);
  g.textAlign = 'center'; text(g, 'We slept above the clouds', 788, 432, 30, '#fff', 600); text(g, '⏮   ◀   ▶   ▶▶   ⏭', 788, 492, 17, '#cfcfcf'); g.textAlign = 'left';
  mono(g, '00:04:12:18', 390, 491, 16, '#5aa5f7'); mono(g, '00:11:30:02', 1096, 491, 16, '#9a9a9a');
  panel(g, 1206, 32, 390, 474, ['Colour', 'Scopes']);
  box(g, 1218, 66, 366, 128, '#080808'); for (let x = 0; x < 366; x += 1.5) [['255,70,60', 0], ['70,230,110', 1], ['80,130,255', 2]].forEach(([c, k]) => { const m = 70 + Math.sin(x / 38 + k) * 22 + Math.sin(x / 11 + k * 2) * 9, s = 16 + r() * 34; g.fillStyle = `rgba(${c},.3)`; g.fillRect(1218 + x, 66 + m - s * 0.6, 1.4, s); });
  [32, 64, 96].forEach((y) => line(g, [[1218, 66 + y], [1584, 66 + y]], 'rgba(255,255,255,.12)'));
  [[1280, '#c9a24a'], [1401, '#b06a4a'], [1522, '#5a7ec0']].forEach(([x, c], i) => { const wheel = g.createConicGradient(0, x, 262); for (let k = 0; k <= 12; k++) wheel.addColorStop(k / 12, `hsl(${k * 30},85%,52%)`); dot(g, x, 262, 46, wheel); const mid = g.createRadialGradient(x, 262, 2, x, 262, 43); mid.addColorStop(0, '#2a2a2a'); mid.addColorStop(0.7, 'rgba(34,34,34,.92)'); mid.addColorStop(1, 'rgba(30,30,30,.35)'); dot(g, x, 262, 43, mid); dot(g, x + 8 - i * 7, 256 + i * 5, 5, c); frame(g, x + 4 - i * 7, 252 + i * 5, 8, 8, '#fff'); g.textAlign = 'center'; text(g, ['Shadows', 'Midtones', 'Highlights'][i], x, 326, 12, '#a0a0a0'); g.textAlign = 'left'; });
  [['Temperature', 0.38, '-12'], ['Contrast', 0.66, '28'], ['Highlights', 0.4, '-18'], ['Shadows', 0.58, '14'], ['Saturation', 0.62, '118']].forEach(([s, a, v], i) => slider(g, 1222, 356 + i * 31, 358, a, s, v));
  // Timeline
  panel(g, 4, 510, 1520, 386, ['Final Cut 03', 'Reel vertical'], '#1a1a1a'); mono(g, '00:04:12:18', 16, 560, 17, '#5aa5f7');
  for (let i = 0; i < 68; i++) { const x = 176 + i * 20; line(g, [[x, i % 5 ? 562 : 554], [x, 568]], '#666'); if (i % 10 === 0) mono(g, `00:0${3 + Math.floor(i / 30)}:${String((i * 2) % 60).padStart(2, '0')}`, x + 4, 554, 11, '#8a8a8a'); }
  const rows = [['V3', 574, 40, '#b0567d'], ['V2', 617, 46, '#7c5cc9'], ['V1', 666, 62, '#4d6fc4'], ['A1', 732, 50, '#2f8a62'], ['A2', 785, 50, '#2f7f8a'], ['A3', 838, 50, '#7d8a2f']];
  rows.forEach(([name, y, rh, c], row) => {
    box(g, 6, y, 164, rh, '#232323'); box(g, 12, y + rh / 2 - 9, 24, 18, row === 2 || row === 3 ? '#3c6ea8' : '#333', 3); text(g, name, 16, y + rh / 2 + 5, 12, '#e6e6e6', 600); text(g, row < 3 ? 'fx  👁' : 'M  S  R', 112, y + rh / 2 + 5, 12, '#8d8d8d'); box(g, 172, y, 1350, rh, '#151515');
    let x = 176 + (row === 0 ? 170 : row === 1 ? 60 : 0);
    while (x < 1518) {
      const len = Math.min((row === 5 ? 420 : row < 2 ? 70 : 46) + r() * (row > 3 ? 260 : 150), 1520 - x), here = row > 1 || r() > 0.45;
      if (here && len > 12) {
        box(g, x, y + 1, len - 2, rh - 2, c, 2); box(g, x, y + 1, len - 2, 14, 'rgba(0,0,0,.22)');
        if (row === 2) clip(g, x, y + 16, len - 2, rh - 18, () => { for (let k = 0; k < len; k += 78) peaks(g, x + k, y + 16, 76, rh - 18, Math.floor(x + k) % 23); });
        if (row > 2) { g.strokeStyle = 'rgba(222,255,236,.72)'; g.lineWidth = 1; g.beginPath(); for (let i = 2; i < len - 4; i += 2) { const a = (2 + r() * 13) * (0.35 + 0.65 * Math.abs(Math.sin((x + i) / 27))); g.moveTo(x + i, y + rh / 2 + 6 - a); g.lineTo(x + i, y + rh / 2 + 6 + a); } g.stroke(); }
        clip(g, x, y, len - 6, rh, () => text(g, row === 0 ? 'Title' : row === 1 ? 'Overlay' : row === 5 ? 'Music - Himal Drift.wav' : `A${100 + Math.floor(r() * 99)}.mov`, x + 5, y + 12, 10.5, '#fff', 500));
      }
      x += len;
    }
  });
  line(g, [[806, 548], [806, 894]], '#4b9cf5', 2); box(g, 799, 544, 14, 12, '#4b9cf5', 2);
  box(g, 1528, 510, 68, 386, '#1a1a1a'); [0, 1].forEach((k) => { const m = g.createLinearGradient(0, 880, 0, 540); m.addColorStop(0, '#2fae62'); m.addColorStop(0.65, '#c9d048'); m.addColorStop(1, '#e0483c'); box(g, 1540 + k * 18, 540, 13, 340, '#0c0c0c'); g.fillStyle = m; g.fillRect(1540 + k * 18, 632 + k * 22, 13, 248 - k * 22); });
});

// A photo editor with the thumbnail open: tools on the left, colour and layers on the right.
const thumb = () => app((g, w, h) => {
  box(g, 0, 0, w, h, '#282828'); menu(g, w, 'Ph', '#1d6fb8', ['File', 'Edit', 'Image', 'Layer', 'Type', 'Select', 'Filter', 'View', 'Window', 'Help'], '');
  box(g, 0, 28, w, 34, '#3a3a3a'); text(g, 'T', 20, 51, 18, '#e8e8e8', 600); [['Poppins', 52, 150], ['ExtraBold', 210, 110], ['148 pt', 328, 80], ['Sharp', 416, 80]].forEach(([s, x, bw]) => { box(g, x, 34, bw, 22, '#262626', 3); text(g, s, x + 10, 50, 13, '#ddd'); }); box(g, 512, 35, 34, 20, '#fff', 2);
  box(g, 0, 62, 48, h - 62, '#333'); for (let i = 0; i < 18; i++) { const y = 78 + i * 32; if (i === 11) box(g, 6, y - 6, 36, 30, '#1f1f1f', 4); g.strokeStyle = '#c9c9c9'; g.lineWidth = 1.8; g.beginPath(); if (i % 5 === 0) { g.moveTo(17, y); g.lineTo(31, y + 9); g.lineTo(24, y + 11); g.lineTo(20, y + 17); g.closePath(); } else if (i % 5 === 1) g.rect(16, y + 2, 16, 14); else if (i % 5 === 2) g.arc(24, y + 9, 8, 0, 7); else if (i % 5 === 3) { g.moveTo(16, y + 17); g.lineTo(31, y + 1); } else { g.moveTo(16, y + 16); g.quadraticCurveTo(20, y - 6, 32, y + 6); } g.stroke(); } box(g, 20, 680, 20, 20, '#fff'); box(g, 10, 670, 20, 20, '#f2b632'); frame(g, 10, 670, 20, 20, '#ddd');
  box(g, 48, 62, 1212, 28, '#2d2d2d'); box(g, 48, 62, 300, 28, '#454545'); text(g, 'base-camp-thumb.psd @ 82% (RGB/8)', 62, 81, 13, '#e2e2e2'); text(g, 'podcast-cover.psd @ 50%', 372, 81, 13, '#8d8d8d');
  box(g, 48, 90, 1212, 18, '#383838'); for (let i = 0; i < 60; i++) line(g, [[60 + i * 20, i % 5 ? 102 : 94], [60 + i * 20, 108]], '#777');
  box(g, 48, 108, 1212, h - 134, '#1b1b1b');
  const X = 92, Y = 150, TW = 1124, TH = 632; peaks(g, X, Y, TW, TH, 40);
  clip(g, X, Y, TW, TH, () => {
    const shade = g.createLinearGradient(X, 0, X + 760, 0); shade.addColorStop(0, 'rgba(10,8,24,.82)'); shade.addColorStop(1, 'rgba(10,8,24,0)'); g.fillStyle = shade; g.fillRect(X, Y, 760, TH);
    g.lineJoin = 'round'; const word = (s, x, y, size, c, edge) => { g.font = `800 ${size}px "Hanken Grotesk", sans-serif`; g.shadowColor = 'rgba(0,0,0,.75)'; g.shadowBlur = 24; g.shadowOffsetY = 8; g.strokeStyle = '#0c0a16'; g.lineWidth = edge; g.strokeText(s, x, y); g.shadowBlur = g.shadowOffsetY = 0; g.fillStyle = c; g.fillText(s, x, y); };
    word('7 DAYS', X + 48, Y + 250, 210, '#fff', 20); word('TO BASE CAMP', X + 52, Y + 368, 100, '#ffd23c', 16);
    g.save(); g.translate(X + 60, Y + 420); g.rotate(-0.035); box(g, 0, 0, 386, 76, '#ff2d3d', 10); text(g, 'I ALMOST QUIT', 24, 55, 47, '#fff', 800); g.restore();
    const camp = g.createRadialGradient(X + 860, Y + 442, 2, X + 860, Y + 442, 62); camp.addColorStop(0, 'rgba(255,180,70,.9)'); camp.addColorStop(1, 'rgba(255,140,30,0)'); dot(g, X + 860, Y + 442, 62, camp); g.fillStyle = '#ff8a1f'; g.beginPath(); g.moveTo(X + 824, Y + 462); g.quadraticCurveTo(X + 860, Y + 384, X + 896, Y + 462); g.fill(); g.fillStyle = '#ffe9b0'; g.beginPath(); g.moveTo(X + 846, Y + 462); g.quadraticCurveTo(X + 860, Y + 418, X + 874, Y + 462); g.fill();
    g.strokeStyle = '#ff2d3d'; g.lineWidth = 13; g.beginPath(); g.ellipse(X + 860, Y + 430, 116, 92, -0.1, 0, 7); g.stroke();
    box(g, X + TW - 128, Y + TH - 62, 106, 42, 'rgba(0,0,0,.85)', 7); text(g, '18:24', X + TW - 114, Y + TH - 31, 31, '#fff', 700);
  });
  frame(g, X + 38, Y + 82, 746, 196, '#38a0ff', 1.5); [[38, 82], [411, 82], [784, 82], [38, 180], [784, 180], [38, 278], [411, 278], [784, 278]].forEach(([x, y]) => { box(g, X + x - 5, Y + y - 5, 10, 10, '#fff'); frame(g, X + x - 5, Y + y - 5, 10, 10, '#38a0ff', 1.5); });
  box(g, 48, h - 26, 1212, 26, '#303030'); text(g, '82%     1280 x 720 px (72 ppi)', 64, h - 8, 12.5, '#a8a8a8');
  // Colour, properties, layers
  box(g, 1260, 62, 340, h, '#303030'); panel(g, 1264, 64, 332, 206, ['Colour', 'Swatches', 'Gradients'], '#3a3a3a', '#2b2b2b');
  box(g, 1278, 100, 258, 156, '#f2b632'); let fade = g.createLinearGradient(1278, 0, 1536, 0); fade.addColorStop(0, '#fff'); fade.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = fade; g.fillRect(1278, 100, 258, 156); fade = g.createLinearGradient(0, 100, 0, 256); fade.addColorStop(0, 'rgba(0,0,0,0)'); fade.addColorStop(1, '#000'); g.fillStyle = fade; g.fillRect(1278, 100, 258, 156); g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.arc(1476, 116, 6, 0, 7); g.stroke();
  const hue = g.createLinearGradient(0, 100, 0, 256); for (let i = 0; i <= 6; i++) hue.addColorStop(i / 6, `hsl(${i * 60},100%,50%)`); g.fillStyle = hue; g.fillRect(1552, 100, 24, 156);
  panel(g, 1264, 274, 332, 150, ['Properties', 'Adjustments'], '#3a3a3a', '#2b2b2b'); [['Size', 0.7, '148 pt'], ['Tracking', 0.3, '-20'], ['Leading', 0.5, 'Auto']].forEach(([s, a, v], i) => slider(g, 1280, 326 + i * 34, 300, a, s, v));
  panel(g, 1264, 428, 332, h - 432, ['Layers', 'Channels', 'Paths'], '#3a3a3a', '#2b2b2b'); box(g, 1276, 462, 150, 22, '#292929', 3); text(g, 'Normal', 1286, 478, 13, '#ddd'); text(g, 'Opacity 100%', 1478, 478, 13, '#bbb');
  ['7 DAYS', 'TO BASE CAMP', 'I ALMOST QUIT', 'Red circle', 'Curves 1', 'Shade', 'Mountains', 'Background'].forEach((s, i) => { const y = 492 + i * 45; box(g, 1266, y, 328, 43, i === 0 ? '#56606e' : '#424242'); g.strokeStyle = '#cfcfcf'; g.lineWidth = 1.4; g.beginPath(); g.ellipse(1282, y + 22, 7, 4.5, 0, 0, 7); g.stroke(); dot(g, 1282, y + 22, 2, '#cfcfcf'); box(g, 1300, y + 5, 52, 33, i < 3 ? '#f4f4f4' : '#9a9a9a'); if (i < 3) text(g, 'T', 1319, y + 29, 21, '#222', 700); else if (i > 5) peaks(g, 1300, y + 5, 52, 33, 40); else if (i === 3) { g.strokeStyle = '#ff2d3d'; g.lineWidth = 3; g.beginPath(); g.arc(1326, y + 21, 11, 0, 7); g.stroke(); } text(g, s, 1364, y + 27, 14, '#ececec', i ? 400 : 600); if (i < 3) text(g, 'fx', 1570, y + 27, 13, '#bdbdbd', 600); });
});

// A drawing app with a café's whole identity laid out on artboards.
const graphic = () => app((g, w, h) => {
  box(g, 0, 0, w, h, '#4d4d4d'); menu(g, w, 'Ai', '#b86a10', ['File', 'Edit', 'Object', 'Type', 'Select', 'Effect', 'View', 'Window', 'Help'], 'himal-coffee-brand.ai');
  box(g, 0, 28, w, 34, '#3a3a3a'); [['Stroke 2 pt', 60], ['Uniform', 190], ['Basic', 300], ['Opacity 100%', 400]].forEach(([s, x]) => { box(g, x, 34, 100, 22, '#282828', 3); text(g, s, x + 10, 50, 12.5, '#d5d5d5'); });
  box(g, 0, 62, 46, h, '#333'); for (let i = 0; i < 20; i++) { g.strokeStyle = '#cdcdcd'; g.lineWidth = 1.7; const y = 80 + i * 31; g.beginPath(); if (i % 4 === 0) { g.moveTo(16, y); g.lineTo(29, y + 8); g.lineTo(19, y + 16); g.closePath(); } else if (i % 4 === 1) g.arc(23, y + 8, 7, 0, 7); else if (i % 4 === 2) g.rect(16, y + 1, 14, 14); else { g.moveTo(15, y + 15); g.bezierCurveTo(17, y - 6, 27, y + 20, 31, y); } g.stroke(); }
  const board = (n, x, y, bw, bh, c) => { g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = 16; box(g, x, y, bw, bh, c); g.shadowBlur = 0; text(g, n, x, y - 8, 12.5, '#c4c4c4'); };
  const mark = (x, y, k, c) => { g.strokeStyle = c; g.lineWidth = 9 * k; g.lineJoin = 'round'; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - 88 * k, y + 40 * k); g.lineTo(x - 30 * k, y - 42 * k); g.lineTo(x - 4 * k, y - 4 * k); g.lineTo(x + 26 * k, y - 62 * k); g.lineTo(x + 92 * k, y + 40 * k); g.stroke(); g.beginPath(); g.arc(x, y + 58 * k, 60 * k, 0.12, Math.PI - 0.12); g.stroke(); g.lineCap = 'butt'; };
  const name = (x, y, s, c, sub) => { g.textAlign = 'center'; g.fillStyle = c; g.font = `${s}px Gloock, Georgia, serif`; g.fillText('Himal Coffee', x, y); if (sub) text(g, 'ROASTED IN KATHMANDU', x, y + s * 0.62, s * 0.29, sub, 600); g.textAlign = 'left'; };
  board('01 Logo', 84, 108, 560, 430, '#12302c'); mark(364, 236, 1.0, '#e6b565'); name(364, 442, 62, '#f4ead8', '#e6b565');
  board('02 Colours', 84, 588, 560, 130, '#f6f1e7'); ['#12302c', '#e6b565', '#f4ead8', '#a8452d', '#557a70'].forEach((c, i) => { box(g, 100 + i * 107, 604, 98, 74, c, 4); text(g, c.toUpperCase(), 104 + i * 107, 702, 13, '#444', 500); });
  board('03 Menu', 690, 108, 268, 372, '#f6f1e7'); mark(824, 164, 0.42, '#12302c'); name(824, 250, 30, '#12302c'); [['Espresso', '150'], ['Americano', '180'], ['Cappuccino', '240'], ['Yak butter latte', '290'], ['Filter, Ilam beans', '260'], ['Masala chiya', '90']].forEach(([s, p], i) => { text(g, s, 712, 288 + i * 28, 15, '#2b2b2b', 500); g.textAlign = 'right'; text(g, p, 936, 288 + i * 28, 15, '#a8452d', 600); g.textAlign = 'left'; });
  board('04 Poster', 1000, 108, 268, 372, '#a8452d'); peaks(g, 1000, 108, 268, 220, 4); g.fillStyle = 'rgba(168,69,45,.42)'; g.fillRect(1000, 108, 268, 220); g.fillStyle = '#f4ead8'; g.font = '48px Gloock, Georgia, serif'; g.fillText('Wake up', 1020, 384); g.fillText('higher.', 1020, 430); text(g, 'Thamel  /  Patan  /  Pokhara', 1022, 460, 13, '#f4d9a8', 500);
  board('05 Cup', 690, 530, 268, 188, '#e9dfcc'); g.fillStyle = '#12302c'; g.beginPath(); g.moveTo(770, 560); g.lineTo(878, 560); g.lineTo(864, 700); g.lineTo(784, 700); g.fill(); box(g, 762, 548, 124, 16, '#f8f4ec', 5); const curve = g.createLinearGradient(770, 0, 878, 0); curve.addColorStop(0, 'rgba(0,0,0,.4)'); curve.addColorStop(0.35, 'rgba(255,255,255,.12)'); curve.addColorStop(1, 'rgba(0,0,0,.45)'); g.fillStyle = curve; g.beginPath(); g.moveTo(770, 560); g.lineTo(878, 560); g.lineTo(864, 700); g.lineTo(784, 700); g.fill(); mark(824, 622, 0.32, '#e6b565');
  board('06 Card', 1000, 530, 268, 150, '#12302c'); mark(1050, 596, 0.34, '#e6b565'); g.fillStyle = '#f4ead8'; g.font = '23px Gloock, Georgia, serif'; g.fillText('Himal Coffee', 1100, 600); text(g, 'Jhamsikhel, Lalitpur', 1101, 624, 13, '#e6b565');
  frame(g, 262, 162, 206, 202, '#3d8bff', 1.5); [[262, 162], [365, 162], [468, 162], [262, 263], [468, 263], [262, 364], [365, 364], [468, 364]].forEach(([x, y]) => { box(g, x - 4.5, y - 4.5, 9, 9, '#fff'); frame(g, x - 4.5, y - 4.5, 9, 9, '#3d8bff', 1.5); });
  box(g, 1320, 62, 280, h, '#353535'); panel(g, 1324, 64, 272, 190, ['Properties', 'Libraries'], '#404040', '#2f2f2f'); ['X  364 px', 'Y  262 px', 'W  230 px', 'H  190 px'].forEach((s, i) => { box(g, 1338 + (i % 2) * 126, 104 + Math.floor(i / 2) * 32, 116, 24, '#2a2a2a', 3); text(g, s, 1348 + (i % 2) * 126, 121 + Math.floor(i / 2) * 32, 13, '#ddd'); }); box(g, 1338, 184, 26, 26, '#e6b565'); text(g, 'Fill', 1376, 202, 13, '#ccc'); box(g, 1452, 184, 26, 26, '#12302c'); text(g, 'Stroke', 1490, 202, 13, '#ccc');
  panel(g, 1324, 258, 272, 210, ['Swatches', 'Brushes'], '#404040', '#2f2f2f'); for (let i = 0; i < 40; i++) box(g, 1338 + (i % 8) * 31, 296 + Math.floor(i / 8) * 31, 27, 27, i < 5 ? ['#12302c', '#e6b565', '#f4ead8', '#a8452d', '#557a70'][i] : `hsl(${i * 23},${40 + (i % 4) * 12}%,${30 + (i % 5) * 10}%)`);
  panel(g, 1324, 472, 272, 424, ['Layers', 'Artboards'], '#404040', '#2f2f2f'); ['Mountain mark', 'Wordmark', 'Tagline', 'Menu', 'Poster', 'Cup mockup', 'Card', 'Background'].forEach((s, i) => { const y = 502 + i * 38; box(g, 1326, y, 268, 36, i ? '#494949' : '#566a86'); box(g, 1326, y, 4, 36, pick(['#4f8dff', '#ff5d5d', '#4fd07a', '#f0c040'], i)); box(g, 1356, y + 5, 38, 26, pick(['#12302c', '#f4ead8', '#a8452d'], i), 2); text(g, s, 1406, y + 23, 13.5, '#e6e6e6'); });
  box(g, 0, h - 24, 1320, 24, '#303030'); text(g, '78%    Selection', 62, h - 7, 12.5, '#b0b0b0');
});

// Motion graphics on the ultra-wide: composition, effects, layers with keyframes and the speed graph.
const motion = () => app((g, w, h) => {
  box(g, 0, 0, w, h, '#141414'); menu(g, w, 'Mo', '#5a2fb0', ['File', 'Edit', 'Composition', 'Layer', 'Effect', 'Animation', 'View', 'Window', 'Help'], 'channel-intro-v4.aep');
  panel(g, 4, 32, 330, 416, ['Project', 'Effect Controls'], '#202020'); [['▼ Glow', 1], ['Threshold', 0.6, '58%'], ['Radius', 0.5, '42'], ['Intensity', 0.35, '1.4'], ['▼ Turbulent Displace', 1], ['Amount', 0.44, '36'], ['Size', 0.7, '88'], ['Evolution', 0.25, '1x +92°']].forEach(([s, a, v], i) => (v ? slider(g, 30, 84 + i * 44, 284, a, s, v) : text(g, s, 16, 90 + i * 44, 14, '#e2e2e2', 600)));
  panel(g, 338, 32, 1180, 416, ['Composition: Intro 1080p', 'Layer', 'Footage'], '#1b1b1b'); const cx = 928, cy = 250, sky = g.createRadialGradient(cx, cy, 20, cx, cy, 420); sky.addColorStop(0, '#4b1d72'); sky.addColorStop(0.5, '#1a0b33'); sky.addColorStop(1, '#070310'); clip(g, 612, 66, 632, 356, () => {
    g.fillStyle = sky; g.fillRect(612, 66, 632, 356); const r = rnd(8); for (let i = 0; i < 170; i++) dot(g, 612 + r() * 632, 66 + r() * 356, 0.5 + r() * 1.4, `rgba(255,220,255,${0.2 + r() * 0.7})`);
    g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 70; i++) { g.strokeStyle = `hsla(${265 + i * 1.9},95%,${56 + (i % 9)}%,.32)`; g.lineWidth = 1.5; g.beginPath(); g.ellipse(cx, cy - 10, 128, 10 + i * 1.72, (i / 70) * Math.PI, 0, 7); g.stroke(); } const core = g.createRadialGradient(cx, cy - 10, 4, cx, cy - 10, 150); core.addColorStop(0, 'rgba(255,150,240,.55)'); core.addColorStop(1, 'rgba(120,40,220,0)'); dot(g, cx, cy - 10, 150, core); g.globalCompositeOperation = 'source-over';
    g.textAlign = 'center'; g.shadowColor = '#ff7be8'; g.shadowBlur = 26; g.fillStyle = '#fff'; g.font = '64px Gloock, Georgia, serif'; g.fillText('First Light', cx, cy + 10); g.shadowBlur = 0; g.textAlign = 'left';
  }); frame(g, 644, 84, 568, 320, 'rgba(255,255,255,.18)'); text(g, '100%   Full   0:00:02:14', 620, 440, 12.5, '#a5a5a5');
  panel(g, 1522, 32, 374, 416, ['Preview', 'Effects & Presets'], '#202020'); text(g, '⏮   ◀◀   ▶   ▶▶   ⏭', 1610, 88, 18, '#d8d8d8'); box(g, 1536, 106, 346, 24, '#141414', 4); text(g, 'glow', 1548, 123, 13, '#ddd'); ['Animation Presets', 'Blur & Sharpen', 'Colour Correction', 'Distort', 'Generate', 'Noise & Grain', 'Simulation', 'Stylise', '    Glow', '    Roughen Edges'].forEach((s, i) => { if (i === 8) box(g, 1524, 146 + i * 28, 370, 26, '#33466a'); text(g, (i < 8 ? '▶  ' : '') + s, 1540, 164 + i * 28, 13.5, i === 8 ? '#fff' : '#bcbcbc'); });
  panel(g, 4, 452, w - 8, h - 456, ['Intro 1080p', 'Outro', 'Logo sting'], '#1c1c1c'); mono(g, '0:00:02:14', 16, 504, 19, '#5aa5f7'); for (let i = 0; i < 60; i++) { line(g, [[676 + i * 20.4, i % 5 ? 502 : 494], [676 + i * 20.4, 508]], '#6a6a6a'); if (i % 10 === 0) text(g, `${String(i / 10).padStart(2, '0')}s`, 680 + i * 20.4, 494, 11.5, '#9a9a9a'); }
  ['First Light', 'Ring glow', 'Ring lines', 'Dust', 'Light leak', 'Camera 1', 'Background'].forEach((s, i) => { const y = 512 + i * 39, c = pick(['#c2566a', '#8d5fd0', '#6d74d8', '#4a93c4', '#c2924a', '#b05aa8', '#5f6a78'], i), x0 = 676 + [180, 60, 40, 0, 330, 0, 0][i], x1 = 676 + [1100, 1220, 1220, 1220, 840, 1220, 1220][i]; box(g, 6, y, 664, 37, i === 1 ? '#3a3f4c' : '#262626'); box(g, 70, y + 11, 15, 15, c, 2); text(g, String(i + 1), 98, y + 24, 13, '#9a9a9a'); text(g, s, 124, y + 24, 14, '#ececec', i === 1 ? 600 : 400); ['Add', 'Screen', 'Normal'].slice(i % 3, (i % 3) + 1).forEach((m) => { box(g, 420, y + 8, 96, 21, '#171717', 3); text(g, m, 430, y + 23, 12.5, '#c5c5c5'); }); text(g, 'None', 556, y + 24, 12.5, '#8a8a8a'); box(g, 676, y, 1218, 37, '#181818'); box(g, x0, y + 6, x1 - x0, 25, c, 2); box(g, x0, y + 6, x1 - x0, 7, 'rgba(255,255,255,.16)');
    if (i !== 6) [0.08, 0.24, 0.3, 0.52, 0.7, 0.88].slice(i % 3).forEach((a) => { const kx = x0 + (x1 - x0) * a; g.save(); g.translate(kx, y + 21); g.rotate(Math.PI / 4); box(g, -5, -5, 10, 10, '#ffe27a'); frame(g, -5, -5, 10, 10, '#4a3a08'); g.restore(); }); });
  line(g, [[1060, 486], [1060, h - 6]], '#4b9cf5', 2); box(g, 1052, 482, 16, 13, '#4b9cf5', 2);
}, 1900, 800);

// Real code on the big screen, and the site it builds on the laptop.
const CODE = `import { useState } from 'react';
import { motion } from 'framer-motion';
import { treks } from '../data/treks';
import Photo from '../ui/Photo';

// The booking page for one trek.
export default function Booking({ slug }) {
  const trek = treks.find((t) => t.slug === slug);
  const [people, setPeople] = useState(2);
  const [date, setDate] = useState(trek.next);
  const total = trek.price * people;

  async function book(event) {
    event.preventDefault();
    const reply = await fetch('/api/book', {
      method: 'POST',
      body: JSON.stringify({ slug, people, date }),
    });
    if (!reply.ok) throw new Error('Try again');
  }

  return (
    <motion.main className="booking" layout>
      <Photo src={trek.cover} alt={trek.name} />
      <h1>{trek.name}</h1>
      <p>{trek.days} days, up to {trek.height} m</p>
      <form onSubmit={book}>
        <Stepper value={people} onChange={setPeople} />
        <Calendar value={date} onChange={setDate} />
        <button>Book for Rs {total}</button>
      </form>
    </motion.main>
  );
}`.split('\n');
const TOKEN = /(\/\/.*$)|('[^']*'|"[^"]*")|\b(import|from|export|default|return|const|async|await|if|throw|new)\b|\b(function)\b|(<\/?[A-Za-z.]+|\/?>)|\b(\d+)\b|([A-Za-z_]\w*)(?=\()|([A-Za-z_]\w*)|(\s+)|(.)/g;
const INK = [null, '#6a9955', '#ce9178', '#c586c0', '#569cd6', '#4ec9b0', '#b5cea8', '#dcdcaa', '#9cdcfe', null, '#d4d4d4'];
const code = () => app((g, w, h) => {
  box(g, 0, 0, w, h, '#1e1e1e'); box(g, 0, 0, w, 30, '#323233'); ['File', 'Edit', 'Selection', 'View', 'Go', 'Run', 'Terminal', 'Help'].forEach((s, i) => text(g, s, 44 + i * 66, 20, 13, '#cccccc')); box(g, 640, 5, 380, 20, '#3c3c3c', 5); g.textAlign = 'center'; text(g, 'trek-with-us', 830, 20, 13, '#c5c5c5'); g.textAlign = 'left'; box(g, 14, 8, 15, 14, '#2489ca', 3);
  box(g, 0, 30, 50, h, '#333333'); for (let i = 0; i < 6; i++) { g.strokeStyle = i ? '#858585' : '#fff'; g.lineWidth = 2; const y = 62 + i * 50; g.beginPath(); if (i % 3 === 0) { g.rect(16, y - 8, 13, 17); g.rect(21, y - 12, 13, 17); } else if (i % 3 === 1) { g.arc(23, y - 3, 8, 0, 7); g.moveTo(29, y + 4); g.lineTo(36, y + 11); } else { g.arc(17, y - 7, 4, 0, 7); g.moveTo(17, y - 3); g.lineTo(17, y + 10); g.moveTo(33, y - 3); g.quadraticCurveTo(32, y + 5, 19, y + 6); } g.stroke(); } box(g, 0, 40, 2, 44, '#fff');
  box(g, 50, 30, 248, h, '#252526'); text(g, 'EXPLORER', 70, 56, 12, '#bbbbbb'); [['▾ TREK-WITH-US', 0, '#eee'], ['▸ public', 1], ['▾ src', 1], ['▸ api', 2], ['▾ data', 2], ['treks.js', 3, '#e2c08d'], ['▾ pages', 2], ['Home.jsx', 3], ['Booking.jsx', 3, '#fff'], ['Gallery.jsx', 3], ['Guides.jsx', 3], ['▾ ui', 2], ['Calendar.jsx', 3], ['Photo.jsx', 3], ['Stepper.jsx', 3, '#73c991'], ['theme.css', 2], ['App.jsx', 2], ['main.jsx', 2], ['index.html', 1], ['package.json', 1], ['vite.config.js', 1], ['README.md', 1]].forEach(([s, d, c], i) => { const y = 84 + i * 25; if (i === 8) box(g, 50, y - 17, 248, 25, '#37373d'); if (/\./.test(s)) box(g, 60 + d * 15, y - 9, 9, 9, /css|html/.test(s) ? '#519aba' : /json|md/.test(s) ? '#cbcb41' : '#61dafb', 2); text(g, s, (/\./.test(s) ? 76 : 62) + d * 15, y, 14.5, c || '#cccccc'); });
  box(g, 298, 30, w, 36, '#252526'); [['Booking.jsx', '#fff', '#1e1e1e'], ['treks.js', '#969696', '#2d2d2d'], ['theme.css', '#969696', '#2d2d2d']].forEach(([s, c, bg], i) => { box(g, 298 + i * 152, 30, 150, 36, bg); box(g, 312 + i * 152, 43, 10, 10, i === 2 ? '#519aba' : '#61dafb', 2); text(g, s, 330 + i * 152, 53, 14.5, c); text(g, '×', 430 + i * 152, 53, 16, '#999'); }); box(g, 298, 30, 150, 2, '#0e88d8');
  text(g, 'src  ›  pages  ›  Booking.jsx  ›  Booking', 318, 86, 13, '#9d9d9d');
  box(g, 356, 96 + 9 * 21 + 2, 1130, 21, '#2a2d2e'); CODE.forEach((s, i) => { const y = 112 + i * 21; g.textAlign = 'right'; mono(g, String(i + 1), 342, y, 15, i === 9 ? '#c6c6c6' : '#858585'); g.textAlign = 'left'; let x = 366; for (const m of s.matchAll(TOKEN)) { const k = m.findIndex((v, n) => n && v !== undefined); x += mono(g, m[0], x, y, 16.2, INK[k] || '#d4d4d4'); } });
  for (let i = 0; i < CODE.length; i++) { let x = 1500; CODE[i].trim().split(' ').forEach((t, k) => { box(g, x + (CODE[i].length - CODE[i].trimStart().length) * 1.4, 98 + i * 3.4, t.length * 1.5, 1.8, pick(['#c586c0', '#9cdcfe', '#ce9178', '#d4d4d4'], k + i)); x += t.length * 1.5 + 2; }); } box(g, 1494, 96, 106, 74, 'rgba(120,120,120,.18)');
  box(g, 298, 724, w, 150, '#181818'); line(g, [[298, 724], [w, 724]], '#3f3f46'); ['PROBLEMS', 'OUTPUT', 'TERMINAL', 'PORTS'].forEach((s, i) => { text(g, s, 320 + i * 104, 748, 12.5, i === 2 ? '#e7e7e7' : '#8f8f8f'); }); box(g, 528, 755, 66, 1.5, '#e7e7e7');
  [['$ npm run dev', '#d4d4d4'], ['  VITE  ready in 214 ms', '#4ec96a'], ['  ➜  Local:   http://localhost:5173/', '#6cb8e6'], ['  10:42:07 [vite] hmr update /src/pages/Booking.jsx', '#9d9d9d'], ['$ ▌', '#d4d4d4']].forEach(([s, c], i) => mono(g, s, 320, 778 + i * 21, 15, c));
  box(g, 0, h - 26, w, 26, '#0a78c2'); text(g, '⎇ main*     0 errors     2 warnings', 16, h - 8, 13, '#fff'); g.textAlign = 'right'; text(g, 'Ln 10, Col 24     Spaces: 2     UTF-8     JavaScript JSX', w - 20, h - 8, 13, '#fff'); g.textAlign = 'left';
});

const chrome = (g, w, url, tab) => { box(g, 0, 0, w, 44, '#dfe1e6'); ['#ff5f57', '#febc2e', '#28c840'].forEach((c, i) => dot(g, 26 + i * 24, 23, 7, c)); box(g, 110, 9, 290, 36, '#fff', 9); text(g, tab, 134, 33, 16, '#333', 500); box(g, 0, 44, w, 48, '#fff'); text(g, '‹   ›   ↻', 24, 76, 24, '#666'); box(g, 132, 52, w - 260, 32, '#eef0f3', 16); text(g, url, 156, 74, 17, '#444'); dot(g, w - 48, 68, 14, '#a8452d'); };
const site = () => app((g, w, h) => {
  box(g, 0, 0, w, h, '#faf7f1'); chrome(g, w, 'localhost:5173', 'Trek with us'); peaks(g, 0, 92, w, 560, 77); const s = g.createLinearGradient(0, 92, 0, 652); s.addColorStop(0, 'rgba(12,16,28,.5)'); s.addColorStop(0.5, 'rgba(12,16,28,.08)'); s.addColorStop(1, 'rgba(12,16,28,.7)'); g.fillStyle = s; g.fillRect(0, 92, w, 560);
  g.fillStyle = '#fff'; g.font = '34px Gloock, Georgia, serif'; g.fillText('Trek with us', 56, 146); ['Treks', 'Guides', 'Stories', 'Gallery'].forEach((t, i) => text(g, t, 960 + i * 100, 144, 19, '#fff', 500)); box(g, 1372, 116, 150, 44, '#e9b050', 22); text(g, 'Book now', 1402, 145, 20, '#2a1c05', 600);
  g.fillStyle = '#fff'; g.font = '104px Gloock, Georgia, serif'; g.fillText('Walk where the', 56, 460); g.fillText('sky begins.', 56, 566); text(g, 'Small groups, local guides, 12 routes across the Himalaya.', 62, 616, 25, '#eef', 500);
  ['Everest Base Camp', 'Annapurna Circuit', 'Langtang Valley', 'Mardi Himal'].forEach((t, i) => { const x = 56 + i * 378; g.shadowColor = 'rgba(40,30,20,.2)'; g.shadowBlur = 18; box(g, x, 690, 352, 280, '#fff', 14); g.shadowBlur = 0; g.save(); g.beginPath(); g.roundRect(x, 690, 352, 190, [14, 14, 0, 0]); g.clip(); peaks(g, x, 690, 352, 190, i * 3 + 1); g.restore(); text(g, t, x + 20, 916, 23, '#1d2430', 600); text(g, `${[14, 16, 8, 5][i]} days`, x + 20, 948, 18, '#7a7468', 500); g.textAlign = 'right'; text(g, `Rs ${['98,000', '86,000', '42,000', '28,000'][i]}`, x + 332, 948, 18, '#a8452d', 600); g.textAlign = 'left'; });
}, 1600, 1000);

// A script being written: scene list, page, notes.
const script = () => app((g, w, h) => {
  box(g, 0, 0, w, h, '#26272b'); box(g, 0, 0, w, 40, '#36373c'); ['#ff5f57', '#febc2e', '#28c840'].forEach((c, i) => dot(g, 26 + i * 24, 20, 7, c)); g.textAlign = 'center'; text(g, 'First Light, draft 3', w / 2, 26, 17, '#dcdcdc', 500); g.textAlign = 'left';
  box(g, 0, 40, 300, h, '#2e2f34'); text(g, 'SCENES', 24, 78, 15, '#8f939c', 600); ['1  Mountain path', '2  Tea house', '3  The bridge', '4  Storm', '5  Summit ridge', '6  Home'].forEach((s, i) => { if (!i) box(g, 12, 94, 276, 42, '#465068', 7); text(g, s, 28, 122 + i * 48, 19, i ? '#bfc3cb' : '#fff', i ? 400 : 600); });
  g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 24; box(g, 372, 80, 800, h, '#fbfaf6'); g.shadowBlur = 0; g.fillStyle = '#222'; g.font = '27px "Courier New", monospace';
  ['EXT. MOUNTAIN PATH - DAWN', '', 'Snow lifts off the ridge. ASHA (20s)', 'checks her camera, breath in the air.', '', '                ASHA', '        One more take. Then we', '        chase the light.', '', 'She walks. We follow, close behind.', '', '                PEMBA (O.S.)', '        The weather will not wait.', '', 'Asha looks up. The first sun touches', 'the peak.', '', '                              CUT TO:', '', 'INT. TEA HOUSE - MORNING', '', 'Steam, wool, a radio playing low.'].forEach((s, i) => { g.font = `${/^(EXT|INT)/.test(s) ? 'bold ' : ''}27px "Courier New", monospace`; g.fillText(s, 446, 160 + i * 38); }); box(g, 446 + 27 * 16.2, 480, 3, 30, '#2f7bf0');
  box(g, 1220, 80, 340, 210, '#f3dc8a', 6); ['Shoot this at 5:40.', 'Drone up only if the', 'wind drops. Ask Pemba', 'about the bridge.'].forEach((s, i) => text(g, s, 1244, 128 + i * 38, 23, '#4a3b0c', 500)); peaks(g, 1220, 320, 340, 210, 3); text(g, 'Location still, day 1', 1224, 560, 18, '#a9adb6');
}, 1600, 1000);

// The channel page on the second screen.
const channel = () => app((g, w, h) => {
  box(g, 0, 0, w, h, '#0f0f0f'); box(g, 26, 22, 48, 34, '#ff0033', 9); tri(g, 44, 31, 15, 16, '#fff'); text(g, 'YouTube', 84, 50, 30, '#fff', 600); box(g, 520, 18, 560, 42, '#121212', 21); frame(g, 540, 18, 520, 42, '#303030'); text(g, 'MrXetri', 552, 46, 20, '#ddd'); avatar(g, w - 54, 40, 20);
  g.save(); g.beginPath(); g.roundRect(80, 84, w - 160, 216, 18); g.clip(); peaks(g, 80, 84, w - 160, 216, 2); g.restore(); avatar(g, 176, 412, 90); g.fillStyle = '#fff'; g.font = '76px Gloock, Georgia, serif'; g.fillText('MrXetri', 300, 408); text(g, '@MrXetri', 304, 448, 27, '#aaa', 500); box(g, 304, 466, 176, 50, '#f1f1f1', 25); text(g, 'Subscribe', 336, 499, 24, '#0f0f0f', 600);
  ['Home', 'Videos', 'Shorts', 'Playlists'].forEach((s, i) => text(g, s, 84 + i * 128, 566, 24, i === 1 ? '#fff' : '#aaa', 600)); box(g, 80, 582, w - 160, 1.5, '#303030'); box(g, 208, 579, 78, 4, '#fff');
  [[0, '12:48'], [7, '9:05'], [6, '14:02']].forEach(([n, len], i) => { const x = 80 + i * 490; g.save(); g.beginPath(); g.roundRect(x, 610, 462, 260, 16); g.clip(); peaks(g, x, 610, 462, 260, n); g.restore(); box(g, x + 378, 824, 72, 34, 'rgba(0,0,0,.82)', 6); text(g, len, x + 387, 849, 22, '#fff', 600); });
});

export const apps = { video, thumb, graphic, motion, code, site, script, channel };
