import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Icon } from '../components/Icon';

type Tone = 'success' | 'error' | 'info';
interface Toast {
  id: number;
  message: string;
  tone: Tone;
}

interface UiCtx {
  openSheet: (node: ReactNode) => void;
  closeSheet: () => void;
  toast: (message: string, tone?: Tone) => void;
  sheetOpen: boolean;
  sheet: { key: number; node: ReactNode } | null;
}

const Ctx = createContext<UiCtx | null>(null);

export function UiProvider({ children }: { children: ReactNode }) {
  const [sheet, setSheet] = useState<{ key: number; node: ReactNode } | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const counter = useRef(0);

  const openSheet = useCallback((node: ReactNode) => setSheet({ key: ++counter.current, node }), []);
  const closeSheet = useCallback(() => setSheet(null), []);
  const toast = useCallback((message: string, tone: Tone = 'success') => {
    const id = ++counter.current;
    setToasts([{ id, message, tone }]);
    window.setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), tone === 'error' ? 6000 : 3600);
  }, []);

  // Body-Scroll sperren, solange ein Sheet offen ist
  useEffect(() => {
    if (!sheet) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [sheet]);

  const value = useMemo(() => ({ openSheet, closeSheet, toast, sheetOpen: !!sheet, sheet }), [openSheet, closeSheet, toast, sheet]);

  return (
    <Ctx.Provider value={value}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 top-0 z-[80] flex flex-col items-center gap-2 px-4 pt-[max(12px,env(safe-area-inset-top))]" aria-live="polite" role="status">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`relative flex w-full max-w-[420px] animate-toast-in items-start gap-3 rounded-[18px] border px-4 py-3 text-[14px] font-medium leading-[19px] shadow-[0_12px_32px_rgba(0,0,0,0.45)] backdrop-blur-[14px] ${
              t.tone === 'error'
                ? 'toast-error border-danger/60 bg-[rgba(60,20,18,0.92)] text-white'
                : 'toast-ok border-glow/60 bg-[rgba(16,40,34,0.94)] text-white'
            }`}
          >
            <span className={`mt-[1px] flex size-[18px] shrink-0 items-center justify-center rounded-full ${t.tone === 'error' ? 'bg-danger text-ink' : 'bg-glow text-ink'}`}>
              <Icon name={t.tone === 'error' ? 'x' : t.tone === 'info' ? 'info' : 'check'} size={t.tone === 'success' ? 10 : 11} />
            </span>
            <span className="flex-1">{t.message}</span>
          </div>
        ))}
      </div>
    </Ctx.Provider>
  );
}

export function useUi() {
  const c = useContext(Ctx);
  if (!c) throw new Error('useUi außerhalb des UiProvider');
  return c;
}

/** Rendert das aktuell geöffnete Sheet – innerhalb aller Daten-Provider platzieren. */
export function SheetOutlet() {
  const { sheet } = useUi();
  return sheet ? <div key={sheet.key}>{sheet.node}</div> : null;
}
