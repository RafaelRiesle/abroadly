import type { CSSProperties } from 'react';

/** Flugzeug-Illustration aus „Intro · Flug“ (Vektoren 1:1 aus Figma nachgebaut), inkl. Kondensstreifen. */
export function IntroPlane({ className, style }: { className?: string; style?: CSSProperties }) {
  const windows = Array.from({ length: 21 }, (_, i) => 129.4 + i * 18 + 2.6);
  return (
    <svg viewBox="-490 0 1050 180" width="1050" height="180" className={`intro-plane ${className ?? ''}`} style={style} aria-hidden="true">
      <defs>
        <linearGradient id="pl-tail" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#2C7A5A" />
          <stop offset="1" stopColor="#1F5F55" />
        </linearGradient>
        <linearGradient id="pl-wing" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#D5EBE2" />
          <stop offset="1" stopColor="#5E8F80" />
        </linearGradient>
        <linearGradient id="pl-body" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFFFFF" />
          <stop offset="0.55" stopColor="#E8F9F1" />
          <stop offset="1" stopColor="#8FB5A6" />
        </linearGradient>
        <linearGradient id="pl-stripe" x1="104" y1="0" x2="520" y2="0" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#2C7A5A" />
          <stop offset="1" stopColor="#5EE2A8" />
        </linearGradient>
        <linearGradient id="pl-trail1" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#5EE2A8" stopOpacity="0" />
          <stop offset="1" stopColor="#9BEBC8" stopOpacity="0.8" />
        </linearGradient>
        <linearGradient id="pl-trail2" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#5EE2A8" stopOpacity="0" />
          <stop offset="1" stopColor="#9BEBC8" stopOpacity="0.45" />
        </linearGradient>
        <filter id="pl-glow" x="-20%" y="-60%" width="140%" height="220%">
          <feGaussianBlur in="SourceAlpha" stdDeviation="13" />
          <feColorMatrix type="matrix" values="0 0 0 0 0.368627 0 0 0 0 0.886275 0 0 0 0 0.658824 0 0 0 0.35 0" />
          <feMerge>
            <feMergeNode />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
      {/* Kondensstreifen */}
      <rect x="-490" y="90" width="520" height="3" rx="1.5" fill="url(#pl-trail1)" />
      <rect x="-350" y="104" width="380" height="2" rx="1" fill="url(#pl-trail2)" />
      <g filter="url(#pl-glow)">
        <path transform="translate(22 88)" d="M 74 8 L 6 20 L 0 15 L 56 0 L 74 8 Z" fill="#7FA89A" />
        <path transform="translate(30 18)" d="M 0 0 L 26 0 L 82 52 L 52 54 L 0 0 Z" fill="url(#pl-tail)" />
        <path transform="translate(196 100)" d="M 104 0 L 0 46 L 30 50 L 200 8 L 104 0 Z" fill="url(#pl-wing)" />
        <path transform="translate(64 62)" d="M 0 8 L 406 0 C 456 0 492 16 496 30 C 492 44 456 58 406 58 L 48 56 C 22 54 10 34 0 8 Z" fill="url(#pl-body)" />
        <path d="M 104 104 L 520 100" stroke="url(#pl-stripe)" strokeWidth="4" strokeLinecap="round" />
        <rect x="256" y="122" width="82" height="24" rx="12" fill="#CFE6DC" />
        <path transform="translate(256 122)" d="M 12 0 L 22 0 L 22 24 L 12 24 A 12 12 0 0 1 12 0 Z" fill="#2C7A5A" />
        <path transform="translate(508 82)" d="M 6 0 L 30 4 L 22 10 L 0 7 L 6 0 Z" fill="#12312B" />
        {windows.map((cx) => (
          <circle key={cx} cx={cx} cy={88} r={2.6} fill="#1F5F55" fillOpacity={0.85} />
        ))}
      </g>
    </svg>
  );
}
