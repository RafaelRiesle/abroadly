import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { disableAnalytics, enableAnalytics, track } from '../lib/analytics';

/**
 * Cookie-Einwilligung.
 * - „Notwendig“: Anmeldung, Sprache und Einwilligung selbst (immer aktiv, ohne Einwilligung erlaubt).
 * - „Analyse“: PostHog. Wird erst nach aktiver Zustimmung geladen; Widerruf jederzeit im Profil.
 */
export interface Consent {
  analytics: boolean;
  decidedAt: string;
  version: number;
}

const KEY = 'abroadly.consent';
const VERSION = 1;

function readConsent(): Consent | null {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return null;
    const c = JSON.parse(raw) as Consent;
    return c.version === VERSION ? c : null;
  } catch {
    return null;
  }
}

interface ConsentCtx {
  consent: Consent | null;
  decided: boolean;
  setAnalytics: (allowed: boolean) => void;
  /** Banner erneut anzeigen (z. B. aus dem Profil). */
  reopen: () => void;
  bannerOpen: boolean;
}

const Ctx = createContext<ConsentCtx | null>(null);

export function ConsentProvider({ children }: { children: ReactNode }) {
  const [consent, setConsent] = useState<Consent | null>(() => readConsent());
  const [forceBanner, setForceBanner] = useState(false);

  useEffect(() => {
    if (consent?.analytics) void enableAnalytics();
    else disableAnalytics();
  }, [consent?.analytics]);

  const setAnalytics = useCallback((allowed: boolean) => {
    const next: Consent = { analytics: allowed, decidedAt: new Date().toISOString(), version: VERSION };
    try {
      window.localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      /* ohne Speicher gilt die Entscheidung nur für diese Sitzung */
    }
    setConsent(next);
    setForceBanner(false);
    if (allowed) void enableAnalytics().then(() => track('cookie_consent_given'));
  }, []);

  const reopen = useCallback(() => setForceBanner(true), []);

  const value = useMemo(
    () => ({ consent, decided: !!consent, setAnalytics, reopen, bannerOpen: !consent || forceBanner }),
    [consent, setAnalytics, reopen, forceBanner],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useConsent() {
  const c = useContext(Ctx);
  if (!c) throw new Error('useConsent außerhalb des ConsentProvider');
  return c;
}
