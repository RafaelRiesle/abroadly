import { useEffect, useRef, useState, type ReactNode } from 'react';
import { tr } from '../i18n';
import { useUi } from '../state/ui';
import { Icon } from './Icon';
import { cx, IconButton, SecondaryButton } from './ui';

/**
 * Bottom Sheet aus dem Design: Verlauf rgba(23,51,46,.98) → #07100E, Rand 1.5px Glow,
 * obere Ecken 32px, Griff, Titel 22px + Schließen-Knopf. Auf Desktop als zentrierter Dialog.
 */
export function Sheet({
  title,
  children,
  footer,
  onClose,
  closeLabel,
  hideClose = false,
  dismissible = true,
}: {
  title: ReactNode;
  children?: ReactNode;
  footer?: ReactNode;
  onClose?: () => void;
  closeLabel?: string | null;
  hideClose?: boolean;
  dismissible?: boolean;
}) {
  const { closeSheet } = useUi();
  const panel = useRef<HTMLDivElement>(null);
  const [leaving, setLeaving] = useState(false);
  const titleId = useRef('sheet-' + Math.random().toString(36).slice(2)).current;

  const close = () => {
    if (!dismissible) return;
    setLeaving(true);
    window.setTimeout(() => {
      onClose?.();
      closeSheet();
    }, 160);
  };

  useEffect(() => {
    const prevFocus = document.activeElement as HTMLElement | null;
    panel.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
      if (e.key === 'Tab' && panel.current) {
        const items = Array.from(panel.current.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])'));
        if (!items.length) return;
        const firstEl = items[0];
        const lastEl = items[items.length - 1];
        if (e.shiftKey && document.activeElement === firstEl) {
          e.preventDefault();
          lastEl.focus();
        } else if (!e.shiftKey && document.activeElement === lastEl) {
          e.preventDefault();
          firstEl.focus();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      prevFocus?.focus?.({ preventScroll: true });
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center md:items-center md:p-6">
      <div
        aria-hidden="true"
        onClick={close}
        className={cx('sheet-scrim absolute inset-0 bg-[rgba(4,8,7,0.62)] backdrop-blur-[2px] transition-opacity duration-150', leaving ? 'opacity-0' : 'animate-fade-in')}
      />
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={cx(
          'sheet-panel relative flex max-h-[min(92dvh,900px)] w-full max-w-[560px] flex-col gap-4 overflow-y-auto rounded-t-[32px] border-[1.5px] border-b-0 border-glow/90 bg-gradient-to-b from-[rgba(23,51,46,0.98)] to-[#07100e] px-6 pt-3 pb-[max(32px,calc(env(safe-area-inset-bottom)+24px))] shadow-[0_-8px_40px_rgba(94,226,168,0.3)] outline-none transition-transform duration-150 md:rounded-[32px] md:border-b-[1.5px] md:pb-8',
          leaving ? 'translate-y-full md:translate-y-4 md:opacity-0' : 'animate-sheet-up md:animate-fade-in',
        )}
      >
        <div className="flex w-full justify-center" aria-hidden="true">
          <div className="h-[4px] w-[40px] rounded-[2px] bg-white/35" />
        </div>
        <div className="flex w-full items-center gap-3">
          <h2 id={titleId} className="min-w-0 flex-1 text-[22px] font-semibold leading-[26px] text-white">
            {title}
          </h2>
          {!hideClose && (
            <IconButton size={40} label={tr('Schließen')} data-close onClick={close}>
              <Icon name="x" size={20} />
            </IconButton>
          )}
        </div>
        {children}
        {footer}
        {closeLabel !== null && (
          <SecondaryButton data-close onClick={close}>
            {closeLabel ?? tr('Schließen')}
          </SecondaryButton>
        )}
      </div>
    </div>
  );
}

/** Fließtext-Absatz in Sheets (15px, white/85 wie im Design). */
export function SheetText({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={cx('text-[15px] leading-[22px] text-white/85', className)}>{children}</p>;
}

/** Detailtabelle (Fällig / Schritt / Status …). */
export function DetailList({ rows }: { rows: [string, ReactNode][] }) {
  return (
    <dl className="flex w-full flex-col gap-3 rounded-[18px] border border-white/10 bg-white/5 p-[14px]">
      {rows.map(([k, v]) => (
        <div key={k} className="flex items-start gap-3">
          <dt className="w-[96px] shrink-0 text-[13px] leading-[18px] text-white/60">{k}</dt>
          <dd className="min-w-0 flex-1 text-[14px] font-medium leading-[18px] text-white">{v}</dd>
        </div>
      ))}
    </dl>
  );
}
