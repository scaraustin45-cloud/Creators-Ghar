import * as THREE from 'three';

// Renders a small lit mountain range once and returns still photographs of it.
// They fill the TV, prints and monitors, so nothing on screen is a flat drawing.
export function photographMountains(renderer) {
  const N = 380, SIZE = 60, perm = new Uint8Array(512);
  let seed = 4711;
  const rand = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let i = 0; i < 256; i++) perm[i] = i;
  for (let i = 255; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [perm[i], perm[j]] = [perm[j], perm[i]]; }
  for (let i = 0; i < 256; i++) perm[i + 256] = perm[i];
  const grad = (h, x, y) => ((h & 1) ? -x : x) + ((h & 2) ? -y : y);
  const fade = (t) => t * t * t * (t * (t * 6 - 15) + 10), mix = (a, b, t) => a + (b - a) * t;
  const noise = (x, y) => { const X = Math.floor(x) & 255, Y = Math.floor(y) & 255, fx = x - Math.floor(x), fy = y - Math.floor(y), u = fade(fx), v = fade(fy); return mix(mix(grad(perm[perm[X] + Y], fx, fy), grad(perm[perm[X + 1] + Y], fx - 1, fy), u), mix(grad(perm[perm[X] + Y + 1], fx, fy - 1), grad(perm[perm[X + 1] + Y + 1], fx - 1, fy - 1), u), v); };
  const height = (x, z) => { let a = 1, f = 0.055, sum = 0, w = 1; for (let i = 0; i < 7; i++) { let n = 1 - Math.abs(noise(x * f + 40, z * f + 90)); n = n * n * w; w = Math.min(1, n * 1.7); sum += n * a; a *= 0.48; f *= 2.1; } return Math.max(0, sum - 0.75) ** 1.35 * 9; };

  const geo = new THREE.PlaneGeometry(SIZE, SIZE, N, N).rotateX(-Math.PI / 2), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, height(p.getX(i), p.getZ(i)));
  geo.computeVertexNormals();
  const col = new Float32Array(p.count * 3), n = geo.attributes.normal, rock = new THREE.Color('#2b2d33'), snow = new THREE.Color('#e9edf5'), wood = new THREE.Color('#1b241a'), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) { const y = p.getY(i) + noise(p.getX(i) * 2, p.getZ(i) * 2) * 0.9, s = THREE.MathUtils.smoothstep(y, 1.9, 3.3) * THREE.MathUtils.smoothstep(n.getY(i), 0.36, 0.6); c.copy(wood).lerp(rock, THREE.MathUtils.smoothstep(y, 0.9, 2)).lerp(snow, s); col.set([c.r, c.g, c.b], i * 3); }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));

  const scene = new THREE.Scene(), mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 });
  scene.add(new THREE.Mesh(geo, mat));
  const sun = new THREE.DirectionalLight(), hemi = new THREE.HemisphereLight(); scene.add(sun, hemi);
  const skyMat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { top: { value: new THREE.Color() }, low: { value: new THREE.Color() } }, vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'uniform vec3 top, low; varying vec3 d; void main(){ float h = normalize(d).y; gl_FragColor = vec4(mix(low, top, smoothstep(-.02, .42, h)), 1.); }' });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(200, 32, 16), skyMat); scene.add(dome);

  const W = 1024, H = 576, target = new THREE.WebGLRenderTarget(W, H, { samples: 4, colorSpace: THREE.SRGBColorSpace }), cam = new THREE.PerspectiveCamera(20, W / H, 1, 400);
  // Long-lens views from well outside the range, so ridges stack up behind each other.
  const shots = [
    { at: [6, 13, 62], to: [0, 4.6, 0], sun: [-9, 4.5, 2], c: '#ffc79a', i: 3.4, top: '#35568c', low: '#e9b79c', haze: '#a99aa6' },
    { at: [-58, 15, 22], to: [0, 4.4, 0], sun: [-3, 7, 9], c: '#fff3e0', i: 3.2, top: '#2a63a6', low: '#bcd6ea', haze: '#9dbbd3' },
    { at: [56, 12, 30], to: [0, 4.8, 0], sun: [2, 3.4, 9], c: '#ffab7d', i: 3.6, top: '#26315a', low: '#c98a86', haze: '#6f6a85' },
    { at: [-10, 14, -62], to: [0, 4.4, 0], sun: [-8, 5, -5], c: '#e6edff', i: 2.8, top: '#234069', low: '#8fabc8', haze: '#7690ae' },
  ].map((s) => {
    cam.position.set(...s.at); cam.position.y = Math.max(cam.position.y, height(s.at[0], s.at[2]) + 1.4); cam.lookAt(...s.to); dome.position.copy(cam.position);
    sun.position.set(...s.sun); sun.color.set(s.c); sun.intensity = s.i; hemi.color.set(s.top); hemi.groundColor.set('#1d2026'); hemi.intensity = 1.5;
    skyMat.uniforms.top.value.set(s.top); skyMat.uniforms.low.value.set(s.low); scene.fog = new THREE.Fog(s.haze, 34, 118);
    renderer.setRenderTarget(target); renderer.render(scene, cam);
    const px = new Uint8Array(W * H * 4); renderer.readRenderTargetPixels(target, 0, 0, W, H, px);
    const canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H;
    const g = canvas.getContext('2d'), out = g.createImageData(W, H);
    const enc = (v) => { const l = Math.min(1, v / 255); return 255 * (l <= 0.0031308 ? l * 12.92 : 1.055 * l ** (1 / 2.4) - 0.055); };
    const table = Uint8ClampedArray.from({ length: 256 }, (_, i) => enc(i));
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const a = ((H - 1 - y) * W + x) * 4, b = (y * W + x) * 4; out.data[b] = table[px[a]]; out.data[b + 1] = table[px[a + 1]]; out.data[b + 2] = table[px[a + 2]]; out.data[b + 3] = 255; }
    g.putImageData(out, 0, 0);
    return canvas;
  });
  renderer.setRenderTarget(null); target.dispose(); geo.dispose(); mat.dispose(); skyMat.dispose(); dome.geometry.dispose();
  return shots;
}
