import type { ReactNode } from 'react';
import { tr } from '../i18n';
import { useRouter } from '../lib/router';
import { HelpSheet } from '../sheets/Sheets';
import { useUi } from '../state/ui';
import { Icon } from './Icon';
import { cx, IconButton } from './ui';

/** Orb-Hintergrund aus dem Design (Figma-Export „Orb“), am unteren Seitenende. */
export function Orb({ className }: { className?: string }) {
  return (
    <div aria-hidden="true" className={cx('pointer-events-none absolute inset-x-0 bottom-0 z-0 flex justify-center overflow-hidden', className)}>
      <svg viewBox="-130 560 650 284" className="h-auto w-[max(167vw,650px)] max-w-[1100px] shrink-0 md:w-[max(100vw,650px)]" preserveAspectRatio="xMidYMax meet">
        <defs>
          <filter id="orb-di" x="-125" y="634" width="640" height="640" filterUnits="userSpaceOnUse" colorInterpolationFilters="sRGB">
            <feFlood floodOpacity="0" result="bg" />
            <feColorMatrix in="SourceAlpha" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0" result="hardAlpha" />
            <feOffset dy="-6" />
            <feGaussianBlur stdDeviation="30" />
            <feColorMatrix type="matrix" values="0 0 0 0 0.368627 0 0 0 0 0.886275 0 0 0 0 0.658824 0 0 0 0.5 0" />
            <feBlend mode="normal" in2="bg" result="drop" />
            <feBlend mode="normal" in="SourceGraphic" in2="drop" result="shape" />
            <feColorMatrix in="SourceAlpha" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0" result="hardAlpha2" />
            <feOffset dy="10" />
            <feGaussianBlur stdDeviation="18" />
            <feComposite in2="hardAlpha2" operator="arithmetic" k2="-1" k3="1" />
            <feColorMatrix type="matrix" values="0 0 0 0 0.368627 0 0 0 0 0.886275 0 0 0 0 0.658824 0 0 0 0.55 0" />
            <feBlend mode="normal" in2="shape" />
          </filter>
          <filter id="orb-blur" x="39" y="668" width="312" height="92" filterUnits="userSpaceOnUse" colorInterpolationFilters="sRGB">
            <feGaussianBlur stdDeviation="13" />
          </filter>
          <radialGradient id="orb-halo" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(195 767.6) scale(325 182)">
            <stop stopColor="#5EE2A8" stopOpacity="0.55" />
            <stop offset="0.6" stopColor="#2C7A5A" stopOpacity="0.2" />
            <stop offset="1" stopColor="#2C7A5A" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="orb-sphere" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(195 830) scale(260)">
            <stop stopColor="#0B1F1B" />
            <stop offset="0.7" stopColor="#0E2D27" />
            <stop offset="1" stopColor="#1F5F55" />
          </radialGradient>
          <linearGradient id="orb-rim" x1="195" y1="700" x2="195" y2="1220" gradientUnits="userSpaceOnUse">
            <stop stopColor="#E8F9F1" />
            <stop offset="0.12" stopColor="#5EE2A8" stopOpacity="0.9" />
            <stop offset="0.35" stopColor="#2C7A5A" stopOpacity="0" />
            <stop offset="1" stopColor="#2C7A5A" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="orb-rim1" x1="195" y1="722" x2="195" y2="1202" gradientUnits="userSpaceOnUse">
            <stop stopColor="#9BEBC8" stopOpacity="0.7" />
            <stop offset="0.2" stopColor="#2C7A5A" stopOpacity="0" />
            <stop offset="1" stopColor="#2C7A5A" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="orb-rim2" x1="195" y1="744" x2="195" y2="1176" gradientUnits="userSpaceOnUse">
            <stop stopColor="#9BEBC8" stopOpacity="0.4" />
            <stop offset="0.2" stopColor="#2C7A5A" stopOpacity="0" />
            <stop offset="1" stopColor="#2C7A5A" stopOpacity="0" />
          </linearGradient>
        </defs>
        <ellipse cx="195" cy="767.6" rx="325" ry="182" fill="url(#orb-halo)" />
        <g filter="url(#orb-di)">
          <circle cx="195" cy="960" r="260" fill="url(#orb-sphere)" />
          <circle cx="195" cy="960" r="258.5" stroke="url(#orb-rim)" strokeWidth="3" fill="none" />
        </g>
        <circle cx="195" cy="962" r="239.25" stroke="url(#orb-rim1)" strokeWidth="1.5" fill="none" />
        <circle cx="195" cy="960" r="215.25" stroke="url(#orb-rim2)" strokeWidth="1.5" fill="none" />
        <g filter="url(#orb-blur)">
          <ellipse cx="195" cy="714" rx="130" ry="20" fill="#E8F9F1" fillOpacity="0.5" />
        </g>
      </svg>
    </div>
  );
}

/**
 * Kopfzeile wie im Layout-Entwurf: „Abroadly – Your Semester Abroad, Simplified.“ links,
 * rechts „?“ (Hilfe) und die Profil-/Start-Pille. Unterseiten zeigen zusätzlich einen Zurück-Knopf.
 */
export function TopBar({
  onBack,
  pill,
  onPill,
  pillCurrent,
  onHelp,
}: {
  onBack?: () => void;
  pill: string;
  onPill: () => void;
  pillCurrent?: boolean;
  onHelp?: () => void;
}) {
  const { navigate } = useRouter();
  const { openSheet } = useUi();
  return (
    <header className="sticky top-0 z-40">
      <div aria-hidden="true" className="text-gradient-fade pointer-events-none absolute inset-x-0 top-0 h-[96px] md:h-[110px]" />
      <div className="relative mx-auto flex w-full max-w-[1100px] items-center gap-3 px-6 pb-2 pt-[max(12px,env(safe-area-inset-top))]">
        {onBack ? (
          <IconButton label={tr('Zurück')} onClick={onBack}>
            <Icon name="arrow-left" />
          </IconButton>
        ) : null}
        <button type="button" onClick={() => navigate('start')} className="min-w-0 flex-1 cursor-pointer truncate text-left text-[15px] text-white" aria-label={tr('Abroadly – zum Dashboard')}>
          <span className="font-semibold">Abroadly</span>
          <span className="hidden sm:inline"> – Your Semester Abroad, Simplified.</span>
        </button>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onHelp ?? (() => openSheet(<HelpSheet />))}
            aria-label={tr('Hilfe')}
            title={tr('Hilfe')}
            className="flex size-[44px] cursor-pointer items-center justify-center rounded-[22px] border border-white/16 bg-white/7 text-[17px] font-semibold text-white backdrop-blur-[12px] transition-colors hover:bg-white/14"
          >
            ?
          </button>
          <button
            type="button"
            onClick={onPill}
            aria-current={pillCurrent ? 'page' : undefined}
            className="flex h-[44px] cursor-pointer items-center justify-center rounded-[22px] border border-white/16 bg-white/7 px-[18px] text-[14px] font-semibold text-white backdrop-blur-[12px] transition-colors hover:bg-white/14"
          >
            {pill}
          </button>
        </div>
      </div>
    </header>
  );
}

/** Standard-Seitenrahmen mit Kopfzeile, Orb und responsiver Inhaltsbreite. */
export function Screen({
  children,
  width = 'narrow',
  topbar,
  bottom,
  className,
  onHelp,
  after,
}: {
  children: ReactNode;
  width?: 'narrow' | 'wide';
  topbar?: ReactNode;
  bottom?: ReactNode;
  className?: string;
  onHelp?: () => void;
  /** Inhalt nach der Aktionsleiste (Desktop) bzw. am Seitenende (mobil, Leiste ist dort fixiert). */
  after?: ReactNode;
}) {
  const { back, navigate } = useRouter();
  return (
    <div className="relative isolate flex min-h-dvh flex-col overflow-x-clip">
      {topbar ?? <TopBar onBack={() => back('start')} pill={tr('Profil')} onHelp={onHelp} onPill={() => navigate('profil')} />}
      <main
        className={cx(
          'relative z-10 mx-auto flex w-full flex-1 flex-col px-6 pt-4',
          width === 'wide' ? 'max-w-[440px] md:max-w-[760px] lg:max-w-[1040px]' : 'max-w-[440px] md:max-w-[620px]',
          bottom ? 'pb-[180px] md:pb-[150px]' : 'pb-[150px]',
          className,
        )}
      >
        {children}
        {bottom ? <div className="hidden md:mt-8 md:flex md:flex-col md:gap-3">{bottom}</div> : null}
        {after}
      </main>
      {bottom ? (
        <div className="fixed inset-x-0 bottom-0 z-30 md:hidden">
          <div aria-hidden="true" className="bottom-fade pointer-events-none absolute inset-x-0 bottom-0 h-[140%] bg-gradient-to-t from-[#040807]/95 via-[#040807]/70 to-transparent" />
          <div className="relative mx-auto flex max-w-[440px] flex-col gap-3 px-6 pb-[max(20px,env(safe-area-inset-bottom))] pt-3">{bottom}</div>
        </div>
      ) : null}
      <Orb />
    </div>
  );
}
