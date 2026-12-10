// CoreVisual.jsx
import React from 'react'
import Sphere3D from './Sphere3D'

// Keep these literal hex values in sync with index.css.
// We use the literal values so alpha suffixes can be appended.
const STATE_COLORS = {
  idle: '#00ffb2',
  listening: '#2fe0ff',
  thinking: '#ffd23f',
  speaking: '#00ffb2',
}

export default function CoreVisual({ state, stats }) {
  const color = STATE_COLORS[state] || STATE_COLORS.idle

  const power =
    stats?.cpu_percent != null
      ? Math.round(100 - stats.cpu_percent)
      : 93

  const temperature =
    stats?.cpu_temp != null
      ? Math.round(stats.cpu_temp)
      : 42

  return (
    <div
      className={`core-visual core-${state}`}
      style={{
        '--core-color': color,
        '--core-glow': `${color}88`,
        '--core-soft': `${color}22`,
        position: 'relative',
        width: 380,
        height: 380,
        margin: '10px auto',
        flexShrink: 0,
      }}
    >

      {/* =====================================================
          AMBIENT CORE GLOW
      ====================================================== */}

      <div
        className="core-ambient-glow"
        style={{
          background: `
            radial-gradient(
              circle,
              ${color}35 0%,
              ${color}16 28%,
              transparent 72%
            )
          `,
        }}
      />

      {/* =====================================================
          3D HOLOGRAPHIC SPHERE
      ====================================================== */}

      <Sphere3D state={state} color={color} size={380} />

      {/* =====================================================
          MAIN SVG CORE
      ====================================================== */}

      <svg
        className="core-svg"
        viewBox="0 0 380 380"
        width="380"
        height="380"
      >

        <defs>

          {/* Main neon glow */}
          <filter id="core-neon">
            <feGaussianBlur
              stdDeviation="2.5"
              result="blur"
            />

            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>

          {/* Strong energy glow */}
          <filter id="core-strong-neon">
            <feGaussianBlur
              stdDeviation="5"
              result="blur"
            />

            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>

          {/* Large atmospheric glow */}
          <filter id="core-atmosphere">
            <feGaussianBlur stdDeviation="12" />
          </filter>

          {/* Central energy gradient */}
          <radialGradient id="core-energy-gradient">

            <stop
              offset="0%"
              stopColor={color}
              stopOpacity="0.95"
            />

            <stop
              offset="18%"
              stopColor={color}
              stopOpacity="0.75"
            />

            <stop
              offset="42%"
              stopColor={color}
              stopOpacity="0.25"
            />

            <stop
              offset="75%"
              stopColor={color}
              stopOpacity="0.06"
            />

            <stop
              offset="100%"
              stopColor={color}
              stopOpacity="0"
            />

          </radialGradient>

        </defs>


        {/* ===================================================
            ATMOSPHERIC ENERGY CLOUD
        ==================================================== */}

        <ellipse
          cx="190"
          cy="190"
          rx="145"
          ry="75"
          fill="none"
          stroke={color}
          strokeWidth="9"
          opacity="0.035"
          filter="url(#core-atmosphere)"
          transform="rotate(-15 190 190)"
        />

        <ellipse
          cx="190"
          cy="190"
          rx="130"
          ry="92"
          fill="none"
          stroke={color}
          strokeWidth="8"
          opacity="0.035"
          filter="url(#core-atmosphere)"
          transform="rotate(42 190 190)"
        />


        {/* ===================================================
            RADIAL TECH LINES
        ==================================================== */}

        {[...Array(24)].map((_, i) => {
          const angle = i * 15

          return (
            <line
              key={`radial-${i}`}
              x1="190"
              y1="190"
              x2="190"
              y2="18"
              stroke={color}
              strokeWidth={i % 3 === 0 ? 0.8 : 0.45}
              opacity={i % 3 === 0 ? 0.12 : 0.045}
              transform={`rotate(${angle} 190 190)`}
            />
          )
        })}


        {/* ===================================================
            OUTER HUD RING
        ==================================================== */}

        <g className="outer-hud-ring">

          <circle
            cx="190"
            cy="190"
            r="178"
            fill="none"
            stroke={color}
            strokeWidth="0.7"
            opacity="0.18"
            strokeDasharray="2 8"
          />

          <circle
            cx="190"
            cy="190"
            r="169"
            fill="none"
            stroke={color}
            strokeWidth="1"
            opacity="0.25"
            strokeDasharray="28 8 3 8"
          />

        </g>


        {/* ===================================================
            OUTER TICKS
        ==================================================== */}

        {[...Array(36)].map((_, i) => {
          const angle = i * 10
          const major = i % 3 === 0

          return (
            <line
              key={`tick-${i}`}
              x1="190"
              y1={major ? 12 : 17}
              x2="190"
              y2="25"
              stroke={color}
              strokeWidth={major ? 1.2 : 0.6}
              opacity={major ? 0.5 : 0.2}
              transform={`rotate(${angle} 190 190)`}
            />
          )
        })}


        {/* ===================================================
            LARGE HORIZONTAL ORBIT
        ==================================================== */}

        <g className="orbit-horizontal">

          {/* faint orbit */}

          <ellipse
            cx="190"
            cy="190"
            rx="158"
            ry="67"
            fill="none"
            stroke={color}
            strokeWidth="0.8"
            opacity="0.3"
            transform="rotate(-12 190 190)"
          />

          {/* secondary orbit */}

          <ellipse
            cx="190"
            cy="190"
            rx="158"
            ry="67"
            fill="none"
            stroke={color}
            strokeWidth="0.7"
            opacity="0.2"
            strokeDasharray="4 8"
            transform="rotate(-12 190 190)"
          />

          {/* bright energy trail */}

          <ellipse
            cx="190"
            cy="190"
            rx="158"
            ry="67"
            fill="none"
            stroke={color}
            strokeWidth="2.5"
            strokeDasharray="75 370"
            strokeLinecap="round"
            opacity="0.85"
            filter="url(#core-strong-neon)"
            transform="rotate(-12 190 190)"
          />

        </g>


        {/* ===================================================
            VERTICAL ORBIT
        ==================================================== */}

        <g className="orbit-vertical">

          <ellipse
            cx="190"
            cy="190"
            rx="91"
            ry="158"
            fill="none"
            stroke={color}
            strokeWidth="0.9"
            opacity="0.32"
            transform="rotate(25 190 190)"
          />

          <ellipse
            cx="190"
            cy="190"
            rx="91"
            ry="158"
            fill="none"
            stroke={color}
            strokeWidth="2.4"
            strokeDasharray="72 390"
            strokeLinecap="round"
            opacity="0.8"
            filter="url(#core-strong-neon)"
            transform="rotate(25 190 190)"
          />

        </g>


        {/* ===================================================
            DIAGONAL ORBIT
        ==================================================== */}

        <g className="orbit-diagonal">

          <ellipse
            cx="190"
            cy="190"
            rx="165"
            ry="49"
            fill="none"
            stroke={color}
            strokeWidth="0.8"
            opacity="0.35"
            transform="rotate(42 190 190)"
          />

          <ellipse
            cx="190"
            cy="190"
            rx="165"
            ry="49"
            fill="none"
            stroke={color}
            strokeWidth="2"
            strokeDasharray="58 380"
            strokeLinecap="round"
            opacity="0.78"
            filter="url(#core-strong-neon)"
            transform="rotate(42 190 190)"
          />

        </g>


        {/* ===================================================
            SECOND DIAGONAL
        ==================================================== */}

        <g className="orbit-secondary">

          <ellipse
            cx="190"
            cy="190"
            rx="145"
            ry="54"
            fill="none"
            stroke={color}
            strokeWidth="0.7"
            opacity="0.22"
            transform="rotate(-40 190 190)"
          />

          <ellipse
            cx="190"
            cy="190"
            rx="145"
            ry="54"
            fill="none"
            stroke={color}
            strokeWidth="1.8"
            strokeDasharray="42 330"
            strokeLinecap="round"
            opacity="0.65"
            filter="url(#core-neon)"
            transform="rotate(-40 190 190)"
          />

        </g>


        {/* ===================================================
            INNER ORBIT
        ==================================================== */}

        <g className="inner-orbit">

          <ellipse
            cx="190"
            cy="190"
            rx="110"
            ry="42"
            fill="none"
            stroke={color}
            strokeWidth="0.8"
            opacity="0.35"
            transform="rotate(8 190 190)"
          />

          <ellipse
            cx="190"
            cy="190"
            rx="110"
            ry="42"
            fill="none"
            stroke={color}
            strokeWidth="1.8"
            strokeDasharray="32 280"
            strokeLinecap="round"
            opacity="0.7"
            filter="url(#core-neon)"
            transform="rotate(8 190 190)"
          />

        </g>


        {/* ===================================================
            CENTRAL TECH RINGS
        ==================================================== */}

        <circle
          cx="190"
          cy="190"
          r="72"
          fill="none"
          stroke={color}
          strokeWidth="0.7"
          opacity="0.28"
          strokeDasharray="2 7"
          className="central-ring"
        />

        <circle
          cx="190"
          cy="190"
          r="58"
          fill="none"
          stroke={color}
          strokeWidth="0.9"
          opacity="0.45"
          strokeDasharray="3 9"
          className="central-ring-reverse"
        />

        <circle
          cx="190"
          cy="190"
          r="43"
          fill="none"
          stroke={color}
          strokeWidth="0.8"
          opacity="0.4"
          strokeDasharray="12 5 2 5"
          className="central-ring"
        />


        {/* ===================================================
            CENTRAL CROSSHAIR
        ==================================================== */}

        <line
          x1="150"
          y1="190"
          x2="230"
          y2="190"
          stroke={color}
          strokeWidth="0.6"
          opacity="0.3"
        />

        <line
          x1="190"
          y1="150"
          x2="190"
          y2="230"
          stroke={color}
          strokeWidth="0.6"
          opacity="0.3"
        />


        {/* ===================================================
            ORBITAL PARTICLES
        ==================================================== */}

        {[
          [328, 169, 1.8],
          [290, 83, 1.3],
          [78, 124, 1.4],
          [51, 251, 1.2],
          [142, 40, 1.2],
          [285, 326, 1.5],
          [345, 270, 1],
          [94, 318, 1.1],
          [37, 190, 1],
          [325, 116, 1],
          [127, 350, 0.8],
          [254, 34, 1],
        ].map(([cx, cy, r], i) => (
          <circle
            key={`particle-${i}`}
            cx={cx}
            cy={cy}
            r={r}
            fill={color}
            filter="url(#core-neon)"
            className="particle"
            style={{
              animationDelay: `${i * 0.22}s`,
            }}
          />
        ))}


        {/* ===================================================
            MOVING ENERGY NODES
        ==================================================== */}

        <circle
          cx="348"
          cy="190"
          r="2.5"
          fill={color}
          filter="url(#core-strong-neon)"
          className="energy-node node-one"
        />

        <circle
          cx="190"
          cy="32"
          r="2"
          fill={color}
          filter="url(#core-strong-neon)"
          className="energy-node node-two"
        />

        <circle
          cx="32"
          cy="190"
          r="2"
          fill={color}
          filter="url(#core-strong-neon)"
          className="energy-node node-three"
        />

      </svg>


      {/* =====================================================
          HUD LABELS
      ====================================================== */}

      <Label
        pos={{ top: 10, left: 0 }}
        text="PROCESSOR"
        sub="CORE #7"
        accent={color}
      />

      <Label
        pos={{ top: 10, right: 0 }}
        text="POWER LEVEL"
        sub={`${power}%`}
        align="right"
        accent={color}
      />

      <Label
        pos={{ bottom: 40, left: -10 }}
        text="NEURAL PATHWAYS"
        sub="ACTIVE"
        accent={color}
      />

      <Label
        pos={{ bottom: 40, right: -10 }}
        text="TEMP"
        sub={`${temperature}°C`}
        align="right"
        accent={color}
      />


      {/* =====================================================
          SYSTEM STATUS
      ====================================================== */}

      <div
        className="core-status"
        style={{
          color,
          textShadow: `
            0 0 6px ${color}88,
            0 0 14px ${color}44
          `,
        }}
      >

        <span
          className="status-dot"
          style={{
            background: color,
            boxShadow: `
              0 0 6px ${color},
              0 0 14px ${color},
              0 0 22px ${color}88
            `,
          }}
        />

        {state === 'idle' && 'SYSTEMS OPERATIONAL'}
        {state === 'listening' && 'LISTENING…'}
        {state === 'thinking' && 'PROCESSING…'}
        {state === 'speaking' && 'RESPONDING…'}

      </div>


      {/* =====================================================
          ANIMATION CSS
      ====================================================== */}

      <style>{`

        /* ===============================================
           AMBIENT
        =============================================== */

        .core-ambient-glow {
          position: absolute;

          width: 230px;
          height: 230px;

          left: 75px;
          top: 75px;

          border-radius: 50%;

          filter: blur(18px);

          opacity: 0.35;

          animation:
            ambient-pulse 3.5s ease-in-out infinite;

          pointer-events: none;
        }


        /* ===============================================
           OUTER HUD
        =============================================== */

        .outer-hud-ring {
          transform-origin: 190px 190px;

          animation:
            hud-spin 28s linear infinite;
        }


        /* ===============================================
           ORBIT ANIMATIONS
        =============================================== */

        .orbit-horizontal {
          transform-origin: 190px 190px;

          animation:
            orbit-horizontal 18s linear infinite;
        }

        .orbit-vertical {
          transform-origin: 190px 190px;

          animation:
            orbit-vertical 22s linear infinite reverse;
        }

        .orbit-diagonal {
          transform-origin: 190px 190px;

          animation:
            orbit-diagonal 15s linear infinite;
        }

        .orbit-secondary {
          transform-origin: 190px 190px;

          animation:
            orbit-secondary 13s linear infinite reverse;
        }

        .inner-orbit {
          transform-origin: 190px 190px;

          animation:
            inner-orbit 9s linear infinite;
        }


        /* ===============================================
           CENTRAL RINGS
        =============================================== */

        .central-ring {
          transform-origin: 190px 190px;

          animation:
            central-spin 8s linear infinite;
        }

        .central-ring-reverse {
          transform-origin: 190px 190px;

          animation:
            central-spin-reverse 5s linear infinite;
        }


        /* ===============================================
           PARTICLES
        =============================================== */

        .particle {
          animation:
            particle-flicker 2.5s ease-in-out infinite;
        }


        /* ===============================================
           MOVING NODES
        =============================================== */

        .energy-node {
          transform-origin: 190px 190px;
        }

        .node-one {
          animation:
            node-orbit-one 7s linear infinite;
        }

        .node-two {
          animation:
            node-orbit-two 9s linear infinite reverse;
        }

        .node-three {
          animation:
            node-orbit-three 8s linear infinite;
        }


        /* ===============================================
           STATUS
        =============================================== */

        .core-status {
          position: absolute;

          bottom: -10px;
          left: 50%;

          transform: translateX(-50%);

          display: flex;
          align-items: center;

          gap: 7px;

          font-size: 10px;
          letter-spacing: 2px;

          white-space: nowrap;
        }

        .status-dot {
          width: 6px;
          height: 6px;

          border-radius: 50%;

          animation:
            status-pulse 1.3s ease-in-out infinite;
        }


        /* ===============================================
           KEYFRAMES
        =============================================== */

        @keyframes hud-spin {

          from {
            transform: rotate(0deg);
          }

          to {
            transform: rotate(360deg);
          }

        }


        @keyframes orbit-horizontal {

          from {
            transform: rotate(0deg);
          }

          to {
            transform: rotate(360deg);
          }

        }


        @keyframes orbit-vertical {

          from {
            transform: rotate(0deg);
          }

          to {
            transform: rotate(360deg);
          }

        }


        @keyframes orbit-diagonal {

          from {
            transform: rotate(0deg);
          }

          to {
            transform: rotate(360deg);
          }

        }


        @keyframes orbit-secondary {

          from {
            transform: rotate(0deg);
          }

          to {
            transform: rotate(360deg);
          }

        }


        @keyframes inner-orbit {

          from {
            transform: rotate(0deg);
          }

          to {
            transform: rotate(360deg);
          }

        }


        @keyframes central-spin {

          from {
            transform: rotate(0deg);
          }

          to {
            transform: rotate(360deg);
          }

        }


        @keyframes central-spin-reverse {

          from {
            transform: rotate(360deg);
          }

          to {
            transform: rotate(0deg);
          }

        }


        @keyframes ambient-pulse {

          0%,
          100% {
            transform: scale(0.8);
            opacity: 0.18;
          }

          50% {
            transform: scale(1.15);
            opacity: 0.42;
          }

        }


        @keyframes particle-flicker {

          0%,
          100% {
            opacity: 0.08;
            transform: scale(0.5);
          }

          50% {
            opacity: 0.9;
            transform: scale(1.6);
          }

        }


        @keyframes node-orbit-one {

          from {
            transform: rotate(0deg);
          }

          to {
            transform: rotate(360deg);
          }

        }


        @keyframes node-orbit-two {

          from {
            transform: rotate(0deg);
          }

          to {
            transform: rotate(360deg);
          }

        }


        @keyframes node-orbit-three {

          from {
            transform: rotate(0deg);
          }

          to {
            transform: rotate(360deg);
          }

        }


        @keyframes status-pulse {

          0%,
          100% {
            opacity: 0.3;
            transform: scale(0.75);
          }

          50% {
            opacity: 1;
            transform: scale(1.2);
          }

        }


        /* ===============================================
           STATE-SPECIFIC SPEED
        =============================================== */

        .core-listening .orbit-horizontal {
          animation-duration: 8s;
        }

        .core-listening .orbit-vertical {
          animation-duration: 10s;
        }

        .core-listening .orbit-diagonal {
          animation-duration: 7s;
        }


        .core-thinking .orbit-horizontal {
          animation-duration: 4s;
        }

        .core-thinking .orbit-vertical {
          animation-duration: 5s;
        }

        .core-thinking .orbit-diagonal {
          animation-duration: 3.5s;
        }

        .core-thinking .central-energy {
          animation-duration: 0.9s;
        }


        .core-speaking .central-energy {
          animation-duration: 1.2s;
        }

        .core-speaking .core-reactor {
          animation-duration: 0.8s;
        }

      `}</style>

    </div>
  )
}


/* =========================================================
   HUD LABEL
========================================================= */

function Label({
  pos,
  text,
  sub,
  align = 'left',
  accent,
}) {
  return (
    <div
      style={{
        position: 'absolute',
        ...pos,
        textAlign: align,

        fontSize: 9,
        color: 'var(--text-dim)',

        letterSpacing: 1.2,
        lineHeight: 1.5,

        userSelect: 'none',
      }}
    >

      <div>
        {text}
      </div>

      <div
        className="mono"
        style={{
          color: accent,
          fontSize: 11,
          letterSpacing: 1.5,

          textShadow: `
            0 0 6px ${accent}66
          `,
        }}
      >
        {sub}
      </div>

    </div>
  )
}