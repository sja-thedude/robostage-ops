/**
 * Section illustrations. Flat, self-made SVG scenes that follow the theme
 * through CSS variables, so they re-colour for dark mode instead of inverting.
 */

const A = 'var(--accent)'
const INK = 'var(--ink)'
const SOFT = 'var(--accent-soft)'
const SUNK = 'var(--bg-sunken)'
const RAISED = 'var(--bg-raised)'
const LINE = 'var(--line-strong)'

/** Tiny robot glyph used inside scenes. */
function Bot({ x, y, s = 1, wave = false }: { x: number; y: number; s?: number; wave?: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <ellipse cx="0" cy="62" rx="20" ry="4" fill={INK} opacity="0.12" />
      <rect x="-16" y="-2" width="32" height="26" rx="12" fill="#f4f1ec" stroke={LINE} />
      <rect x="-12" y="3" width="24" height="15" rx="7" fill="#14121f" />
      <circle cx="-5" cy="10.5" r="2.2" fill="#ffb224" />
      <circle cx="5" cy="10.5" r="2.2" fill="#ffb224" />
      <line x1="0" y1="-2" x2="0" y2="-9" stroke={LINE} strokeWidth="2" />
      <circle cx="0" cy="-10" r="3" fill="#ffb224" />
      <path d="M-14 28 h28 l-3 26 h-22z" fill="#f4f1ec" stroke={LINE} />
      <circle cx="0" cy="38" r="3.5" fill="#ffb224" />
      <path d="M-14 32 q-8 6 -9 16" stroke="#f4f1ec" strokeWidth="5" strokeLinecap="round" fill="none" />
      <g>
        <path d="M14 32 q8 -4 10 -14" stroke="#f4f1ec" strokeWidth="5" strokeLinecap="round" fill="none" />
        {wave && <animateTransform attributeName="transform" type="rotate" values="0 14 32; -18 14 32; 0 14 32" dur="1.4s" repeatCount="indefinite" />}
      </g>
    </g>
  )
}

function Person({ x, y, c = INK, o = 0.8 }: { x: number; y: number; c?: string; o?: number }) {
  return (
    <g transform={`translate(${x} ${y})`} fill={c} opacity={o}>
      <circle cx="0" cy="0" r="7" />
      <path d="M-10 34 q0-24 10-24 q10 0 10 24z" />
    </g>
  )
}

export function SceneArt({ kind, className, label }: { kind: 'mall' | 'exhibition' | 'corporate' | 'party'; className?: string; label: string }) {
  return (
    <svg viewBox="0 0 320 200" className={className} role="img" aria-label={label}>
      <rect width="320" height="200" fill={SUNK} />
      {kind === 'mall' && (
        <>
          <rect x="0" y="0" width="320" height="120" fill={SOFT} opacity="0.6" />
          {[20, 110, 200].map((x) => (
            <g key={x}>
              <rect x={x} y="30" width="80" height="70" rx="6" fill={RAISED} stroke={LINE} />
              <rect x={x + 8} y="38" width="64" height="12" rx="3" fill={A} opacity="0.85" />
              <rect x={x + 8} y="58" width="28" height="34" rx="3" fill={SUNK} />
              <rect x={x + 44} y="58" width="28" height="34" rx="3" fill={SUNK} />
            </g>
          ))}
          <path d="M0 120 h320" stroke={LINE} />
          <Person x={60} y={138} />
          <Person x={250} y={132} o={0.6} />
          <Person x={280} y={140} />
          <Bot x={160} y={118} wave />
        </>
      )}
      {kind === 'exhibition' && (
        <>
          <rect x="30" y="24" width="260" height="96" rx="10" fill={RAISED} stroke={LINE} />
          <rect x="30" y="24" width="260" height="22" rx="10" fill={INK} />
          <circle cx="50" cy="35" r="5" fill={A} />
          <rect x="62" y="31" width="80" height="8" rx="4" fill={RAISED} opacity="0.7" />
          <rect x="48" y="60" width="110" height="46" rx="6" fill={SOFT} />
          <path d="M58 98 l22-24 16 14 14-10 24 20z" fill={A} opacity="0.8" />
          <rect x="176" y="60" width="96" height="8" rx="4" fill={LINE} />
          <rect x="176" y="76" width="70" height="8" rx="4" fill={LINE} />
          <rect x="176" y="92" width="84" height="8" rx="4" fill={LINE} />
          <rect x="20" y="120" width="280" height="10" rx="3" fill={LINE} />
          <Person x={80} y={140} />
          <Person x={110} y={146} o={0.55} />
          <Bot x={220} y={124} wave />
        </>
      )}
      {kind === 'corporate' && (
        <>
          <rect x="0" y="0" width="320" height="200" fill="#14121f" />
          <path d="M120 0 L200 0 L250 150 L70 150 Z" fill="#ffb224" opacity="0.18" />
          <rect x="40" y="18" width="240" height="70" rx="6" fill="#221d38" stroke="#3b3658" />
          <rect x="60" y="34" width="90" height="10" rx="5" fill="#ffb224" />
          <rect x="60" y="52" width="140" height="6" rx="3" fill="#f4f1ec" opacity="0.35" />
          <rect x="60" y="64" width="110" height="6" rx="3" fill="#f4f1ec" opacity="0.35" />
          <path d="M0 150 h320 v50 H0z" fill="#221d38" />
          <rect x="176" y="118" width="40" height="32" rx="4" fill="#f4f1ec" opacity="0.9" />
          <path d="M172 118 h48 l-4 -8 h-40z" fill="#ffb224" />
          <Bot x={130} y={92} />
          {[30, 70, 250, 290].map((x) => <Person key={x} x={x} y={170} c="#05040a" o={1} />)}
        </>
      )}
      {kind === 'party' && (
        <>
          <rect x="0" y="0" width="320" height="200" fill={SOFT} opacity="0.7" />
          {Array.from({ length: 26 }, (_, i) => (
            <rect
              key={i}
              x={(i * 47) % 320}
              y={(i * 29) % 110}
              width="6"
              height="10"
              rx="1.5"
              fill={i % 3 === 0 ? A : i % 3 === 1 ? INK : 'var(--info)'}
              opacity="0.7"
              transform={`rotate(${(i * 33) % 90} ${(i * 47) % 320} ${(i * 29) % 110})`}
            />
          ))}
          <path d="M0 18 Q80 50 160 22 T320 20" stroke={INK} strokeOpacity="0.35" fill="none" />
          {[30, 70, 110, 150, 190, 230, 270].map((x, i) => (
            <path key={x} d={`M${x} ${26 + Math.sin(i) * 6} l8 16 l8 -16z`} fill={i % 2 ? A : RAISED} stroke={LINE} />
          ))}
          <ellipse cx="160" cy="176" rx="110" ry="14" fill={A} opacity="0.2" />
          <Person x={70} y={136} />
          <Person x={250} y={136} />
          <Bot x={160} y={112} wave />
        </>
      )}
    </svg>
  )
}

export function StepArt({ step, className }: { step: 1 | 2 | 3; className?: string }) {
  return (
    <svg viewBox="0 0 160 120" className={className} aria-hidden="true">
      <circle cx="80" cy="60" r="50" fill={SOFT} />
      {step === 1 && (
        <>
          <rect x="48" y="24" width="64" height="76" rx="8" fill={RAISED} stroke={LINE} />
          <rect x="58" y="38" width="44" height="7" rx="3.5" fill={LINE} />
          <rect x="58" y="52" width="32" height="7" rx="3.5" fill={LINE} />
          <rect x="58" y="66" width="38" height="7" rx="3.5" fill={LINE} />
          <rect x="58" y="82" width="44" height="10" rx="5" fill={A} />
          <path d="M104 92 l18 -18 6 6 -18 18 -9 3z" fill={INK} />
        </>
      )}
      {step === 2 && (
        <>
          <rect x="42" y="30" width="76" height="66" rx="8" fill={RAISED} stroke={LINE} />
          <rect x="42" y="30" width="76" height="16" rx="8" fill={INK} />
          {[0, 1, 2, 3].map((c) => [0, 1].map((r) => (
            <rect key={`${c}${r}`} x={52 + c * 15} y={54 + r * 16} width="10" height="10" rx="2" fill={c === 2 && r === 1 ? A : SUNK} />
          )))}
          <circle cx="112" cy="88" r="16" fill="var(--ok)" />
          <path d="M104 88 l6 6 10 -11" stroke="#fff" strokeWidth="3.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}
      {step === 3 && (
        <>
          <path d="M66 10 L94 10 L118 100 L42 100 Z" fill={A} opacity="0.35" />
          <Bot x={80} y={40} s={0.9} wave />
          <path d="M30 104 h100" stroke={INK} strokeWidth="3" strokeLinecap="round" />
        </>
      )}
    </svg>
  )
}

export function VanArt({ className, label }: { className?: string; label: string }) {
  return (
    <svg viewBox="0 0 360 220" className={className} role="img" aria-label={label}>
      <rect width="360" height="220" rx="24" fill={SUNK} />
      <circle cx="290" cy="50" r="22" fill={A} opacity="0.35" />
      <path d="M0 176 h360" stroke={LINE} strokeWidth="2" />
      {/* van */}
      <rect x="30" y="72" width="170" height="92" rx="12" fill={RAISED} stroke={LINE} strokeWidth="2" />
      <path d="M200 96 h40 l26 34 v34 h-66z" fill={RAISED} stroke={LINE} strokeWidth="2" />
      <path d="M208 104 h28 l18 24 h-46z" fill={SOFT} />
      <rect x="46" y="88" width="80" height="10" rx="5" fill={A} />
      <rect x="46" y="106" width="56" height="6" rx="3" fill={LINE} />
      <circle cx="80" cy="168" r="16" fill={INK} />
      <circle cx="80" cy="168" r="6" fill={SUNK} />
      <circle cx="224" cy="168" r="16" fill={INK} />
      <circle cx="224" cy="168" r="6" fill={SUNK} />
      {/* ramp + robot */}
      <path d="M30 164 L-4 176" stroke={LINE} strokeWidth="4" />
      <g>
        <Bot x={300} y={112} s={0.95} wave />
        <animateTransform attributeName="transform" type="translate" values="-8 0; 6 0; -8 0" dur="4s" repeatCount="indefinite" />
      </g>
      <path d="M262 170 h-20 m-8 0 h-10" stroke={A} strokeWidth="3" strokeLinecap="round" opacity="0.7" />
    </svg>
  )
}

export function TicketArt({ className, label }: { className?: string; label: string }) {
  return (
    <svg viewBox="0 0 240 200" className={className} role="img" aria-label={label}>
      <circle cx="120" cy="100" r="86" fill={SOFT} />
      <g transform="rotate(-8 150 90)">
        <path d="M120 40 h90 a8 8 0 0 1 8 8 v18 a10 10 0 0 0 0 20 v18 a8 8 0 0 1 -8 8 h-90 a8 8 0 0 1 -8 -8 v-18 a10 10 0 0 0 0 -20 v-18 a8 8 0 0 1 8 -8z" fill={A} />
        <path d="M150 44 v68" stroke="#1c1302" strokeDasharray="4 4" strokeOpacity="0.4" />
        <rect x="160" y="58" width="44" height="7" rx="3.5" fill="#1c1302" opacity="0.5" />
        <rect x="160" y="72" width="30" height="7" rx="3.5" fill="#1c1302" opacity="0.35" />
        <path d="M126 76 l7 7 12 -14" stroke="#1c1302" strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </g>
      <Bot x={70} y={96} s={1.15} wave />
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <circle key={i} cx={40 + i * 34} cy={24 + (i % 2) * 12} r="3" fill={i % 2 ? A : INK} opacity="0.6">
          <animate attributeName="cy" values={`${24 + (i % 2) * 12};${30 + (i % 2) * 12};${24 + (i % 2) * 12}`} dur={`${2 + i * 0.3}s`} repeatCount="indefinite" />
        </circle>
      ))}
    </svg>
  )
}

export function DeskArt({ className, label }: { className?: string; label: string }) {
  return (
    <svg viewBox="0 0 360 240" className={className} role="img" aria-label={label}>
      <rect width="360" height="240" rx="28" fill={SUNK} />
      <circle cx="80" cy="60" r="34" fill={A} opacity="0.25" />
      <path d="M20 196 h320" stroke={LINE} strokeWidth="2" />
      {/* laptop */}
      <rect x="150" y="70" width="170" height="110" rx="10" fill="#14121f" />
      <rect x="160" y="80" width="150" height="90" rx="5" fill="#1f1c2e" />
      <rect x="168" y="88" width="60" height="6" rx="3" fill="#ffb224" />
      <rect x="168" y="102" width="86" height="56" rx="4" fill="#2a2640" />
      <path d="M178 140 q14 -26 28 -10 t28 -14" stroke="#ffb224" strokeWidth="2.5" fill="none" className="route-dash" />
      <circle cx="194" cy="124" r="4" fill="#4ade9b" />
      <circle cx="228" cy="138" r="4" fill="#ffb224" />
      <rect x="262" y="102" width="40" height="10" rx="3" fill="#2a2640" />
      <rect x="262" y="118" width="40" height="10" rx="3" fill="#2a2640" />
      <rect x="262" y="134" width="40" height="10" rx="3" fill="#ff7a8a" opacity="0.8" />
      <path d="M136 180 h198 l-10 16 H146z" fill="#2a2640" />
      <Bot x={86} y={120} s={1.05} wave />
    </svg>
  )
}

export function LostArt({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 320 220" className={className} aria-hidden="true">
      <ellipse cx="160" cy="196" rx="120" ry="12" fill={INK} opacity="0.08" />
      <path d="M110 10 L150 10 L230 190 L30 190 Z" fill={A} opacity="0.25" />
      <text x="230" y="110" fontFamily="var(--font-display)" fontSize="64" fontWeight="700" fill={LINE}>?</text>
      <Bot x={130} y={120} s={1.2} />
    </svg>
  )
}
