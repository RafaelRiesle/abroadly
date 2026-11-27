import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { identify, resetAnalytics, track } from '../lib/analytics';
import { getBackend, type Backend } from '../lib/backend';
import type { SignUpInput } from '../lib/backend/types';
import type { SessionUser } from '../lib/types';

type Status = 'loading' | 'signedOut' | 'signedIn';

interface AuthCtx {
  status: Status;
  user: SessionUser | null;
  backend: Backend | null;
  recovery: boolean;
  signIn: (email: string, password: string, remember: boolean) => Promise<void>;
  signUp: (input: SignUpInput, remember: boolean) => Promise<{ needsConfirmation: boolean }>;
  signOut: () => Promise<void>;
  requestPasswordReset: (email: string) => Promise<void>;
  updatePassword: (password: string) => Promise<void>;
  changePassword: (current: string, next: string) => Promise<void>;
  deleteAccount: (password: string) => Promise<void>;
  clearRecovery: () => void;
}

const Ctx = createContext<AuthCtx | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [backend, setBackend] = useState<Backend | null>(null);
  const [status, setStatus] = useState<Status>('loading');
  const [user, setUser] = useState<SessionUser | null>(null);
  const [recovery, setRecovery] = useState(false);

  // Analyse: Ereignisse nur mit der Konto-ID verknüpfen (keine E-Mail/Namen)
  useEffect(() => {
    identify(user?.id ?? null);
  }, [user?.id]);

  useEffect(() => {
    let unsub: (() => void) | undefined;
    let alive = true;
    getBackend()
      .then(async (b) => {
        if (!alive) return;
        setBackend(b);
        unsub = b.onAuthChange((event, u) => {
          if (event === 'PASSWORD_RECOVERY') {
            setRecovery(true);
            window.location.hash = '#passwort-neu';
          }
          if (event === 'SIGNED_OUT') {
            setUser(null);
            setStatus('signedOut');
          } else if (u) {
            setUser((prev) => (prev?.id === u.id ? prev : u));
            setStatus('signedIn');
          }
        });
        const current = await b.getSession();
        if (!alive) return;
        // Nach dem E-Mail-Link kommt Supabase bei PKCE mit ?code=…&reset=1 zurück.
        // Falls PASSWORD_RECOVERY beim Initialisieren bereits passiert ist,
        // sorgt dieser Marker dafür, dass das Passwort-Formular trotzdem erscheint.
        if (b.mode === 'supabase' && current && new URLSearchParams(window.location.search).get('reset') === '1') {
          setRecovery(true);
          window.history.replaceState(null, '', window.location.pathname + '#passwort-neu');
          window.dispatchEvent(new HashChangeEvent('hashchange'));
        }
        setUser(current);
        setStatus(current ? 'signedIn' : 'signedOut');
      })
      .catch(() => {
        if (alive) setStatus('signedOut');
      });
    return () => {
      alive = false;
      unsub?.();
    };
  }, []);

  const signIn = useCallback(
    async (email: string, password: string, remember: boolean) => {
      if (!backend) throw new Error('Backend nicht bereit');
      const u = await backend.signIn(email, password, remember);
      setUser(u);
      setStatus('signedIn');
      track('login', { remember });
    },
    [backend],
  );

  const signUp = useCallback(
    async (input: SignUpInput, remember: boolean) => {
      if (!backend) throw new Error('Backend nicht bereit');
      const res = await backend.signUp(input, remember);
      track('sign_up', { needs_confirmation: res.needsConfirmation });
      if (res.user) {
        setUser(res.user);
        setStatus('signedIn');
      }
      return { needsConfirmation: res.needsConfirmation };
    },
    [backend],
  );

  const signOut = useCallback(async () => {
    if (!backend) return;
    await backend.signOut();
    track('logout');
    resetAnalytics();
    setUser(null);
    setStatus('signedOut');
  }, [backend]);

  const changePassword = useCallback(
    async (current: string, next: string) => {
      if (!backend) throw new Error('Backend nicht bereit');
      await backend.changePassword(current, next);
      track('password_changed');
    },
    [backend],
  );

  const deleteAccount = useCallback(
    async (password: string) => {
      if (!backend) throw new Error('Backend nicht bereit');
      await backend.deleteAccount(password);
      track('account_deleted');
      resetAnalytics();
      setUser(null);
      setStatus('signedOut');
    },
    [backend],
  );

  const requestPasswordReset = useCallback(
    async (email: string) => {
      if (!backend) throw new Error('Backend nicht bereit');
      await backend.requestPasswordReset(email);
    },
    [backend],
  );

  const updatePassword = useCallback(
    async (password: string) => {
      if (!backend) throw new Error('Backend nicht bereit');
      await backend.updatePassword(password);
      setRecovery(false);
    },
    [backend],
  );

  const value = useMemo(
    () => ({ status, user, backend, recovery, signIn, signUp, signOut, requestPasswordReset, updatePassword, changePassword, deleteAccount, clearRecovery: () => setRecovery(false) }),
    [status, user, backend, recovery, signIn, signUp, signOut, requestPasswordReset, updatePassword, changePassword, deleteAccount],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const c = useContext(Ctx);
  if (!c) throw new Error('useAuth außerhalb des AuthProvider');
  return c;
}
