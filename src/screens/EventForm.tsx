import { useState, type FormEvent } from 'react';
import { Screen } from '../components/Layout';
import { Checkbox, Field, Hero, PrimaryButton, SecondaryButton, Segmented, SelectInput, Tag, TextArea, TextInput } from '../components/ui';
import { uid } from '../lib/backend/types';
import { tr, useI18n } from '../i18n';
import { track } from '../lib/analytics';
import { REMINDER_OPTIONS, STEP_OPTIONS, TIMEZONE_OPTIONS } from '../lib/content';
import { addDays, todayISO } from '../lib/format';
import { useRouter } from '../lib/router';
import type { AgendaEvent, EventKind, Reminder } from '../lib/types';
import { ConfirmSheet } from '../sheets/Sheets';
import { useUserData } from '../state/data';
import { useUi } from '../state/ui';

type Errors = Partial<Record<'title' | 'date' | 'start' | 'end', string>>;

export function EventFormScreen({ id }: { id?: string }) {
  const { data, saveEvent, deleteEvent } = useUserData();
  const { toast, openSheet } = useUi();
  const { navigate, back } = useRouter();
  const { t } = useI18n();
  const existing = id ? data.events.find((e) => e.id === id) : undefined;

  const [f, setF] = useState<AgendaEvent>(
    () =>
      existing ?? {
        id: uid(),
        kind: 'meeting',
        title: '',
        step: 3,
        date: addDays(todayISO(), 7),
        start: '14:00',
        end: '14:30',
        timezone: 'Europe/Berlin',
        locationType: 'online',
        location: '',
        note: '',
        reminder: '1d',
        emailReminder: false,
        organizer: '',
        status: 'open',
        createdBy: 'user',
        createdAt: new Date().toISOString(),
      },
  );
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);
  const set = <K extends keyof AgendaEvent>(k: K, v: AgendaEvent[K]) => setF((cur) => ({ ...cur, [k]: v }));

  if (id && !existing) {
    return (
      <Screen>
        <Hero eyebrow={t('Abroadly · Zeitstrahl')} title={t('Termin nicht gefunden')} subtitle={t('Dieser Termin existiert nicht mehr.')} />
        <PrimaryButton className="mt-6" onClick={() => navigate('start', { replace: true })}>
          {t('Zum Dashboard')}
        </PrimaryButton>
      </Screen>
    );
  }

  const validate = (): Errors => {
    const e: Errors = {};
    if (!f.title.trim()) e.title = tr('Bitte gib einen Titel ein.');
    else if (f.title.trim().length > 80) e.title = tr('Der Titel darf höchstens 80 Zeichen lang sein.');
    if (!f.date) e.date = tr('Bitte wähle ein Datum.');
    if (f.kind !== 'todo') {
      if (!f.start) e.start = tr('Bitte gib eine Startzeit an.');
      if (!f.end) e.end = tr('Bitte gib eine Endzeit an.');
      if (f.start && f.end && f.end <= f.start) e.end = tr('Das Ende muss nach dem Beginn liegen.');
    }
    return e;
  };

  const submit = async (ev: FormEvent) => {
    ev.preventDefault();
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length) {
      document.getElementById('ev-' + Object.keys(e)[0])?.focus();
      return;
    }
    setBusy(true);
    const ok = await saveEvent({
      ...f,
      title: f.title.trim(),
      location: f.location.trim(),
      note: f.note.trim(),
      start: f.kind === 'todo' ? f.start || '09:00' : f.start,
      end: f.kind === 'todo' ? f.end || '09:30' : f.end,
    });
    setBusy(false);
    if (ok) {
      toast(existing ? t('Termin aktualisiert.') : t('Termin gespeichert und im Zeitstrahl eingetragen.'));
      track(existing ? 'event_updated' : 'event_created', { kind: f.kind });
      navigate('start', { replace: true });
    }
  };

  const remove = () =>
    openSheet(
      <ConfirmSheet
        title={t('Termin löschen?')}
        text={t('Möchtest du „{title}“ endgültig löschen?', { title: f.title || t('diesen Termin') })}
        confirmLabel={t('Termin löschen')}
        onConfirm={async () => {
          const ok = await deleteEvent(f.id);
          if (ok) {
            toast(tr('Termin gelöscht.'));
            track('event_deleted', { kind: f.kind });
            navigate('start', { replace: true });
          }
          return ok;
        }}
      />,
    );

  return (
    <Screen>
      <Hero eyebrow={t('Abroadly · Zeitstrahl')} title={existing ? t('Termin bearbeiten') : t('Termin hinzufügen')} subtitle={t('Plane einen eigenen Termin und ordne ihn deinem Zeitstrahl zu.')} />
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <Tag tone="glow">{existing?.createdBy === 'office' ? t('International Office') : t('Von dir erstellt')}</Tag>
        <span className="text-[12px] text-white/60">{t('Mit * markierte Felder sind Pflichtfelder.')}</span>
      </div>
      <form onSubmit={submit} noValidate className="mt-4 flex flex-col gap-4">
        <div className="glass flex flex-col gap-4 rounded-[24px] p-[18px]">
          <Field label={t('Art des Termins *')}>
            <Segmented<EventKind>
              label={t('Art des Termins')}
              value={f.kind}
              onChange={(v) => set('kind', v)}
              options={[
                { value: 'meeting', label: t('Meeting') },
                { value: 'todo', label: t('To-do') },
                { value: 'event', label: t('Event') },
              ]}
            />
          </Field>
          <Field label={t('Titel *')} htmlFor="ev-title" error={errors.title} hint={t('Ein kurzer, eindeutiger Titel hilft dir später in der Agenda.')}>
            <TextInput id="ev-title" value={f.title} maxLength={80} placeholder={t('z. B. Vorbereitung Motivationsschreiben')} invalid={!!errors.title} onChange={(e) => set('title', e.target.value)} />
          </Field>
          <Field label={t('Bewerbungsschritt *')} htmlFor="ev-step" hint={t('Der Termin erscheint bei diesem Schritt im Abroadly-Zeitstrahl.')}>
            <SelectInput id="ev-step" value={f.step} onChange={(e) => set('step', Number(e.target.value))}>
              {STEP_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {t(o.label)}
                </option>
              ))}
            </SelectInput>
          </Field>
          <Field label={f.kind === 'todo' ? t('Fällig am *') : t('Datum *')} htmlFor="ev-date" error={errors.date}>
            <TextInput id="ev-date" type="date" value={f.date} invalid={!!errors.date} onChange={(e) => set('date', e.target.value)} />
          </Field>
          {f.kind !== 'todo' ? (
            <div className="grid grid-cols-2 gap-3">
              <Field label={t('Beginn *')} htmlFor="ev-start" error={errors.start}>
                <TextInput id="ev-start" type="time" value={f.start} invalid={!!errors.start} onChange={(e) => set('start', e.target.value)} />
              </Field>
              <Field label={t('Ende *')} htmlFor="ev-end" error={errors.end}>
                <TextInput id="ev-end" type="time" value={f.end} invalid={!!errors.end} onChange={(e) => set('end', e.target.value)} />
              </Field>
            </div>
          ) : null}
          <Field label={t('Zeitzone *')} htmlFor="ev-tz" hint={t('Die Uhrzeiten werden in dieser Zeitzone in deiner Agenda angezeigt.')}>
            <SelectInput id="ev-tz" value={f.timezone} onChange={(e) => set('timezone', e.target.value)}>
              {TIMEZONE_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {t(o.label)}
                </option>
              ))}
            </SelectInput>
          </Field>
          <Field label={t('Ort')}>
            <Segmented<AgendaEvent['locationType']>
              label={t('Ort')}
              value={f.locationType}
              onChange={(v) => set('locationType', v)}
              options={[
                { value: 'vor-ort', label: t('Vor Ort') },
                { value: 'online', label: t('Online') },
              ]}
            />
          </Field>
          <Field label={f.locationType === 'online' ? t('Online-Link') : t('Ort / Raum')} htmlFor="ev-loc" hint={t('Optional: Raum oder bei Online-Terminen ein Besprechungslink.')}>
            <TextInput id="ev-loc" value={f.location} placeholder={f.locationType === 'online' ? t('z. B. https://meet.example.org/…') : t('z. B. Eigener Lernplatz')} onChange={(e) => set('location', e.target.value)} />
          </Field>
          <Field label={t('Notiz')} htmlFor="ev-note" hint={t('Optional · Keine sensiblen oder persönlichen Daten eintragen.')}>
            <TextArea id="ev-note" value={f.note} maxLength={500} placeholder={t('z. B. Gliederung erstellen und passende Kurse an der Wunschhochschule recherchieren.')} onChange={(e) => set('note', e.target.value)} />
          </Field>
          <Field label={t('Erinnerung')} htmlFor="ev-rem" hint={t('Mögliche Auswahl: Keine, 15 Minuten, 1 Stunde oder 1 Tag vorher.')}>
            <SelectInput id="ev-rem" value={f.reminder} onChange={(e) => set('reminder', e.target.value as Reminder)}>
              {REMINDER_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {t(o.label)}
                </option>
              ))}
            </SelectInput>
          </Field>
          <Checkbox checked={f.emailReminder} onChange={(v) => set('emailReminder', v)} label={t('Auch per E-Mail erinnern (optional)')} />
        </div>
        <PrimaryButton type="submit" loading={busy} icon={false}>
          {existing ? t('Änderungen speichern') : t('Termin speichern')}
        </PrimaryButton>
        <SecondaryButton onClick={() => back('start')}>{t('Abbrechen')}</SecondaryButton>
        {existing ? (
          <button type="button" onClick={remove} className="cursor-pointer self-center py-2 text-[14px] font-semibold text-danger hover:underline">
            {t('Termin löschen')}
          </button>
        ) : null}
        <p className="text-center text-[12px] text-white/50">{t('Dein Termin wird in deinem Abroadly-Konto gespeichert.')}</p>
      </form>
    </Screen>
  );
}
