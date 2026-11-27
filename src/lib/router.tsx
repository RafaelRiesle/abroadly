import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

/**
 * Schlanker Hash-Router (#start, #profil, #termin-<id> …).
 * Hash-Routing funktioniert auf jedem statischen Hosting ohne Server-Rewrites.
 */
export type RouteName =
  | 'login'
  | 'registrieren'
  | 'passwort-vergessen'
  | 'passwort-neu'
  | 'intro'
  | 'start'
  | 'profil'
  | 'infos'
  | 'stipendien'
  | 'stipendium-daad'
  | 'stipendium-jw'
  | 'unterlagen'
  | 'vorlagen'
  | 'qa'
  | 'wohnen'
  | 'termin-neu'
  | 'termin';

export interface Route {
  name: RouteName;
  param?: string;
  raw: string;
}

const KNOWN: RouteName[] = [
  'login', 'registrieren', 'passwort-vergessen', 'passwort-neu', 'intro', 'start', 'profil', 'infos', 'stipendien',
  'stipendium-daad', 'stipendium-jw', 'unterlagen', 'vorlagen', 'qa', 'wohnen', 'termin-neu',
];

export const PUBLIC_ROUTES: RouteName[] = ['login', 'registrieren', 'passwort-vergessen', 'passwort-neu'];

export function parseHash(hash: string): Route {
  const raw = hash.replace(/^#\/?/, '');
  // Supabase-Rückleitungen (#access_token=…, #error=…) nicht als Route interpretieren
  if (!raw || raw.includes('=')) return { name: 'start', raw: '' };
  if ((KNOWN as string[]).includes(raw)) return { name: raw as RouteName, raw };
  if (raw.startsWith('termin-')) return { name: 'termin', param: raw.slice('termin-'.length), raw };
  if (raw.startsWith('qa-')) return { name: 'qa', param: raw.slice('qa-'.length), raw };
  return { name: 'start', raw };
}

interface RouterCtx {
  route: Route;
  navigate: (to: string, opts?: { replace?: boolean }) => void;
  back: (fallback?: string) => void;
  depth: number;
}

const Ctx = createContext<RouterCtx | null>(null);

export function RouterProvider({ children }: { children: ReactNode }) {
  const [route, setRoute] = useState<Route>(() => parseHash(window.location.hash));
  const [depth, setDepth] = useState(0);

  useEffect(() => {
    const onHash = () => {
      setRoute(parseHash(window.location.hash));
      window.scrollTo({ top: 0 });
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const navigate = useCallback((to: string, opts?: { replace?: boolean }) => {
    const target = '#' + to.replace(/^#/, '');
    if (window.location.hash === target) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (opts?.replace) {
      window.history.replaceState(null, '', target);
      setRoute(parseHash(target));
      window.scrollTo({ top: 0 });
    } else {
      setDepth((d) => d + 1);
      window.location.hash = target;
    }
  }, []);

  const back = useCallback(
    (fallback = 'start') => {
      if (depth > 0) {
        setDepth((d) => d - 1);
        window.history.back();
      } else {
        navigate(fallback, { replace: true });
      }
    },
    [depth, navigate],
  );

  const value = useMemo(() => ({ route, navigate, back, depth }), [route, navigate, back, depth]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useRouter() {
  const c = useContext(Ctx);
  if (!c) throw new Error('useRouter außerhalb des RouterProvider');
  return c;
}
