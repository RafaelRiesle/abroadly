import { useState, type ReactNode } from 'react';
import { Icon, type IconName } from '../components/Icon';
import { Screen, TopBar } from '../components/Layout';
import { cx, IconButton, IconSlot, InfoButton, PrimaryButton, SecondaryButton, Segmented, Toggle } from '../components/ui';
import { LANGUAGES, trData, useI18n, type Lang } from '../i18n';
import { setAnalyticsProperty, track } from '../lib/analytics';
import { saveFile } from '../lib/download';
import { formatMonthYear, semesterLabel } from '../lib/format';
import { useRouter } from '../lib/router';
import { MAX_FAVORITES, type Profile } from '../lib/types';
import {
  AddUniversitySheet,
  ChangePasswordSheet,
  ConfirmedSheet,
  ConfirmSheet,
  DeleteAccountSheet,
  InfoSheet,
  PersonalSheet,
  SelectionHelpSheet,
  StaySheet,
} from '../sheets/Sheets';
import { useAuth } from '../state/auth';
import { useConsent } from '../state/consent';
import { useUserData } from '../state/data';
import { useUi } from '../state/ui';

export function ProfileScreen() {
  const { data, moveFavorite, removeFavorite, confirmSelection, personalComplete } = useUserData();
  const { openSheet, toast } = useUi();
  const { navigate, back } = useRouter();
  const { t } = useI18n();
  const { favorites, profile } = data;
  const confirmed = profile.selectionConfirmed;

  const onConfirm = async () => {
    if (confirmed) return openSheet(<ConfirmedSheet />);
    if (!favorites.length) return toast(t('Füge zuerst mindestens eine Hochschule hinzu.'), 'error');
    const ok = await confirmSelection();
    if (ok) openSheet(<ConfirmedSheet />);
  };

  const askRemove = (id: string, name: string) =>
    openSheet(
      <ConfirmSheet
        title={t('Favorit entfernen?')}
        text={`${t('Möchtest du {name} aus deinen Favoriten entfernen?', { name })}${confirmed && favorites[0]?.id === id ? ' ' + t('Da es deine bestätigte erste Wahl ist, musst du deine Auswahl danach erneut bestätigen.') : ''}`}
        confirmLabel={t('Entfernen')}
        onConfirm={() => removeFavorite(id)}
      />,
    );

  const bottom = (
    <>
      <PrimaryButton onClick={onConfirm} disabled={!confirmed && !favorites.length}>
        {confirmed ? t('Bestätigte Auswahl ansehen') : t('Auswahl bestätigen')}
      </PrimaryButton>
      <p className="flex items-center justify-center gap-2 text-[13px] text-white/60" role="status">
        <span className={cx('size-[8px] rounded-full', confirmed ? 'bg-glow shadow-[0_0_6px_rgba(94,226,168,0.8)]' : 'bg-white/40')} />
        {confirmed ? t('Auswahl bestätigt') : t('Noch nicht bestätigt')}
      </p>
    </>
  );

  return (
    <Screen topbar={<TopBar onBack={() => back('start')} pill={t('Start')} onPill={() => navigate('start')} />} bottom={bottom} after={<AccountSettings />}>
      <h1 className="text-[40px] font-light leading-[46px] tracking-[-0.4px] text-white">{t('Profil')}</h1>
      <p className="mt-1 truncate text-[14px] text-white/65">
        {[profile.firstName, profile.lastName].filter(Boolean).join(' ') || t('Dein Abroadly-Konto')} · {profile.email}
      </p>
      <div className="h-5" />
      <div className="flex gap-3">
        <button type="button" onClick={() => openSheet(<PersonalSheet />)} className="glass flex min-w-0 flex-1 cursor-pointer items-center gap-[10px] rounded-[20px] p-[14px] text-left transition-colors hover:bg-white/10">
          <IconSlot icon="user" tone="white" />
          <span className="flex min-w-0 flex-col">
            <span className="text-[14px] font-semibold leading-[18px] text-white">{t('Persönliche Daten')}</span>
            {!personalComplete ? <span className="mt-1 text-[11.5px] font-semibold text-glow">{t('Bitte ergänzen')}</span> : null}
          </span>
        </button>
        <button type="button" onClick={() => openSheet(<StaySheet />)} className="glass flex min-w-0 flex-1 cursor-pointer items-center gap-[10px] rounded-[20px] p-[14px] text-left transition-colors hover:bg-white/10">
          <IconSlot icon="pin" tone="white" />
          <span className="flex min-w-0 flex-col">
            <span className="text-[14px] font-semibold leading-[18px] text-white">{t('Geplanter Aufenthalt')}</span>
            <span className="mt-1 truncate text-[11.5px] text-white/60">{semesterLabel(profile.semester)}</span>
            <span className="sr-only">
              {formatMonthYear(profile.stayStart)} – {formatMonthYear(profile.stayEnd)}
            </span>
          </span>
        </button>
      </div>
      <div className="h-[14px]" />

      <section className="glass flex flex-col rounded-[24px] px-5 pb-5 pt-[18px]" aria-labelledby="fav-title">
        <div className="flex items-center gap-[10px]">
          <h2 id="fav-title" className="flex-1 text-[18px] font-semibold text-white">
            {t('Favoriten')}
          </h2>
          <InfoButton label={t('Hilfe bei der Auswahl')} onClick={() => openSheet(<SelectionHelpSheet />)} />
          <span className="rounded-[12px] bg-glow/16 px-3 py-1 text-[12.5px] font-semibold text-glow">{t('{n} von {max}', { n: favorites.length, max: MAX_FAVORITES })}</span>
        </div>
        <div className="h-1" />
        <p className="text-[13px] text-white/60">{t('Die oberste Hochschule ist deine erste Wahl · keine Zusage.')}</p>
        <div className="h-3" />
        {favorites.length ? (
          <ol className="flex flex-col gap-2">
            {favorites.map((f, i) => {
              const first = i === 0;
              const name = trData(f.name);
              return (
                <li
                  key={f.id}
                  className={cx(
                    'flex items-center gap-2 rounded-[18px] border px-3 py-[10px] transition-colors',
                    first ? 'border-glow/55 bg-white/10 shadow-[0_0_16px_rgba(94,226,168,0.25)]' : 'border-white/12 bg-white/5',
                  )}
                >
                  <span
                    className={cx(
                      'flex size-[32px] shrink-0 items-center justify-center rounded-[16px] text-[15px] font-bold',
                      first ? 'bg-glow text-ink shadow-[0_0_10px_rgba(94,226,168,0.5)]' : 'bg-white/10 text-white',
                    )}
                    aria-label={t('Platz {n}', { n: i + 1 })}
                  >
                    {i + 1}
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col gap-px">
                    <span className="truncate text-[17px] font-semibold text-white">{name}</span>
                    {f.location ? <span className="truncate text-[12px] text-white/60">{trData(f.location)}</span> : null}
                  </span>
                  <IconButton size={32} label={t('{name} nach oben', { name })} disabled={first} onClick={() => moveFavorite(f.id, -1)}>
                    <Icon name="arrow-up" />
                  </IconButton>
                  <IconButton size={32} label={t('{name} nach unten', { name })} disabled={i === favorites.length - 1} onClick={() => moveFavorite(f.id, 1)}>
                    <Icon name="arrow-down" />
                  </IconButton>
                  <IconButton size={32} label={t('{name} entfernen', { name })} onClick={() => askRemove(f.id, name)}>
                    <Icon name="x" />
                  </IconButton>
                </li>
              );
            })}
          </ol>
        ) : (
          <p className="rounded-[18px] border border-white/12 bg-white/5 px-4 py-5 text-center text-[13.5px] leading-[19px] text-white/70">
            {t('Du hast noch keine Favoriten. Füge bis zu {max} Wunschhochschulen hinzu und bringe sie in deine Wunschreihenfolge.', { max: MAX_FAVORITES })}
          </p>
        )}
        <div className="h-2" />
        <button
          type="button"
          disabled={favorites.length >= MAX_FAVORITES}
          onClick={() => openSheet(<AddUniversitySheet />)}
          className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-[18px] border border-dashed border-white/30 py-[14px] text-[14px] font-semibold text-glow transition-colors hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Icon name="plus" />
          {favorites.length >= MAX_FAVORITES ? t('Maximal 5 Favoriten') : t('Hochschule hinzufügen')}
        </button>
      </section>
    </Screen>
  );
}

// ---------------------------------------------------------------------------
// Konto & Einstellungen
// ---------------------------------------------------------------------------
function SettingsRow({ icon, title, text, children, onClick }: { icon: IconName; title: string; text?: string; children?: ReactNode; onClick?: () => void }) {
  const inner = (
    <>
      <IconSlot icon={icon} size={34} tone="white" />
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="text-[15px] font-semibold text-white">{title}</span>
        {text ? <span className="text-[12.5px] leading-[17px] text-white/60">{text}</span> : null}
      </span>
      {children ?? (onClick ? <Icon name="arrow-right" className="text-muted" /> : null)}
    </>
  );
  return onClick ? (
    <button type="button" onClick={onClick} className="flex w-full cursor-pointer items-center gap-3 rounded-[16px] bg-white/5 px-[12px] py-[10px] text-left transition-colors hover:bg-white/9">
      {inner}
    </button>
  ) : (
    <div className="flex w-full flex-wrap items-center gap-3 rounded-[16px] bg-white/5 px-[12px] py-[10px]">{inner}</div>
  );
}

function AccountSettings() {
  const { data, updateProfile } = useUserData();
  const { signOut } = useAuth();
  const { openSheet, closeSheet, toast } = useUi();
  const { navigate } = useRouter();
  const { t, lang, setLang } = useI18n();
  const { consent, reopen } = useConsent();
  const [busy, setBusy] = useState(false);
  const p = data.profile;

  const notifRows: { key: 'notifDeadlines' | 'notifEvents' | 'notifStatus'; label: string }[] = [
    { key: 'notifDeadlines', label: t('Fristen & Erinnerungen') },
    { key: 'notifEvents', label: t('Termine & Änderungen') },
    { key: 'notifStatus', label: t('Bewerbungsstatus') },
  ];

  const changeLang = (l: Lang) => {
    track('language_changed', { from: lang, to: l });
    setAnalyticsProperty({ language: l });
    setLang(l);
  };

  const exportData = async () => {
    const payload = { exportedAt: new Date().toISOString(), app: 'Abroadly', ...data, documents: Object.values(data.documents).map((d) => ({ type: d!.type, fileName: d!.fileName, size: d!.size, uploadedAt: d!.uploadedAt })) };
    const r = await saveFile('abroadly-daten.json', new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' }));
    if (r === 'saved') {
      toast(t('Deine Daten werden heruntergeladen.'));
      track('data_exported');
    } else if (r === 'failed') toast(t('Der Download ist in dieser Ansicht nicht möglich.'), 'error');
  };

  const logout = async () => {
    setBusy(true);
    try {
      await signOut();
      navigate('login', { replace: true });
      toast(t('Du wurdest abgemeldet.'));
    } catch {
      toast(t('Abmelden fehlgeschlagen. Bitte versuche es erneut.'), 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="glass mt-[14px] flex flex-col gap-3 rounded-[24px] p-5 md:mt-8" aria-labelledby="konto-title">
      <h2 id="konto-title" className="text-[18px] font-semibold text-white">
        {t('Konto & Einstellungen')}
      </h2>

      <SettingsRow icon="globe" title={t('Sprache')} text={t('Sprache der Oberfläche')}>
        <Segmented<Lang> label={t('Sprache')} value={lang} onChange={changeLang} options={LANGUAGES.map((l) => ({ value: l.value, label: l.label }))} />
      </SettingsRow>

      <div className="flex flex-col gap-2 rounded-[16px] bg-white/5 px-[12px] py-[10px]">
        <div className="flex items-center gap-3">
          <IconSlot icon="bell" size={34} tone="white" />
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="text-[15px] font-semibold text-white">{t('Benachrichtigungen')}</span>
            <span className="text-[12.5px] leading-[17px] text-white/60">{t('Damit du keinen Termin und kein To-do vergisst.')}</span>
          </span>
        </div>
        {notifRows.map((r) => (
          <div key={r.key} className="flex h-[44px] items-center justify-between pl-[46px]">
            <span className="text-[14px] text-white">{r.label}</span>
            <Toggle
              label={r.label}
              checked={p[r.key]}
              onChange={(v) => updateProfile({ [r.key]: v } as Partial<Profile>, v ? t('{label}: aktiviert', { label: r.label }) : t('{label}: deaktiviert', { label: r.label }))}
            />
          </div>
        ))}
        <p className="pl-[46px] text-[12px] leading-[17px] text-white/50">{t('E-Mail-Hinweise: Nicht verbunden · Es werden keine Benachrichtigungen per E-Mail aus Abroadly übertragen.')}</p>
      </div>

      <SettingsRow
        icon="cookie"
        title={t('Cookie-Einstellungen')}
        text={consent?.analytics ? t('Analyse erlaubt · jederzeit widerrufbar') : t('Nur notwendige Cookies')}
        onClick={reopen}
      />
      <SettingsRow icon="lock" title={t('Passwort ändern')} text={t('Aktuelles Passwort bestätigen und neues festlegen')} onClick={() => openSheet(<ChangePasswordSheet />)} />
      <SettingsRow icon="download" title={t('Meine Daten herunterladen')} text={t('Profil, Favoriten und Termine als JSON-Datei')} onClick={exportData} />
      <SettingsRow icon="shield" title={t('Datenschutz')} onClick={() => openSheet(<InfoSheet k="datenschutz" />)} />
      <SettingsRow icon="file" title={t('Impressum')} onClick={() => openSheet(<InfoSheet k="impressum" />)} />

      <SecondaryButton loading={busy} onClick={logout} className="mt-1">
        <Icon name="logout" /> {t('Abmelden')}
      </SecondaryButton>
      <button
        type="button"
        onClick={() =>
          openSheet(
            <DeleteAccountSheet
              onDeleted={() => {
                closeSheet();
                navigate('login', { replace: true });
                toast(t('Dein Konto und alle Daten wurden gelöscht.'));
              }}
            />,
          )
        }
        className="flex h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-[24px] text-[14.5px] font-semibold text-danger transition-colors hover:bg-danger/10"
      >
        <Icon name="trash" /> {t('Konto löschen')}
      </button>
    </section>
  );
}
