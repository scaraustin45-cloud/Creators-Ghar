import React, { useEffect, useRef } from 'react';

export default function RealisticSaturn({ size = 118, className = '' }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    // Wider canvas so tilted rings never clip at the left/right edges
    const aspect = 2.15;
    const w = Math.round(size * aspect * dpr);
    const h = Math.round(size * 1.15 * dpr);
    canvas.width = w;
    canvas.height = h;

    const cx = w / 2;
    const cy = h / 2;
    const planetR = (size * dpr) * 0.34;
    const ringInnerR = planetR * 1.28;
    const ringOuterR = planetR * 2.32;

    // Pre-generate seamless golden-cream banded gas texture for Saturn
    const texW = 512;
    const texH = 256;
    const texCanvas = document.createElement('canvas');
    texCanvas.width = texW;
    texCanvas.height = texH;
    const tCtx = texCanvas.getContext('2d');
    const texImg = tCtx.createImageData(texW, texH);
    const tex = texImg.data;

    const hash = (x, y) => {
      const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
      return n - Math.floor(n);
    };

    const noise = (x, y) => {
      const xi = Math.floor(x);
      const yi = Math.floor(y);
      const xf = x - xi;
      const yf = y - yi;
      const u = xf * xf * (3 - 2 * xf);
      const v = yf * yf * (3 - 2 * yf);
      const a = hash(xi % texW, yi);
      const b = hash((xi + 1) % texW, yi);
      const c = hash(xi % texW, yi + 1);
      const d = hash((xi + 1) % texW, yi + 1);
      return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
    };

    for (let y = 0; y < texH; y++) {
      const lat = (y / texH) * 2 - 1;
      const polarTint = Math.pow(Math.abs(lat), 2.4);

      for (let x = 0; x < texW; x++) {
        const n = noise((x / texW) * 14, (y / texH) * 24) - 0.5;
        const v = lat + n * 0.035;
        const band =
          Math.sin(v * 26.0) * 0.45 +
          Math.sin(v * 58.0 + 0.8) * 0.25 +
          Math.cos(v * 13.0) * 0.3;

        // Warm pale gold, butterscotch, and muted ochre bands
        let r = 226 + band * 18 - polarTint * 48;
        let g = 198 + band * 17 - polarTint * 40;
        let b = 152 + band * 15 - polarTint * 24;

        const idx = (y * texW + x) * 4;
        tex[idx] = Math.min(255, Math.max(0, r));
        tex[idx + 1] = Math.min(255, Math.max(0, g));
        tex[idx + 2] = Math.min(255, Math.max(0, b));
        tex[idx + 3] = 255;
      }
    }
    tCtx.putImageData(texImg, 0, 0);

    const outImg = ctx.createImageData(w, h);
    const out = outImg.data;

    // 3D orientation: tilted toward viewer (pitch) and rolled diagonally (roll)
    const roll = -0.34; // ~ -19.5 deg diagonal tilt
    const cosRoll = Math.cos(roll);
    const sinRoll = Math.sin(roll);

    const pitch = 0.38; // ~ 22 deg viewing angle onto ring plane
    const cosPitch = Math.cos(pitch);
    const sinPitch = Math.sin(pitch);

    // Sunlight direction in view space (upper-left front)
    const lx = -0.56;
    const ly = -0.44;
    const lz = 0.70;

    let rotation = 0;
    let animId;

    const getRingSample = (rNorm) => {
      // rNorm in [0, 1] from ringInnerR to ringOuterR
      // C Ring (faint inner), B Ring (bright dense), Cassini Division (dark gap), A Ring (outer)
      if (rNorm < 0.16) {
        const a = (rNorm / 0.16) * 0.28;
        return [165, 145, 118, a];
      }
      if (rNorm < 0.60) {
        const fine = 0.88 + 0.12 * Math.sin(rNorm * 145);
        return [232 * fine, 206 * fine, 166 * fine, 0.86];
      }
      if (rNorm < 0.66) {
        // Cassini Division gap
        return [60, 52, 44, 0.08];
      }
      if (rNorm < 0.94) {
        const fine = 0.90 + 0.10 * Math.sin(rNorm * 190);
        return [205 * fine, 182 * fine, 148 * fine, 0.64];
      }
      // Thin F Ring outer wisp
      const fade = Math.max(0, 1 - (rNorm - 0.94) / 0.06);
      return [210, 188, 155, fade * 0.35];
    };

    const render = () => {
      rotation = (rotation + 0.0022) % 1;

      for (let py = 0; py < h; py++) {
        const vy = py - cy;

        for (let px = 0; px < w; px++) {
          const idx = (py * w + px) * 4;
          const vx = px - cx;

          // Un-roll screen coordinates into Saturn's local tilted frame
          const rx = vx * cosRoll + vy * sinRoll;
          const ry = -vx * sinRoll + vy * cosRoll;

          // Check ray intersection with ring plane (y_local = 0 tilted by pitch)
          // Plane normal in rolled view space: (0, cosPitch, sinPitch)
          // Ray goes along +z from camera at -infinity; z_plane = -ry * cosPitch / sinPitch
          const planeY = ry / sinPitch;
          const planeZ = -ry * (cosPitch / sinPitch);
          const ringDist = Math.sqrt(rx * rx + planeY * planeY);

          let ringR = 0, ringG = 0, ringB = 0, ringA = 0;
          if (ringDist >= ringInnerR && ringDist <= ringOuterR) {
            const rNorm = (ringDist - ringInnerR) / (ringOuterR - ringInnerR);
            const [sr, sg, sb, sa] = getRingSample(rNorm);

            // Check if planet casts a shadow onto the ring point (rx, planeY_world, planeZ)
            // Point in rolled view space: (rx, ry, planeZ)
            // Project onto light direction L = (lx, ly, lz)
            const lRollX = lx * cosRoll + ly * sinRoll;
            const lRollY = -lx * sinRoll + ly * cosRoll;
            const proj = rx * lRollX + ry * lRollY + planeZ * lz;

            let shadow = 1.0;
            if (proj < 0) {
              // Behind planet relative to sun; compute perpendicular distance to shadow cylinder
              const cxDiff = rx - proj * lRollX;
              const cyDiff = ry - proj * lRollY;
              const czDiff = planeZ - proj * lz;
              const perpDist = Math.sqrt(cxDiff * cxDiff + cyDiff * cyDiff + czDiff * czDiff);
              if (perpDist < planetR * 1.03) {
                shadow = Math.max(0.14, Math.pow(Math.max(0, (perpDist - planetR * 0.94) / (planetR * 0.09)), 1.5));
              }
            }

            ringR = sr * shadow;
            ringG = sg * shadow;
            ringB = sb * shadow;
            ringA = sa;
          }

          // Check sphere intersection
          const dist2 = (rx * rx + ry * ry) / (planetR * planetR);

          if (dist2 <= 1.0) {
            const dz = Math.sqrt(1.0 - dist2);
            const sx = rx / planetR;
            const sy = ry / planetR;

            // Tilt sphere axis by pitch so bands align with the ring plane
            const ty = sy * cosPitch - dz * sinPitch;
            const tz = sy * sinPitch + dz * cosPitch;

            const u = ((Math.atan2(sx, tz) / (2 * Math.PI)) + 0.5 + rotation) % 1;
            const v = Math.asin(Math.max(-1, Math.min(1, ty))) / Math.PI + 0.5;

            const tx = Math.floor(u * texW) % texW;
            const tyIdx = Math.min(texH - 1, Math.max(0, Math.floor(v * texH)));
            const tIdx = (tyIdx * texW + tx) * 4;

            const lRollX = lx * cosRoll + ly * sinRoll;
            const lRollY = -lx * sinRoll + ly * cosRoll;
            const ndotl = sx * lRollX + sy * lRollY + dz * lz;
            const light = Math.max(0.04, Math.pow(Math.max(0, ndotl + 0.14) / 1.14, 1.3));
            const fresnel = Math.pow(1 - dz, 3.0) * Math.max(0, ndotl + 0.25);

            let pR = Math.min(255, tex[tIdx] * light + fresnel * 95);
            let pG = Math.min(255, tex[tIdx + 1] * light + fresnel * 82);
            let pB = Math.min(255, tex[tIdx + 2] * light + fresnel * 60);

            // If ring is in front of the planet (planeZ > dz * planetR), composite ring over planet
            if (ringA > 0 && planeZ > dz * planetR) {
              pR = ringR * ringA + pR * (1 - ringA);
              pG = ringG * ringA + pG * (1 - ringA);
              pB = ringB * ringA + pB * (1 - ringA);
            }

            const edgeAlpha = dist2 > 0.95 ? Math.max(0, (1.0 - dist2) / 0.05) : 1.0;
            // Blend cleanly if ring sits right behind the anti-aliased planet rim
            if (edgeAlpha < 1.0 && ringA > 0 && planeZ <= dz * planetR) {
              out[idx] = Math.round(pR * edgeAlpha + ringR * (1 - edgeAlpha));
              out[idx + 1] = Math.round(pG * edgeAlpha + ringG * (1 - edgeAlpha));
              out[idx + 2] = Math.round(pB * edgeAlpha + ringB * (1 - edgeAlpha));
              out[idx + 3] = Math.round((edgeAlpha + ringA * (1 - edgeAlpha)) * 255);
            } else {
              out[idx] = Math.round(pR);
              out[idx + 1] = Math.round(pG);
              out[idx + 2] = Math.round(pB);
              out[idx + 3] = Math.round(edgeAlpha * 255);
            }
          } else if (ringA > 0) {
            out[idx] = Math.round(ringR);
            out[idx + 1] = Math.round(ringG);
            out[idx + 2] = Math.round(ringB);
            out[idx + 3] = Math.round(ringA * 255);
          } else if (dist2 < 1.15) {
            // Subtle warm atmospheric limb glow
            const glow = Math.pow(1 - (dist2 - 1.0) / 0.15, 2.5);
            const lRollX = lx * cosRoll + ly * sinRoll;
            const lRollY = -lx * sinRoll + ly * cosRoll;
            const litSide = Math.max(0, (rx / planetR) * lRollX + (ry / planetR) * lRollY + 0.45);
            out[idx] = 245;
            out[idx + 1] = 212;
            out[idx + 2] = 162;
            out[idx + 3] = Math.min(255, Math.round(glow * litSide * 65));
          } else {
            out[idx + 3] = 0;
          }
        }
      }

      ctx.putImageData(outImg, 0, 0);
      animId = requestAnimationFrame(render);
    };

    render();
    return () => cancelAnimationFrame(animId);
  }, [size]);

  return (
    <div
      className={`pointer-events-none select-none ${className}`}
      style={{ width: Math.round(size * 2.15), height: Math.round(size * 1.15) }}
      aria-label="3D Saturn"
    >
      <canvas
        ref={canvasRef}
        style={{ width: '100%', height: '100%', display: 'block' }}
      />
    </div>
  );
}