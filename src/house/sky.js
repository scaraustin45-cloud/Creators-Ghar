import * as THREE from 'three';

// The night sky over Nepal, on its own canvas behind the house. Real star positions turn around the
// north celestial pole exactly as the Earth's spin makes them do, only faster.
const RAD = Math.PI / 180, LATITUDE = 28.2 * RAD;
const DAY = 600; // seconds for one full turn of the Earth
const NIGHT = 84, DUSK = 3; // seconds until the Milky Way has crossed the view; then the stars fade and a new night begins
const START = 215 * RAD; // opens with the heart of the Milky Way climbing beside the house

// The brightest stars: right ascension (hours), declination (degrees), magnitude, colour (0 blue, 1 orange).
const BRIGHT = [
  // Scorpius, Sagittarius and the southern sky
  [16.49, -26.4, 1, 1], [17.56, -37.1, 1.6, 0], [17.62, -43, 1.9, 0.4], [16.84, -34.3, 2.3, 0.8], [16.01, -22.6, 2.3, 0], [16.09, -19.8, 2.6, 0], [15.98, -26.1, 2.9, 0], [16.35, -25.6, 2.9, 0], [16.6, -28.2, 2.8, 0], [16.86, -38, 3, 0], [16.91, -42.4, 3.6, 0.6], [17.2, -43.2, 3.3, 0.4], [17.79, -40.1, 3, 0.4], [17.71, -39, 2.4, 0],
  [18.4, -34.4, 1.8, 0.1], [18.92, -26.3, 2, 0], [19.04, -29.9, 2.6, 0.1], [18.35, -29.8, 2.7, 0.8], [18.47, -25.4, 2.8, 0.7], [18.1, -30.4, 3, 0.7], [18.76, -27, 3.2, 0], [19.12, -27.7, 3.3, 0.7],
  [14.66, -60.8, 0.1, 0.5], [14.06, -60.4, 0.6, 0], [12.44, -63.1, 0.8, 0], [12.8, -59.7, 1.3, 0], [12.52, -57.1, 1.6, 1], [12.25, -58.7, 2.8, 0], [14.11, -36.4, 2, 0.7], [22.96, -29.6, 1.2, 0.2], [22.14, -47, 1.7, 0], [1.63, -57.2, 0.5, 0], [6.4, -52.7, -0.6, 0.3],
  // Summer triangle, Cygnus, Aquila, Lyra
  [18.62, 38.8, 0, 0.1], [20.69, 45.3, 1.3, 0.1], [19.85, 8.9, 0.8, 0.2], [20.37, 40.3, 2.2, 0.5], [19.51, 28, 3.1, 0.7], [19.75, 45.1, 2.9, 0], [20.77, 34, 2.5, 0.7], [19.77, 10.6, 2.7, 0.8], [19.92, 6.4, 3.7, 0.6], [19.09, 13.9, 3, 0], [18.83, 33.4, 3.5, 0], [18.98, 32.7, 3.2, 0],
  [17.58, 12.6, 2.1, 0.2], [17.17, -15.7, 2.4, 0.1], [15.58, 26.7, 2.2, 0], [21.74, 9.9, 2.4, 0.9], [23.08, 15.2, 2.5, 0], [23.06, 28.1, 2.4, 0.9], [0.14, 29.1, 2.1, 0], [0.22, 15.2, 2.8, 0], [1.16, 35.6, 2.1, 0.9], [2.06, 42.3, 2.1, 0.7],
  // Orion, Taurus, Gemini, Canis Major
  [5.92, 7.4, 0.5, 1], [5.24, -8.2, 0.1, 0], [5.42, 6.3, 1.6, 0], [5.8, -9.7, 2.1, 0], [5.6, -1.2, 1.7, 0], [5.68, -1.9, 1.8, 0], [5.53, -0.3, 2.2, 0], [5.59, -5.9, 2.8, 0], [6.75, -16.7, -1.4, 0], [7.66, 5.2, 0.3, 0.3], [4.6, 16.5, 0.9, 1], [5.44, 28.6, 1.7, 0], [5.28, 46, 0.1, 0.5], [7.58, 31.9, 1.6, 0.1], [7.76, 28, 1.1, 0.7], [6.98, -29, 1.5, 0], [7.14, -26.4, 1.8, 0.4], [6.38, -18, 2, 0], [6.63, 16.4, 1.9, 0],
  [3.79, 24.1, 2.9, 0], [3.82, 24, 3.6, 0], [3.75, 24.1, 3.7, 0], [3.76, 24.4, 3.9, 0], [3.77, 23.9, 4.1, 0], [3.74, 24.5, 4.3, 0],
  // Big Dipper, North Star, Cassiopeia, spring stars
  [11.06, 61.8, 1.8, 0.7], [11.03, 56.4, 2.4, 0], [11.9, 53.7, 2.4, 0], [12.26, 57, 3.3, 0], [12.9, 56, 1.8, 0], [13.4, 54.9, 2.2, 0], [13.79, 49.3, 1.9, 0], [2.53, 89.3, 2, 0.4], [14.85, 74.2, 2.1, 0.9], [0.68, 56.5, 2.2, 0.8], [0.15, 59.1, 2.3, 0.2], [0.95, 60.7, 2.5, 0], [1.43, 60.2, 2.7, 0.1], [1.91, 63.7, 3.4, 0], [3.41, 49.9, 1.8, 0.4], [14.26, 19.2, 0, 0.8], [13.42, -11.2, 1, 0], [10.14, 12, 1.4, 0], [11.82, 14.6, 2.1, 0.1], [10.33, 19.8, 2.1, 0.8],
];

const toward = (ra, dec) => [Math.cos(dec) * Math.cos(ra), Math.cos(dec) * Math.sin(ra), Math.sin(dec)];
// Galactic axes in star coordinates: towards the galaxy's heart, along its spin, and its north pole.
const HEART = toward(266.405 * RAD, -28.936 * RAD), POLE = toward(192.859 * RAD, 27.128 * RAD);
const SPIN = [POLE[1] * HEART[2] - POLE[2] * HEART[1], POLE[2] * HEART[0] - POLE[0] * HEART[2], POLE[0] * HEART[1] - POLE[1] * HEART[0]];

function stars(count) {
  const at = [], look = [], tint = [], put = ([x, y, z], mag, warm) => { at.push(x * 90, y * 90, z * 90); look.push(mag, Math.random() * 6.283); tint.push(...(warm < 0.3 ? [0.76, 0.85, 1] : warm < 0.65 ? [1, 0.95, 0.86] : [1, 0.79, 0.56])); };
  BRIGHT.forEach(([ra, dec, mag, warm]) => put(toward(ra * 15 * RAD, dec * RAD), mag, warm));
  while (at.length / 3 < count) {
    const z = Math.random() * 2 - 1, a = Math.random() * 2 * Math.PI, r = Math.sqrt(1 - z * z), d = [r * Math.cos(a), r * Math.sin(a), z];
    const off = Math.abs(Math.asin(d[0] * POLE[0] + d[1] * POLE[1] + d[2] * POLE[2])) / RAD;
    if (Math.random() < 0.35 + 0.65 * Math.exp(-off / 11)) put(d, Math.max(2.7, 6.6 + Math.log10(Math.random() + 1e-6) * 1.9), Math.random());
  }
  const g = new THREE.BufferGeometry();
  [['position', at, 3], ['look', look, 2], ['tint', tint, 3]].forEach(([name, list, n]) => g.setAttribute(name, new THREE.Float32BufferAttribute(list, n)));
  return g;
}

export function createSky(house, manager, { low, calm }) {
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  house.before(canvas);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, depth: false });
  const ratio = Math.min(window.devicePixelRatio || 1, low ? 2 : 1.75);
  renderer.setPixelRatio(ratio);

  const scene = new THREE.Scene(), turn = new THREE.Matrix4(), time = { value: 0 }, dim = { value: 1 }, band = { value: null };
  const settings = { depthTest: false, depthWrite: false, toneMapped: false };
  // Colours here are the final screen colours, so nothing is converted on the way out.
  const air = new THREE.Mesh(new THREE.SphereGeometry(95, 32, 20), new THREE.ShaderMaterial({
    ...settings, side: THREE.BackSide,
    uniforms: { band, dim, turn: { value: turn }, heart: { value: new THREE.Vector3(...HEART) }, spin: { value: new THREE.Vector3(...SPIN) }, pole: { value: new THREE.Vector3(...POLE) } },
    vertexShader: 'varying vec3 up; void main() { up = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `
      varying vec3 up; uniform sampler2D band; uniform float dim; uniform mat4 turn; uniform vec3 heart, spin, pole;
      void main() {
        vec3 d = normalize(up), s = (vec4(d, 0.) * turn).xyz; // world to star coordinates
        float h = max(d.y, 0.);
        vec3 c = mix(vec3(.078, .118, .204), vec3(.020, .031, .066), smoothstep(0., .55, h)) + vec3(.035, .045, .05) * exp(-h * 14.);
        float l = atan(dot(s, spin), dot(s, heart)) / 6.2831853 + .5, b = asin(clamp(dot(s, pole), -1., 1.)) / 1.2566371 + .5;
        vec3 milk = texture2D(band, vec2(l, b)).rgb * step(0., b) * step(b, 1.);
        c = 1. - (1. - c) * (1. - milk * smoothstep(-.02, .3, h) * .95 * dim);
        c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 255.; // hides colour steps
        gl_FragColor = vec4(c, 1.);
      }`,
  }));
  const points = new THREE.Points(stars(low ? 6500 : 11000), new THREE.ShaderMaterial({
    ...settings, transparent: true, blending: THREE.AdditiveBlending,
    uniforms: { turn: { value: turn }, time, dim, dot: { value: ratio } },
    vertexShader: `
      attribute vec2 look; attribute vec3 tint; uniform mat4 turn; uniform float time, dim, dot; varying vec3 light; varying float size;
      void main() {
        vec3 p = (turn * vec4(position, 0.)).xyz; float h = p.y / 90., mag = look.x;
        float wink = 1. + (.12 + .3 * exp(-max(h, 0.) * 6.)) * sin(time * (2.2 + look.y * .5) + look.y * 9.) * step(mag, 5.2); // low stars twinkle more
        size = (mag < 2.6 ? 7. + (2.6 - mag) * 2.6 : 2.2 + (6.6 - mag) * .28) * dot;
        light = tint * clamp(pow(10., (4.1 - mag) * .27), .1, 1.) * wink * dim * smoothstep(0., .2, h);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); gl_PointSize = size;
      }`,
    fragmentShader: `
      varying vec3 light; varying float size; uniform float dot;
      void main() {
        float r = length(gl_PointCoord - .5) * size / dot; // screen pixels from the star's middle
        float edge = 1. - smoothstep(.3, .5, r * dot / size);
        float core = exp(-r * r * 1.1), glow = size > 6.5 * dot ? .3 * exp(-r * .75) : 0.;
        gl_FragColor = vec4(light * (core + glow) * edge, 1.);
      }`,
  }));
  air.frustumCulled = points.frustumCulled = false; points.renderOrder = 1;
  scene.add(air, points);

  const loaded = new THREE.TextureLoader(manager).loadAsync('/house/milkyway.webp').then((t) => { t.wrapS = THREE.RepeatWrapping; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; band.value = t; }).catch(() => {}); // stars alone still make a sky

  // Seen from the garden, south is ahead (-z), west is right (+x) and the North Star hangs behind the visitor.
  const aim = (sidereal) => {
    const c = Math.cos(sidereal), s = Math.sin(sidereal), n = Math.sin(LATITUDE), k = Math.cos(LATITUDE);
    turn.set(s, -c, 0, 0, c * k, s * k, n, 0, -c * n, -s * n, k, 0, 0, 0, 0, 1);
  };
  return {
    loaded,
    resize: (w, h) => renderer.setSize(w, h, false),
    draw: (camera, dt) => {
      if (!calm) time.value += dt;
      const hour = time.value % NIGHT, first = time.value < NIGHT;
      dim.value = Math.min(1, first ? 1 : hour / DUSK, (NIGHT - hour) / DUSK);
      aim(START + (hour / DAY) * 2 * Math.PI);
      scene.position.copy(camera.position); // the sky is too far away to walk towards
      renderer.render(scene, camera);
    },
    clock: () => time.value,
    dispose: () => { [air, points].forEach((o) => { o.geometry.dispose(); o.material.dispose(); }); band.value?.dispose(); renderer.dispose(); canvas.remove(); },
  };
}
