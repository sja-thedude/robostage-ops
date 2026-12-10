import { NovaArt, OrbitArt, EchoArt } from './Robots'

const CONFETTI = Array.from({ length: 22 }, (_, i) => ({
  left: (i * 37) % 100,
  delay: (i * 0.53) % 6,
  dur: 5 + ((i * 1.7) % 4),
  size: 4 + (i % 3) * 2,
  hue: i % 3,
}))

/** Always-dark stage scene: swaying spotlights, three robots, audience, confetti. */
export function HeroStage({ label, liveBadge }: { label: string; liveBadge: string }) {
  return (
    <div role="img" aria-label={label} className="relative isolate aspect-[5/4] w-full overflow-hidden rounded-[2rem] bg-[#0b0a12] shadow-lift ring-1 ring-white/10">
      {/* back wall glow */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_20%,#3a2a6a_0%,#15122a_45%,#0b0a12_75%)]" />
      <svg viewBox="0 0 500 400" className="absolute inset-0 size-full" aria-hidden="true">
        <defs>
          <linearGradient id="beam" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#ffd27a" stopOpacity="0.75" />
            <stop offset="1" stopColor="#ffb224" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="beam-cool" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#b7a6ff" stopOpacity="0.55" />
            <stop offset="1" stopColor="#7d6cf0" stopOpacity="0" />
          </linearGradient>
          <radialGradient id="pool" cx="0.5" cy="0.5" r="0.5">
            <stop offset="0" stopColor="#ffb224" stopOpacity="0.45" />
            <stop offset="1" stopColor="#ffb224" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="floor" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#221d38" />
            <stop offset="1" stopColor="#0b0a12" />
          </linearGradient>
        </defs>
        {/* truss */}
        <rect x="20" y="18" width="460" height="10" rx="3" fill="#2a2640" />
        <path d="M20 28 L40 18 L60 28 L80 18 L100 28 L120 18 L140 28 L160 18 L180 28 L200 18 L220 28 L240 18 L260 28 L280 18 L300 28 L320 18 L340 28 L360 18 L380 28 L400 18 L420 28 L440 18 L460 28 L480 18" stroke="#3b3658" strokeWidth="1.5" fill="none" />
        {/* beams */}
        <g className="animate-sway" style={{ transformOrigin: '110px 30px', transformBox: 'view-box' }}>
          <path d="M100 30 L120 30 L210 330 L20 330 Z" fill="url(#beam)" style={{ mixBlendMode: 'screen' }} />
        </g>
        <g className="animate-sway" style={{ transformOrigin: '250px 30px', transformBox: 'view-box', animationDelay: '-3.5s', animationDuration: '9s' }}>
          <path d="M240 30 L260 30 L330 330 L170 330 Z" fill="url(#beam-cool)" style={{ mixBlendMode: 'screen' }} />
        </g>
        <g className="animate-sway" style={{ transformOrigin: '390px 30px', transformBox: 'view-box', animationDelay: '-1.8s' }}>
          <path d="M380 30 L400 30 L480 330 L290 330 Z" fill="url(#beam)" style={{ mixBlendMode: 'screen' }} />
        </g>
        {[110, 250, 390].map((x) => (
          <g key={x}>
            <rect x={x - 12} y="26" width="24" height="14" rx="4" fill="#191629" stroke="#3b3658" />
            <circle cx={x} cy="40" r="4" fill="#ffd27a" />
          </g>
        ))}
        {/* stage floor */}
        <path d="M0 300 Q250 270 500 300 L500 400 L0 400 Z" fill="url(#floor)" />
        <path d="M0 300 Q250 270 500 300" stroke="#ffb224" strokeOpacity="0.5" strokeWidth="1.5" fill="none" />
        {Array.from({ length: 9 }, (_, i) => (
          <line key={i} x1={250} y1={285} x2={-150 + i * 100} y2={400} stroke="#ffffff" strokeOpacity="0.05" />
        ))}
        <ellipse cx="250" cy="318" rx="170" ry="22" fill="url(#pool)" />
      </svg>

      {/* robots */}
      <div className="absolute inset-x-[6%] bottom-[20%] flex items-end justify-between">
        <OrbitArt className="w-[26%] drop-shadow-[0_20px_30px_rgba(0,0,0,0.6)]" />
        <NovaArt className="w-[34%] drop-shadow-[0_20px_30px_rgba(0,0,0,0.6)]" />
        <EchoArt className="w-[26%] drop-shadow-[0_20px_30px_rgba(0,0,0,0.6)]" />
      </div>

      {/* confetti */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        {CONFETTI.map((c, i) => (
          <span
            key={i}
            className="absolute -top-4 block rounded-[2px] motion-safe:animate-[confetti_linear_infinite]"
            style={{
              left: `${c.left}%`,
              width: c.size,
              height: c.size * 1.6,
              background: c.hue === 0 ? '#ffb224' : c.hue === 1 ? '#f4f1ec' : '#a493ff',
              animationDuration: `${c.dur}s`,
              animationDelay: `-${c.delay}s`,
              opacity: 0.85,
            }}
          />
        ))}
      </div>

      {/* audience */}
      <svg viewBox="0 0 500 70" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 h-[17%] w-full" aria-hidden="true">
        {Array.from({ length: 16 }, (_, i) => {
          const x = i * 33 + (i % 2) * 8
          const h = 34 + ((i * 7) % 14)
          return (
            <g key={i} fill="#05040a">
              <circle cx={x + 14} cy={70 - h} r="11" />
              <rect x={x} y={70 - h + 8} width="28" height={h} rx="12" />
            </g>
          )
        })}
        <g fill="#05040a">
          <rect x="300" y="6" width="6" height="34" rx="3" transform="rotate(-14 303 40)" />
          <rect x="296" y="0" width="14" height="10" rx="2" fill="#1d1a2c" transform="rotate(-14 303 40)" />
          <rect x="298" y="2" width="10" height="6" rx="1" fill="#ffd27a" opacity="0.8" transform="rotate(-14 303 40)" />
        </g>
      </svg>

      {/* live chip */}
      <div className="absolute left-4 top-12 inline-flex items-center gap-2 rounded-full bg-black/50 px-3 py-1.5 text-xs font-semibold text-white ring-1 ring-white/15 backdrop-blur sm:left-6">
        <span className="relative inline-flex size-2">
          <span className="absolute inset-0 animate-ping rounded-full bg-[#ff5d6c] opacity-75" />
          <span className="relative inline-flex size-2 rounded-full bg-[#ff5d6c]" />
        </span>
        {liveBadge}
      </div>
    </div>
  )
}
