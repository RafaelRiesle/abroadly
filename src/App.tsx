import { Component, useEffect, type ErrorInfo, type ReactNode } from 'react';
import { CookieBanner } from './components/CookieBanner';
import { Orb } from './components/Layout';
import { PrimaryButton, Spinner } from './components/ui';
import { tr, useI18n } from './i18n';
import { pageview } from './lib/analytics';
import { PUBLIC_ROUTES, RouterProvider, useRouter } from './lib/router';
import { LoginScreen, NewPasswordScreen, RegisterScreen, ResetPasswordScreen } from './screens/Auth';
import { DashboardScreen } from './screens/Dashboard';
import { DocumentsScreen } from './screens/Documents';
import { EventFormScreen } from './screens/EventForm';
import { HousingScreen, InfosScreen, QAScreen, ScholarshipDetailScreen, ScholarshipsScreen, TemplatesScreen } from './screens/InfoPages';
import { IntroScreen } from './screens/Intro';
import { ProfileScreen } from './screens/Profile';
import { AuthProvider, useAuth } from './state/auth';
import { ConsentProvider, useConsent } from './state/consent';
import { DataProvider, useData } from './state/data';
import { SheetOutlet, UiProvider, useUi } from './state/ui';

function FullscreenMessage({ children }: { children: ReactNode }) {
  return (
    <div className="relative isolate flex min-h-dvh flex-col items-center justify-center gap-4 overflow-hidden px-6 text-center">
      <div className="relative z-10 flex flex-col items-center gap-4">{children}</div>
      <Orb />
    </div>
  );
}

function Loading() {
  return (
    <FullscreenMessage>
      <Spinner />
      <p className="text-[14px] text-white/70">{tr('Abroadly wird geladen …')}</p>
    </FullscreenMessage>
  );
}

function Routes() {
  const { route, navigate } = useRouter();
  const { status, recovery } = useAuth();
  const { data, loading, loadError, reload } = useData();
  const { closeSheet } = useUi();
  const { consent } = useConsent();
  const { lang } = useI18n();
  const isPublic = PUBLIC_ROUTES.includes(route.name);

  // Sheets beim Seitenwechsel schließen
  useEffect(() => closeSheet(), [route.raw, closeSheet]);

  // Zugriffsschutz: geschützte Seiten nur mit Anmeldung, Login-Seiten nicht doppelt
  useEffect(() => {
    if (status === 'signedOut' && !isPublic) navigate('login', { replace: true });
    if (status === 'signedIn' && isPublic && route.name !== 'passwort-neu') navigate('start', { replace: true });
    if (status === 'signedIn' && recovery && route.name !== 'passwort-neu') navigate('passwort-neu', { replace: true });
  }, [status, isPublic, route.name, recovery, navigate]);

  useEffect(() => {
    const titles: Partial<Record<string, string>> = {
      login: tr('Anmelden'), registrieren: tr('Registrieren'), 'passwort-vergessen': tr('Passwort zurücksetzen'), start: tr('Dashboard'), profil: tr('Profil'), infos: tr('Wissen & Material'),
      stipendien: tr('Stipendien'), unterlagen: tr('Unterlagen'), vorlagen: tr('Vorlagen'), qa: tr('Q&A'), wohnen: tr('Wohnen'), 'termin-neu': tr('Termin hinzufügen'),
    };
    document.title = `${titles[route.name] ?? 'Abroadly'} · Abroadly`;
  }, [route.name, lang]);

  // Analyse: Seitenaufruf je Route (nur mit Einwilligung aktiv; Termin-IDs werden nicht übertragen)
  useEffect(() => {
    pageview(route.name);
  }, [route.name, consent?.analytics]);

  if (status === 'loading') return <Loading />;

  if (isPublic) {
    switch (route.name) {
      case 'registrieren':
        return <RegisterScreen />;
      case 'passwort-vergessen':
        return <ResetPasswordScreen />;
      case 'passwort-neu':
        return <NewPasswordScreen />;
      default:
        return status === 'signedIn' ? <Loading /> : <LoginScreen />;
    }
  }

  if (status !== 'signedIn') return <Loading />;
  if (loadError)
    return (
      <FullscreenMessage>
        <p className="max-w-[320px] text-[15px] text-white/85">{loadError}</p>
        <div className="w-[220px]">
          <PrimaryButton onClick={reload} icon={false}>
            {tr('Erneut versuchen')}
          </PrimaryButton>
        </div>
      </FullscreenMessage>
    );
  if (loading || !data) return <Loading />;

  switch (route.name) {
    case 'intro':
      return <IntroScreen />;
    case 'profil':
      return <ProfileScreen />;
    case 'infos':
      return <InfosScreen />;
    case 'stipendien':
      return <ScholarshipsScreen />;
    case 'stipendium-daad':
      return <ScholarshipDetailScreen id="daad" />;
    case 'stipendium-jw':
      return <ScholarshipDetailScreen id="jw" />;
    case 'unterlagen':
      return <DocumentsScreen />;
    case 'vorlagen':
      return <TemplatesScreen />;
    case 'qa':
      return <QAScreen />;
    case 'wohnen':
      return <HousingScreen />;
    case 'termin-neu':
      return <EventFormScreen key="neu" />;
    case 'termin':
      return <EventFormScreen key={route.param} id={route.param} />;
    default:
      return <DashboardScreen />;
  }
}

class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Abroadly-Fehler:', error, info.componentStack);
  }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <FullscreenMessage>
        <p className="text-[18px] font-semibold text-white">{tr('Da ist etwas schiefgelaufen.')}</p>
        <p className="max-w-[320px] text-[14px] text-white/70">{tr('Deine gespeicherten Daten sind sicher. Lade die Seite neu, um weiterzumachen.')}</p>
        <div className="w-[220px]">
          <PrimaryButton icon={false} onClick={() => window.location.reload()}>
            {tr('Neu laden')}
          </PrimaryButton>
        </div>
      </FullscreenMessage>
    );
  }
}

/** Bei Sprachwechsel Seite und Sheet neu aufbauen, damit alle Texte in der neuen Sprache erscheinen. */
function LocalizedTree() {
  const { lang } = useI18n();
  return (
    <ErrorBoundary key={lang}>
      <Routes />
      <SheetOutlet />
      <CookieBanner />
    </ErrorBoundary>
  );
}

export default function App() {
  return (
    <RouterProvider>
      <UiProvider>
        <ConsentProvider>
          <AuthProvider>
            <DataProvider>
              <LocalizedTree />
            </DataProvider>
          </AuthProvider>
        </ConsentProvider>
      </UiProvider>
    </RouterProvider>
  );
}
