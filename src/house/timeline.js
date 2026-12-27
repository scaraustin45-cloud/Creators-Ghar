// The walk through the house. `t` is scroll distance; positions are metres [x, y, z].
// Front door is at z = 0, the garden is +z. Floors sit at y = 0, 3.6 and 7.2.
// `shift` (0..1) moves the subject aside to leave room for the caption.

// `craft` is the index in CATS (Home.jsx). `from`/`to` is when its caption shows.
export const STOPS = [
  { craft: 5, at: 4.9, from: 4.3, to: 5.4, floor: 0, line: 'Shoots, drones and events.', examples: ['Weddings', 'Product shoots', 'Trek and drone footage'] },
  { craft: 0, at: 8.0, from: 7.4, to: 8.5, floor: 1, line: 'Cuts that keep people watching.', examples: ['YouTube vlogs', 'Reels and Shorts', 'Wedding films'] },
  { craft: 1, at: 9.5, from: 9.0, to: 9.95, floor: 1, line: 'Earn the click honestly.', examples: ['YouTube thumbnails', 'Podcast covers', 'Course banners'] },
  { craft: 2, at: 11.0, from: 10.5, to: 11.4, floor: 1, line: 'Brands, posters and posts.', examples: ['Café logos', 'Event posters', 'Product packaging'] },
  { craft: 3, at: 14.2, from: 13.7, to: 14.7, floor: 2, line: 'Make ideas move.', examples: ['Logo stings', 'Explainer videos', 'Lyric videos'] },
  { craft: 7, at: 15.6, from: 15.1, to: 16.05, floor: 2, line: 'Sites for your channel.', examples: ['Portfolio sites', 'Online shops', 'Booking pages'] },
  { craft: 4, at: 17.0, from: 16.5, to: 17.45, floor: 2, line: 'Plan, post and reply.', examples: ['Restaurant pages', 'Content calendars', 'Launch campaigns'] },
  { craft: 6, at: 18.5, from: 18.0, to: 19.1, floor: 2, line: 'Words before the camera rolls.', examples: ['Video scripts', 'Ad copy', 'Documentary narration'] },
];

export const DOOR = [1.35, 2.05];

const KEYS = [
  // t, position, looking at, shift
  [0, [8.5, 2.1, 19], [0, 4.7, 0], 1],
  [0.9, [2.2, 1.8, 11], [0, 3.5, 0], 0.4],
  [1.6, [0, 1.7, 5.2], [0, 1.9, 0], 0],
  [2.15, [0, 1.65, 1.5], [0, 1.55, -6], 0],
  [2.6, [0, 1.6, -1.6], [-1.4, 1.45, -7], 0],
  [3.2, [-0.2, 1.62, -3.2], [-6.2, 1.25, -5.4], 0],
  [3.6, [-0.9, 1.58, -3.9], [-6.6, 1.35, -5.15], 0],
  [4.4, [1.72, 1.45, -5.95], [1.98, 0.93, -7.55], 1],
  [5.2, [1.82, 1.24, -6.36], [2.0, 0.92, -7.5], 1],
  [5.7, [3.4, 1.6, -3.8], [5.4, 1.65, -2.2], 0],
  [6.0, [5.67, 1.65, -1.15], [5.67, 2.3, -6], 0],
  [6.35, [5.67, 3.45, -4.7], [5.67, 5.0, -9], 0],
  [6.7, [5.67, 5.25, -7.9], [4.2, 5.1, -9.6], 0],
  [7.5, [1.25, 5.0, -7.2], [1.0, 4.72, -9.3], 1],
  [8.4, [1.05, 4.9, -7.65], [1.0, 4.72, -9.3], 1],
  [9.1, [-3.2, 4.98, -7.4], [-3.4, 4.7, -9.3], 1],
  [9.8, [-3.35, 4.9, -7.75], [-3.4, 4.7, -9.3], 1],
  [10.6, [-4.55, 5.05, -4.5], [-6.4, 4.5, -4.7], 1],
  [11.3, [-4.85, 4.95, -4.6], [-6.4, 4.5, -4.7], 1],
  [11.75, [-0.8, 5.15, -3.2], [4.4, 5.0, -5.4], 0],
  [12.15, [4.4, 5.2, -1.3], [5.6, 5.35, -3.4], 0],
  [12.35, [5.67, 5.25, -1.15], [5.67, 5.9, -6], 0],
  [12.7, [5.67, 7.05, -4.7], [5.67, 8.6, -9], 0],
  [13.05, [5.67, 8.85, -7.9], [4.2, 8.7, -9.6], 0],
  [13.8, [1.25, 8.6, -7.2], [1.0, 8.32, -9.3], 1],
  [14.6, [1.05, 8.5, -7.65], [1.0, 8.32, -9.3], 1],
  [15.2, [-3.0, 8.55, -7.4], [-3.2, 8.2, -9.3], 1],
  [15.95, [-3.15, 8.45, -7.8], [-3.2, 8.2, -9.3], 1],
  [16.6, [-4.2, 8.45, -5.04], [-5.6, 8.0, -5.1], 1],
  [17.35, [-4.52, 8.33, -5.08], [-5.6, 8.03, -5.1], 1],
  [18.1, [-0.3, 8.65, -4.0], [0, 8.2, -1.8], 1],
  [19.0, [-0.15, 8.6, -3.55], [0, 8.2, -1.8], 1],
  [19.6, [0, 8.75, -2.75], [0, 8.9, 2], 0],
];

export const LENGTH = KEYS[KEYS.length - 1][0];

// The page is divided evenly: the garden, each stop, then the way out. Turns that scroll position into `t`.
const MARKS = [0, ...STOPS.map((s) => s.at), LENGTH];
export const STEPS = MARKS.length - 1;
export function along(step) { const p = Math.min(STEPS, Math.max(0, step)), i = Math.min(STEPS - 1, Math.floor(p)); return MARKS[i] + (MARKS[i + 1] - MARKS[i]) * (p - i); }

// Monotone cubic interpolation: smooth, and never overshoots into a wall.
function track(ts, vs) {
  const n = ts.length, d = [], m = new Array(n).fill(0);
  for (let i = 0; i < n - 1; i++) d[i] = (vs[i + 1] - vs[i]) / (ts[i + 1] - ts[i]);
  for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i]);
  return (t, i) => {
    const h = ts[i + 1] - ts[i], u = (t - ts[i]) / h, u2 = u * u, u3 = u2 * u;
    return (2 * u3 - 3 * u2 + 1) * vs[i] + (u3 - 2 * u2 + u) * h * m[i] + (3 * u2 - 2 * u3) * vs[i + 1] + (u3 - u2) * h * m[i + 1];
  };
}

const ts = KEYS.map((k) => k[0]);
let turn = 0;
const yaws = KEYS.map(([, p, l]) => {
  let y = Math.atan2(-(l[0] - p[0]), -(l[2] - p[2]));
  while (y - turn > Math.PI) y -= 2 * Math.PI;
  while (y - turn < -Math.PI) y += 2 * Math.PI;
  turn = y;
  return y;
});
const pitches = KEYS.map(([, p, l]) => Math.atan2(l[1] - p[1], Math.hypot(l[0] - p[0], l[2] - p[2])));
const tracks = [0, 1, 2].map((a) => track(ts, KEYS.map((k) => k[1][a]))).concat([track(ts, yaws), track(ts, pitches), track(ts, KEYS.map((k) => k[3]))]);

export function sample(t, out) {
  const c = Math.min(LENGTH, Math.max(0, t));
  let i = 0;
  while (i < ts.length - 2 && c > ts[i + 1]) i++;
  [out.x, out.y, out.z, out.yaw, out.pitch, out.shift] = tracks.map((f) => f(c, i));
  return out;
}
