const A = 'var(--accent)'
const INK = 'var(--ink)'
const SOFT = 'var(--accent-soft)'
const RAISED = 'var(--bg-raised)'
const LINE = 'var(--line-strong)'

export function EmptyArt({ kind, className }: { kind: 'search' | 'box' | 'invoice' | 'offline'; className?: string }) {
  return (
    <svg viewBox="0 0 176 128" className={className} aria-hidden="true">
      <ellipse cx="88" cy="116" rx="60" ry="7" fill={INK} opacity="0.07" />
      <circle cx="88" cy="60" r="52" fill={SOFT} />
      {kind === 'search' && (
        <g className="animate-float">
          <rect x="52" y="30" width="62" height="74" rx="8" fill={RAISED} stroke={LINE} />
          <rect x="62" y="44" width="40" height="6" rx="3" fill={LINE} />
          <rect x="62" y="56" width="28" height="6" rx="3" fill={LINE} />
          <rect x="62" y="68" width="34" height="6" rx="3" fill={LINE} />
          <circle cx="112" cy="76" r="16" fill={RAISED} stroke={INK} strokeWidth="4" />
          <path d="M123 88 l14 14" stroke={INK} strokeWidth="6" strokeLinecap="round" />
          <circle cx="112" cy="76" r="5" fill={A} />
        </g>
      )}
      {kind === 'box' && (
        <g className="animate-float">
          <path d="M50 52 L88 36 L126 52 L88 68 Z" fill={A} />
          <path d="M50 52 V92 L88 108 V68 Z" fill={RAISED} stroke={LINE} />
          <path d="M126 52 V92 L88 108 V68 Z" fill={SOFT} stroke={LINE} />
          <path d="M69 44 L107 60" stroke="#1c1302" strokeOpacity="0.3" strokeWidth="3" />
        </g>
      )}
      {kind === 'invoice' && (
        <g className="animate-float">
          <path d="M58 24 h60 v84 l-10 -6 -10 6 -10 -6 -10 6 -10 -6 -10 6z" fill={RAISED} stroke={LINE} />
          <rect x="68" y="38" width="30" height="6" rx="3" fill={A} />
          <rect x="68" y="52" width="40" height="5" rx="2.5" fill={LINE} />
          <rect x="68" y="63" width="40" height="5" rx="2.5" fill={LINE} />
          <rect x="68" y="74" width="24" height="5" rx="2.5" fill={LINE} />
          <circle cx="122" cy="92" r="14" fill="var(--ok)" />
          <path d="M115 92 l5 5 9 -10" stroke="#fff" strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      )}
      {kind === 'offline' && (
        <g>
          <rect x="62" y="34" width="52" height="44" rx="18" fill={RAISED} stroke={LINE} />
          <rect x="70" y="44" width="36" height="22" rx="11" fill="#14121f" />
          <path d="M80 52 l6 6 m0 -6 l-6 6 M96 52 l6 6 m0 -6 l-6 6" stroke="var(--bad)" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M66 82 h44 l-4 24 h-36z" fill={RAISED} stroke={LINE} />
          <path d="M124 30 q10 10 0 20 M132 24 q16 16 0 32" stroke="var(--bad)" strokeWidth="3" fill="none" strokeLinecap="round" opacity="0.7">
            <animate attributeName="opacity" values="0.8;0.2;0.8" dur="1.6s" repeatCount="indefinite" />
          </path>
        </g>
      )}
    </svg>
  )
}
