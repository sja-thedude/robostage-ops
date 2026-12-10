import type { RobotId } from '../../models'

/**
 * Original robot characters, drawn as SVG. Colours come from props so they sit
 * on the always-dark stage and on light cards alike.
 */

interface ArtProps {
  className?: string
  /** Animate eyes, lights and idle bob. */
  live?: boolean
  title?: string
}

const shell = '#f4f1ec'
const shellShade = '#d9d3ca'
const visor = '#14121f'
const amber = '#ffb224'

export function NovaArt({ className, live = true, title }: ArtProps) {
  return (
    <svg viewBox="0 0 200 260" className={className} role={title ? 'img' : undefined} aria-hidden={title ? undefined : true} aria-label={title}>
      <defs>
        <linearGradient id="nova-body" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={shell} />
          <stop offset="1" stopColor={shellShade} />
        </linearGradient>
        <radialGradient id="nova-glow" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor={amber} stopOpacity="0.55" />
          <stop offset="1" stopColor={amber} stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx="100" cy="248" rx="54" ry="8" fill="#000" opacity="0.18" />
      <g className={live ? 'animate-float' : ''} style={{ transformOrigin: '100px 200px' }}>
        {/* antenna */}
        <line x1="100" y1="22" x2="100" y2="40" stroke={shellShade} strokeWidth="4" strokeLinecap="round" />
        <circle cx="100" cy="18" r="7" fill={amber}>
          {live && <animate attributeName="opacity" values="1;0.35;1" dur="2.4s" repeatCount="indefinite" />}
        </circle>
        {/* head */}
        <rect x="52" y="38" width="96" height="78" rx="38" fill="url(#nova-body)" />
        <rect x="62" y="50" width="76" height="54" rx="27" fill={visor} />
        <g className={live ? 'animate-blink' : ''} style={{ transformOrigin: '100px 76px' }}>
          <ellipse cx="85" cy="76" rx="7" ry="9" fill={amber} />
          <ellipse cx="115" cy="76" rx="7" ry="9" fill={amber} />
        </g>
        <path d="M90 92 q10 7 20 0" stroke={amber} strokeWidth="3" fill="none" strokeLinecap="round" opacity="0.8" />
        <rect x="44" y="66" width="10" height="22" rx="5" fill={shellShade} />
        <rect x="146" y="66" width="10" height="22" rx="5" fill={shellShade} />
        {/* neck + torso */}
        <rect x="88" y="114" width="24" height="12" rx="4" fill={shellShade} />
        <path d="M60 136 q0-12 14-12 h52 q14 0 14 12 l-6 66 q-1 12-14 12 H80 q-13 0-14-12z" fill="url(#nova-body)" />
        <circle cx="100" cy="158" r="14" fill="url(#nova-glow)" />
        <circle cx="100" cy="158" r="6" fill={amber} />
        <rect x="82" y="184" width="36" height="5" rx="2.5" fill={shellShade} />
        {/* arms */}
        <g style={{ transformOrigin: '58px 140px' }} className={live ? 'origin-top' : ''}>
          <path d="M58 138 q-20 16-22 46" stroke={shell} strokeWidth="14" strokeLinecap="round" fill="none" />
          {live && <animateTransform attributeName="transform" type="rotate" values="0 58 140; 14 58 140; 0 58 140" dur="3.2s" repeatCount="indefinite" />}
        </g>
        <path d="M142 138 q20 16 22 46" stroke={shell} strokeWidth="14" strokeLinecap="round" fill="none" />
        {/* base */}
        <path d="M74 212 h52 l10 26 H64z" fill={shellShade} />
        <rect x="60" y="234" width="80" height="8" rx="4" fill={visor} opacity="0.85" />
      </g>
    </svg>
  )
}

export function OrbitArt({ className, live = true, title }: ArtProps) {
  return (
    <svg viewBox="0 0 200 260" className={className} role={title ? 'img' : undefined} aria-hidden={title ? undefined : true} aria-label={title}>
      <defs>
        <linearGradient id="orbit-body" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2b2840" />
          <stop offset="1" stopColor="#14121f" />
        </linearGradient>
      </defs>
      <ellipse cx="100" cy="248" rx="46" ry="7" fill="#000" opacity="0.2" />
      <g className={live ? 'animate-float' : ''} style={{ animationDelay: '-1.4s' }}>
        {/* head */}
        <rect x="70" y="30" width="60" height="50" rx="16" fill="url(#orbit-body)" stroke="#3b3750" strokeWidth="2" />
        <rect x="78" y="46" width="44" height="14" rx="7" fill={amber}>
          {live && <animate attributeName="width" values="44;30;44" dur="1.6s" repeatCount="indefinite" />}
          {live && <animate attributeName="x" values="78;85;78" dur="1.6s" repeatCount="indefinite" />}
        </rect>
        <circle cx="100" cy="24" r="5" fill={shell} />
        {/* torso */}
        <path d="M76 90 h48 l-6 70 h-36z" fill="url(#orbit-body)" stroke="#3b3750" strokeWidth="2" />
        <ellipse cx="100" cy="118" rx="16" ry="16" fill="none" stroke={amber} strokeWidth="3" opacity="0.9">
          {live && <animate attributeName="r" values="12;17;12" dur="1.6s" repeatCount="indefinite" />}
        </ellipse>
        {/* arms with rings */}
        <g>
          <path d="M76 96 q-30 10-38 -18" stroke="#2b2840" strokeWidth="11" strokeLinecap="round" fill="none" />
          <ellipse cx="44" cy="80" rx="12" ry="5" fill="none" stroke={amber} strokeWidth="3" />
          {live && <animateTransform attributeName="transform" type="rotate" values="-6 76 96; 10 76 96; -6 76 96" dur="1.6s" repeatCount="indefinite" />}
        </g>
        <g>
          <path d="M124 96 q30 10 38 -18" stroke="#2b2840" strokeWidth="11" strokeLinecap="round" fill="none" />
          <ellipse cx="156" cy="80" rx="12" ry="5" fill="none" stroke={amber} strokeWidth="3" />
          {live && <animateTransform attributeName="transform" type="rotate" values="6 124 96; -10 124 96; 6 124 96" dur="1.6s" repeatCount="indefinite" />}
        </g>
        {/* legs */}
        <path d="M86 160 l-8 64" stroke="#2b2840" strokeWidth="12" strokeLinecap="round" />
        <path d="M114 160 l8 64" stroke="#2b2840" strokeWidth="12" strokeLinecap="round" />
        <rect x="62" y="222" width="28" height="12" rx="6" fill={shell} />
        <rect x="110" y="222" width="28" height="12" rx="6" fill={shell} />
      </g>
    </svg>
  )
}

export function EchoArt({ className, live = true, title }: ArtProps) {
  return (
    <svg viewBox="0 0 200 260" className={className} role={title ? 'img' : undefined} aria-hidden={title ? undefined : true} aria-label={title}>
      <defs>
        <linearGradient id="echo-body" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={shell} />
          <stop offset="1" stopColor={shellShade} />
        </linearGradient>
        <linearGradient id="echo-screen" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffcf6b" />
          <stop offset="1" stopColor="#f08a1c" />
        </linearGradient>
      </defs>
      <ellipse cx="100" cy="248" rx="58" ry="8" fill="#000" opacity="0.18" />
      <g className={live ? 'animate-float' : ''} style={{ animationDelay: '-2.6s' }}>
        {/* head dome */}
        <path d="M58 70 a42 38 0 0 1 84 0z" fill="url(#echo-body)" />
        <rect x="64" y="52" width="72" height="18" rx="9" fill={visor} />
        <circle cx="86" cy="61" r="4.5" fill={amber} className={live ? 'animate-blink' : ''} style={{ transformOrigin: '86px 61px' }} />
        <circle cx="114" cy="61" r="4.5" fill={amber} className={live ? 'animate-blink' : ''} style={{ transformOrigin: '114px 61px' }} />
        {/* body */}
        <path d="M50 78 h100 q8 0 8 10 l-8 118 q-1 14-16 14 H66 q-15 0-16-14 L42 88 q0-10 8-10z" fill="url(#echo-body)" />
        <rect x="66" y="96" width="68" height="62" rx="10" fill={visor} />
        <rect x="72" y="102" width="56" height="50" rx="7" fill="url(#echo-screen)" />
        <path d="M84 132 l10-14 8 10 6-6 10 10z" fill="#14121f" opacity="0.55" />
        <circle cx="112" cy="114" r="4" fill="#14121f" opacity="0.55" />
        <rect x="72" y="102" width="56" height="8" fill="#fff" opacity="0.25">
          {live && <animate attributeName="y" values="102;144;102" dur="3s" repeatCount="indefinite" />}
        </rect>
        {/* coupon slot */}
        <rect x="80" y="170" width="40" height="6" rx="3" fill={visor} />
        <rect x="86" y="174" width="28" height="0" fill="#fff">
          {live && <animate attributeName="height" values="0;0;14;14;0" keyTimes="0;0.5;0.7;0.9;1" dur="5s" repeatCount="indefinite" />}
        </rect>
        {/* wheels */}
        <rect x="58" y="218" width="84" height="18" rx="9" fill={visor} opacity="0.9" />
        <circle cx="76" cy="236" r="6" fill={shellShade} />
        <circle cx="124" cy="236" r="6" fill={shellShade} />
      </g>
    </svg>
  )
}

export function RobotArt({ id, ...rest }: ArtProps & { id: RobotId }) {
  if (id === 'nova-1') return <NovaArt {...rest} />
  if (id === 'orbit-2') return <OrbitArt {...rest} />
  return <EchoArt {...rest} />
}
