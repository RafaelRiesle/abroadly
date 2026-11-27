import { useEffect, useRef } from 'react';
import { Orb } from '../components/Layout';
import { IntroPlane } from '../components/Plane';
import { Hero } from '../components/ui';
import { tr } from '../i18n';
import { semesterShort } from '../lib/format';
import { useRouter } from '../lib/router';
import { useData } from '../state/data';

/** „Intro · Flug · Start“ → „Intro · Flug · Ende“ (Smart Animate) → Dashboard. */
export function IntroScreen() {
  const { navigate } = useRouter();
  const { data } = useData();
  const plane = useRef<HTMLDivElement>(null);
  const done = useRef(false);

  const finish = () => {
    if (done.current) return;
    done.current = true;
    navigate('start', { replace: true });
  };

  useEffect(() => {
    const el = plane.current;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (!el || reduced || !el.animate) {
      const t = window.setTimeout(finish, reduced ? 600 : 1800);
      return () => window.clearTimeout(t);
    }
    const w = window.innerWidth;
    const h = window.innerHeight;
    const anim = el.animate(
      [
        { transform: `translate(${-660 - 490}px, ${h * 0.43}px)` },
        { transform: `translate(${w + 40 - 490}px, ${h * 0.3}px)` },
      ],
      { duration: 2600, easing: 'cubic-bezier(0.33, 0.15, 0.4, 0.92)', fill: 'forwards' },
    );
    anim.onfinish = finish;
    const onKey = (e: KeyboardEvent) => (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') && finish();
    window.addEventListener('keydown', onKey);
    return () => {
      anim.cancel();
      window.removeEventListener('keydown', onKey);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="relative isolate min-h-dvh cursor-pointer overflow-hidden" onClick={finish} role="presentation">
      <div className="relative z-10 mx-auto w-full max-w-[440px] px-6 pt-[max(76px,calc(env(safe-area-inset-top)+64px))] md:max-w-[760px] lg:max-w-[1040px]">
        <Hero eyebrow={tr('Auslandssemester {s}', { s: semesterShort(data?.profile.semester ?? '2027/28') })} title={<span className="whitespace-pre-line">{tr('Dein Weg ins\nAuslandssemester')}</span>} />
      </div>
      <div ref={plane} className="pointer-events-none absolute left-0 top-0 z-20 will-change-transform" style={{ transform: 'translate(-1150px, 43vh)' }}>
        <IntroPlane />
      </div>
      <button type="button" onClick={finish} className="sr-only focus:not-sr-only focus:absolute focus:bottom-8 focus:left-1/2 focus:z-30 focus:-translate-x-1/2 focus:rounded-full focus:bg-white/10 focus:px-4 focus:py-2">
        {tr('Intro überspringen')}
      </button>
      <Orb />
    </div>
  );
}
