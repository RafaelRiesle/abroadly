import { useEffect, useState } from 'react';
import { useI18n } from '../i18n';
import { analyticsConfigured } from '../lib/analytics';
import { InfoSheet } from '../sheets/Sheets';
import { useConsent } from '../state/consent';
import { useUi } from '../state/ui';
import { Icon } from './Icon';
import { PrimaryButton, SecondaryButton, Toggle } from './ui';

/** Cookie-Hinweis: Zustimmen, Ablehnen (nur notwendige) oder einzeln einstellen. */
export function CookieBanner() {
  const { t } = useI18n();
  const { consent, bannerOpen, decided, setAnalytics } = useConsent();
  const { openSheet, sheetOpen } = useUi();
  const [details, setDetails] = useState(false);
  const [analytics, setAnalyticsChoice] = useState(consent?.analytics ?? false);

  // Beim erneuten Öffnen aus dem Profil direkt die Einstellungen mit dem aktuellen Stand zeigen
  useEffect(() => {
    if (bannerOpen) {
      setAnalyticsChoice(consent?.analytics ?? false);
      setDetails(decided);
    }
  }, [bannerOpen, decided, consent?.analytics]);

  if (!bannerOpen || sheetOpen) return null;

  return (
    <div className="fixed inset-x-0 bottom-0 z-[70] flex justify-center px-3 pb-[max(12px,env(safe-area-inset-bottom))] md:px-6 md:pb-6">
      <section
        role="dialog"
        aria-modal="false"
        aria-labelledby="cookie-title"
        className="sheet-panel flex w-full max-w-[640px] animate-sheet-up flex-col gap-3 rounded-[26px] border-[1.5px] border-glow/80 bg-gradient-to-b from-[rgba(23,51,46,0.98)] to-[#07100e] p-5 shadow-[0_-8px_40px_rgba(94,226,168,0.25)]"
      >
        <div className="flex items-center gap-3">
          <span className="flex size-[36px] shrink-0 items-center justify-center rounded-full border border-white/16 bg-white/12 text-glow">
            <Icon name="cookie" />
          </span>
          <h2 id="cookie-title" className="flex-1 text-[18px] font-semibold text-white">
            {t('Cookies & Datenschutz')}
          </h2>
        </div>
        <p className="text-[13.5px] leading-[20px] text-white/80">
          {t('Wir verwenden notwendige Speicher für Anmeldung, Sprache und deine Auswahl. Mit deiner Zustimmung nutzen wir zusätzlich PostHog (EU), um anonymisiert zu verstehen, wie Abroadly genutzt wird, und die App zu verbessern. Du kannst deine Entscheidung jederzeit im Profil ändern.')}{' '}
          <button type="button" onClick={() => openSheet(<InfoSheet k="datenschutz" />)} className="cursor-pointer font-semibold text-glow hover:underline">
            {t('Datenschutzhinweise')}
          </button>
        </p>

        {details ? (
          <div className="flex flex-col gap-2">
            <div className="flex items-center gap-3 rounded-[16px] bg-white/6 px-[14px] py-3">
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="text-[14.5px] font-semibold text-white">{t('Notwendig')}</span>
                <span className="text-[12px] leading-[16px] text-white/60">{t('Anmeldung, Spracheinstellung und Cookie-Auswahl. Immer aktiv.')}</span>
              </span>
              <Toggle label={t('Notwendig')} checked onChange={() => undefined} disabled />
            </div>
            <div className="flex items-center gap-3 rounded-[16px] bg-white/6 px-[14px] py-3">
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="text-[14.5px] font-semibold text-white">{t('Analyse (PostHog)')}</span>
                <span className="text-[12px] leading-[16px] text-white/60">
                  {t('Nutzungsstatistiken ohne Namen oder E-Mail-Adresse, gespeichert in der EU.')}
                  {!analyticsConfigured ? ` ${t('(In dieser Installation nicht eingerichtet.)')}` : ''}
                </span>
              </span>
              <Toggle label={t('Analyse (PostHog)')} checked={analytics} onChange={setAnalyticsChoice} />
            </div>
            <div className="mt-1 grid gap-2 sm:grid-cols-2">
              <SecondaryButton className="h-[46px]!" onClick={() => setAnalytics(false)}>
                {t('Alle ablehnen')}
              </SecondaryButton>
              <PrimaryButton size="md" className="h-[46px]!" icon={false} onClick={() => setAnalytics(analytics)}>
                {t('Auswahl speichern')}
              </PrimaryButton>
            </div>
          </div>
        ) : (
          <div className="grid gap-2 sm:grid-cols-3">
            <SecondaryButton className="h-[46px]!" onClick={() => setAnalytics(false)}>
              {t('Nur notwendige')}
            </SecondaryButton>
            <SecondaryButton className="h-[46px]!" onClick={() => setDetails(true)}>
              {t('Einstellungen')}
            </SecondaryButton>
            <PrimaryButton size="md" className="h-[46px]!" icon={false} onClick={() => setAnalytics(true)}>
              {t('Alle akzeptieren')}
            </PrimaryButton>
          </div>
        )}
      </section>
    </div>
  );
}
