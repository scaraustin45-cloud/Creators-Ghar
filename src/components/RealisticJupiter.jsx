import React from 'react';

export default function RealisticJupiter({ size = 132, className = '' }) {
  return (
    <div
      className={`jupiter-wrap ${className}`}
      style={{ width: size, height: size }}
      aria-label="3D Jupiter"
    >
      <div className="jupiter-tilt">
        <div className="jupiter-sphere">
          {/* Rotating atmospheric bands + Great Red Spot */}
          <svg
            className="jupiter-surface"
            viewBox="0 0 400 200"
            preserveAspectRatio="none"
          >
            <defs>
              <linearGradient id="jupiterBands" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#7a6855" />
                <stop offset="10%" stopColor="#d8c7b0" />
                <stop offset="20%" stopColor="#9c5a3c" />
                <stop offset="30%" stopColor="#eadbc5" />
                <stop offset="40%" stopColor="#b5653e" />
                <stop offset="48%" stopColor="#f3e7d3" />
                <stop offset="56%" stopColor="#a84e2d" />
                <stop offset="66%" stopColor="#e6d3b8" />
                <stop offset="76%" stopColor="#8f543b" />
                <stop offset="88%" stopColor="#cbb69c" />
                <stop offset="100%" stopColor="#6b5b4c" />
              </linearGradient>

              <filter id="turbulence" x="-10%" y="-10%" width="120%" height="120%">
                <feTurbulence
                  type="fractalNoise"
                  baseFrequency="0.018 0.09"
                  numOctaves="4"
                  seed="14"
                  result="noise"
                />
                <feDisplacementMap
                  in="SourceGraphic"
                  in2="noise"
                  scale="11"
                  xChannelSelector="R"
                  yChannelSelector="G"
                />
              </filter>

              <radialGradient id="redSpotGrad" cx="45%" cy="45%" r="55%">
                <stop offset="0%" stopColor="#d95b38" />
                <stop offset="65%" stopColor="#b3391e" />
                <stop offset="88%" stopColor="#e8b89a" stopOpacity="0.75" />
                <stop offset="100%" stopColor="#b3391e" stopOpacity="0" />
              </radialGradient>
            </defs>

            {/* Two copies side-by-side so horizontal spin loops seamlessly */}
            <g filter="url(#turbulence)">
              <rect x="0" y="0" width="400" height="200" fill="url(#jupiterBands)" />
              <ellipse cx="220" cy="126" rx="34" ry="17" fill="url(#redSpotGrad)" />
            </g>
          </svg>

          {/* 3D spherical lighting: lit limb, deep shadow side & atmospheric rim */}
          <div className="jupiter-shading" />
        </div>
      </div>

      <style>{`
        .jupiter-wrap {
          position: relative;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          pointer-events: none;
          user-select: none;
        }

        /* Realistic slight axial tilt (~3.1 deg) */
        .jupiter-tilt {
          width: 100%;
          height: 100%;
          transform: rotate(-3.5deg);
        }

        .jupiter-sphere {
          position: relative;
          width: 100%;
          height: 100%;
          border-radius: 50%;
          overflow: hidden;
          box-shadow:
            0 14px 32px rgba(0, 0, 0, 0.75),
            0 0 24px rgba(217, 146, 86, 0.14);
        }

        .jupiter-surface {
          position: absolute;
          top: 0;
          left: 0;
          width: 200%;
          height: 100%;
          animation: jupiterSpin 26s linear infinite;
          will-change: transform;
        }

        /* 3D sphere depth: bright sunward side, dark shadow terminator & subtle edge glow */
        .jupiter-shading {
          position: absolute;
          inset: 0;
          border-radius: 50%;
          background:
            radial-gradient(circle at 28% 32%, rgba(255, 244, 224, 0.22) 0%, rgba(255, 220, 175, 0.04) 38%, rgba(8, 10, 18, 0.58) 76%, rgba(3, 5, 13, 0.92) 100%),
            inset -18px -10px 28px rgba(0, 0, 0, 0.78),
            inset 6px 6px 14px rgba(255, 232, 198, 0.2);
        }

        @keyframes jupiterSpin {
          0% {
            transform: translateX(0%);
          }
          100% {
            transform: translateX(-50%);
          }
        }
      `}</style>
    </div>
  );
}