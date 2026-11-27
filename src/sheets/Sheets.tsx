import { useMemo, useRef, useState, type FormEvent } from 'react';
import { Icon, type IconName } from '../components/Icon';
import { DetailList, Sheet, SheetText } from '../components/Sheet';
import { Checkbox, cx, Field, IconSlot, PasswordInput, PrimaryButton, SecondaryButton, SelectInput, Tag, TextInput } from '../components/ui';
import { tr, trData } from '../i18n';
import { track } from '../lib/analytics';
import { BackendError } from '../lib/backend/types';
import { INFO_TEXTS, reminderLabel, SEMESTER_OPTIONS, TEMPLATES, UNIVERSITY_CATALOG, type InfoKey, type TemplateDef } from '../lib/content';
import { saveFile } from '../lib/download';
import { formatDayMonthYear, formatFileSize, semesterLabel } from '../lib/format';
import { useRouter } from '../lib/router';
import { normalize } from '../lib/search';
import { DOC_META, DOC_ORDER, MAX_FAVORITES, type AgendaEvent, type DocType } from '../lib/types';
import { validateMatrikel, validatePassword, validateRequired } from '../lib/validation';
import { useStepActions } from '../state/actions';
import { useAuth } from '../state/auth';
import { useData, useUserData } from '../state/data';
import { useUi } from '../state/ui';

const errorText = (e: unknown) => (e instanceof BackendError ? e.message : tr('Das hat leider nicht geklappt. Bitte versuche es erneut.'));
const eventTitle = (e: AgendaEvent) => (e.createdBy === 'office' ? trData(e.title) : e.title);

// ---------------------------------------------------------------------------
// Info-Sheets (reine Texte aus dem Design)
// ---------------------------------------------------------------------------
export function InfoSheet({ k }: { k: InfoKey }) {
  const info = INFO_TEXTS[k] as { title: string; body: string[]; button?: string };
  const { closeSheet } = useUi();
  const { navigate } = useRouter();
  const footer =
    k === 'erst-bestaetigen' ? (
      <PrimaryButton
        onClick={() => {
          closeSheet();
          navigate('profil');
        }}
      >
        {tr('Zum Profil')}
      </PrimaryButton>
    ) : null;
  return (
    <Sheet title={tr(info.title)} footer={footer} closeLabel={info.button ? tr(info.button) : undefined}>
      {info.body.map((p) => (
        <SheetText key={p}>{tr(p)}</SheetText>
      ))}
    </Sheet>
  );
}

/** „?“ in der Kopfzeile: kurze Orientierung und Wege zu Q&A, Wissen & Material und Kontakt. */
export function HelpSheet() {
  const { openSheet, closeSheet } = useUi();
  const { navigate } = useRouter();
  const go = (route: string) => {
    closeSheet();
    navigate(route);
  };
  const tips: { icon: IconName; title: string; text: string }[] = [
    { icon: 'check', title: tr('Fortschritt'), text: tr('Vier Etappen bis zum Abflug. Tippe auf eine Etappe, um direkt weiterzuarbeiten.') },
    { icon: 'calendar', title: tr('Bewerbungszeitstrahl'), text: tr('Fristen, Termine und To-dos auf einen Blick. Eigene Termine fügst du mit „Termin hinzufügen“ hinzu.') },
    { icon: 'search', title: tr('Suche'), text: tr('Finde Seiten, Infos, Fragen, Vorlagen, Unterlagen und deine Termine.') },
  ];
  const links: { icon: IconName; title: string; text: string; onClick: () => void }[] = [
    { icon: 'help', title: tr('Q&A'), text: tr('Antworten auf häufige Fragen'), onClick: () => go('qa') },
    { icon: 'list', title: tr('Wissen & Material'), text: tr('Zusätzliche Informationen und Material'), onClick: () => go('infos') },
    { icon: 'mail', title: tr('Kontakt'), text: tr('Deine Anlaufstellen auf einen Blick'), onClick: () => openSheet(<InfoSheet k="kontakt" />) },
  ];
  return (
    <Sheet title={tr('Hilfe')}>
      <SheetText>{tr('So findest du dich in Abroadly zurecht:')}</SheetText>
      <ul className="flex flex-col gap-3">
        {tips.map((tip) => (
          <li key={tip.title} className="flex gap-3">
            <IconSlot icon={tip.icon} size={34} />
            <span className="flex min-w-0 flex-1 flex-col gap-[2px]">
              <span className="text-[15px] font-semibold text-white">{tip.title}</span>
              <span className="text-[13px] leading-[18px] text-white/70">{tip.text}</span>
            </span>
          </li>
        ))}
      </ul>
      <div className="flex flex-col gap-2">
        {links.map((l) => (
          <button
            key={l.title}
            type="button"
            onClick={l.onClick}
            className="flex w-full cursor-pointer items-center gap-3 rounded-[18px] border border-white/12 bg-white/5 p-[12px] text-left transition-colors hover:bg-white/9"
          >
            <IconSlot icon={l.icon} size={34} tone="white" />
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="text-[15px] font-semibold text-white">{l.title}</span>
              <span className="text-[12.5px] text-white/65">{l.text}</span>
            </span>
            <Icon name="arrow-right" className="text-muted" />
          </button>
        ))}
      </div>
    </Sheet>
  );
}

export function HinweisWunschSheet() {
  const { closeSheet } = useUi();
  const { navigate } = useRouter();
  return (
    <Sheet
      title={tr('Wunschhochschule bestätigen')}
      closeLabel={null}
      footer={
        <PrimaryButton
          onClick={() => {
            closeSheet();
            navigate('profil');
          }}
        >
          {tr('Zum Profil')}
        </PrimaryButton>
      }
    >
      <SheetText>{tr('Prüfe zuerst im Profil die Reihenfolge deiner Favoriten. Dort kannst du sie ändern und deine Wunschhochschule bestätigen.')}</SheetText>
    </Sheet>
  );
}

export function ConfirmedSheet() {
  const { data } = useUserData();
  const { closeSheet } = useUi();
  const { navigate } = useRouter();
  const name = data.profile.confirmedUniversity ?? data.favorites[0]?.name ?? '–';
  return (
    <Sheet
      title={tr('Auswahl bestätigt')}
      closeLabel={null}
      footer={
        <PrimaryButton
          onClick={() => {
            closeSheet();
            navigate('start');
          }}
        >
          {tr('Zum Dashboard')}
        </PrimaryButton>
      }
    >
      <p className="text-[14px] text-white/75">{tr('Deine erste Wahl wurde übernommen:')}</p>
      <div className="flex items-center gap-4 rounded-[20px] border border-glow/55 bg-glow/10 p-4 shadow-[0_0_16px_rgba(94,226,168,0.2)]">
        <span className="flex size-[44px] shrink-0 items-center justify-center rounded-full bg-glow text-ink shadow-[0_0_10px_rgba(94,226,168,0.5)]">
          <Icon name="check" size={16} />
        </span>
        <span className="text-[24px] font-normal text-white">{trData(name)}</span>
      </div>
    </Sheet>
  );
}

// ---------------------------------------------------------------------------
// To-do / Termine
// ---------------------------------------------------------------------------
export function TodoSheet() {
  const { todo } = useData();
  const { continueWork } = useStepActions();
  const { closeSheet } = useUi();
  return (
    <Sheet
      title={todo.title}
      footer={
        todo.done ? null : (
          <PrimaryButton
            onClick={() => {
              closeSheet();
              continueWork();
            }}
          >
            {tr('Jetzt erledigen')}
          </PrimaryButton>
        )
      }
    >
      <div className="flex gap-[6px]">
        <Tag>{tr('To-do')}</Tag>
        <Tag tone={todo.done ? 'glow' : 'default'}>{todo.done ? tr('Erledigt') : tr('Offen')}</Tag>
      </div>
      <DetailList
        rows={
          todo.done
            ? [
                [tr('Fällig'), tr('erledigt')],
                [tr('Schritt'), todo.stepLabel],
                [tr('Status'), tr('Erledigt')],
                [tr('Hinweis'), tr('Hochgeladen heißt nicht geprüft')],
              ]
            : [
                [tr('Fällig'), tr('bis {date}', { date: formatDayMonthYear(todo.due) })],
                [tr('Schritt'), todo.stepLabel],
                [tr('Status'), tr('Offen')],
                [tr('Erinnerung'), tr('1 Tag vorher')],
              ]
        }
      />
    </Sheet>
  );
}

const kindLabel = (k: AgendaEvent['kind']) => ({ meeting: tr('Meeting'), todo: tr('To-do'), event: tr('Event') })[k];
const statusLabel = (s: AgendaEvent['status']) => ({ open: tr('Offen'), confirmed: tr('Bestätigt'), done: tr('Erledigt') })[s];

export function EventSheet({ id }: { id: string }) {
  const { data, saveEvent } = useUserData();
  const { closeSheet, toast } = useUi();
  const { navigate } = useRouter();
  const ev = data.events.find((e) => e.id === id);
  if (!ev)
    return (
      <Sheet title={tr('Termin nicht gefunden')}>
        <SheetText>{tr('Dieser Termin wurde gelöscht.')}</SheetText>
      </Sheet>
    );
  const office = ev.createdBy === 'office';
  const rows: [string, string][] = [
    [ev.kind === 'todo' ? tr('Fällig') : tr('Datum'), ev.kind === 'todo' ? tr('bis {date}', { date: formatDayMonthYear(ev.date) }) : formatDayMonthYear(ev.date)],
  ];
  if (ev.kind !== 'todo') rows.push([tr('Uhrzeit'), `${ev.start} – ${ev.end}`]);
  if (ev.organizer) rows.push([ev.kind === 'event' ? tr('Von') : tr('Mit'), office ? trData(ev.organizer) : ev.organizer]);
  rows.push([tr('Ort'), ev.location ? (office ? trData(ev.location) : ev.location) : ev.locationType === 'online' ? tr('Online') : tr('Vor Ort')]);
  rows.push([tr('Erinnerung'), reminderLabel(ev.reminder)]);
  if (ev.note) rows.push([tr('Notiz'), ev.note]);

  const edit = () => {
    closeSheet();
    navigate('termin-' + ev.id);
  };

  const toggleDone = async () => {
    const ok = await saveEvent({ ...ev, status: ev.status === 'done' ? 'open' : 'done' });
    if (ok) {
      toast(ev.status === 'done' ? tr('To-do wieder geöffnet.') : tr('To-do erledigt.'));
      track('todo_toggled', { done: ev.status !== 'done' });
      closeSheet();
    }
  };

  return (
    <Sheet
      title={eventTitle(ev)}
      footer={
        <>
          {ev.kind === 'todo' ? (
            <>
              <PrimaryButton onClick={toggleDone} icon={false}>
                {ev.status === 'done' ? tr('Wieder öffnen') : tr('Als erledigt markieren')}
              </PrimaryButton>
              <SecondaryButton onClick={edit}>{tr('Termin bearbeiten')}</SecondaryButton>
            </>
          ) : (
            <PrimaryButton onClick={edit}>{tr('Termin bearbeiten')}</PrimaryButton>
          )}
        </>
      }
    >
      <div className="flex flex-wrap gap-[6px]">
        <Tag>{kindLabel(ev.kind)}</Tag>
        <Tag tone={ev.status === 'open' ? 'default' : 'glow'}>{statusLabel(ev.status)}</Tag>
        {ev.createdBy === 'user' ? <Tag tone="glow">{tr('Von dir erstellt')}</Tag> : null}
      </div>
      <DetailList rows={rows} />
    </Sheet>
  );
}

// ---------------------------------------------------------------------------
// Konto: Passwort ändern / Konto löschen
// ---------------------------------------------------------------------------
export function ChangePasswordSheet() {
  const { changePassword } = useAuth();
  const { closeSheet, toast } = useUi();
  const [f, setF] = useState({ current: '', next: '', next2: '' });
  const [errors, setErrors] = useState<Record<string, string | null>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const errs = {
      current: f.current ? null : tr('Bitte gib dein aktuelles Passwort ein.'),
      next: validatePassword(f.next) ?? (f.next === f.current ? tr('Das neue Passwort muss sich vom aktuellen unterscheiden.') : null),
      next2: f.next2 !== f.next ? tr('Die Passwörter stimmen nicht überein.') : null,
    };
    setErrors(errs);
    setFormError(null);
    if (Object.values(errs).some(Boolean)) return;
    setBusy(true);
    try {
      await changePassword(f.current, f.next);
      toast(tr('Dein Passwort wurde geändert.'));
      closeSheet();
    } catch (err) {
      setFormError(errorText(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Sheet title={tr('Passwort ändern')} closeLabel={null} dismissible={!busy}>
      <form onSubmit={submit} noValidate className="flex flex-col gap-4">
        {formError ? (
          <p role="alert" className="rounded-[14px] border border-danger/50 bg-danger/10 px-3 py-[10px] text-[13px] text-white">
            {formError}
          </p>
        ) : null}
        <Field label={tr('Aktuelles Passwort *')} htmlFor="cp-current" error={errors.current}>
          <PasswordInput id="cp-current" autoComplete="current-password" value={f.current} invalid={!!errors.current} onChange={(e) => setF({ ...f, current: e.target.value })} />
        </Field>
        <Field label={tr('Neues Passwort *')} htmlFor="cp-next" error={errors.next} hint={tr('Mindestens 12 Zeichen, mit Groß- und Kleinbuchstaben sowie mindestens einer Zahl.')}>
          <PasswordInput id="cp-next" autoComplete="new-password" value={f.next} invalid={!!errors.next} onChange={(e) => setF({ ...f, next: e.target.value })} />
        </Field>
        <Field label={tr('Neues Passwort bestätigen *')} htmlFor="cp-next2" error={errors.next2}>
          <PasswordInput id="cp-next2" autoComplete="new-password" value={f.next2} invalid={!!errors.next2} onChange={(e) => setF({ ...f, next2: e.target.value })} />
        </Field>
        <PrimaryButton type="submit" loading={busy} icon={false}>
          {tr('Passwort speichern')}
        </PrimaryButton>
      </form>
    </Sheet>
  );
}

export function DeleteAccountSheet({ onDeleted }: { onDeleted: () => void }) {
  const { deleteAccount, backend } = useAuth();
  const [password, setPassword] = useState('');
  const [understood, setUnderstood] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!password) return setError(tr('Bitte gib dein Passwort ein, um das Löschen zu bestätigen.'));
    if (!understood) return setError(tr('Bitte bestätige, dass du die Folgen verstanden hast.'));
    setError(null);
    setBusy(true);
    try {
      await deleteAccount(password);
      onDeleted();
    } catch (err) {
      setError(errorText(err));
      setBusy(false);
    }
  };

  return (
    <Sheet title={tr('Konto löschen')} closeLabel={tr('Abbrechen')} dismissible={!busy}>
      <SheetText>{tr('Damit werden dein Abroadly-Konto und alle zugehörigen Daten endgültig gelöscht:')}</SheetText>
      <ul className="flex list-disc flex-col gap-1 pl-5 text-[14px] leading-[20px] text-white/80">
        <li>{tr('Persönliche Angaben und geplanter Aufenthalt')}</li>
        <li>{tr('Favoriten und bestätigte Auswahl')}</li>
        <li>{tr('Alle hochgeladenen Unterlagen (PDF)')}</li>
        <li>{tr('Termine, To-dos und Checklisten')}</li>
      </ul>
      <p className="rounded-[14px] border border-danger/50 bg-danger/10 px-3 py-[10px] text-[13px] leading-[18px] text-white">
        {tr('Das kann nicht rückgängig gemacht werden. Lade deine Daten vorher herunter, wenn du sie behalten möchtest.')}
        {backend?.mode === 'local' ? ` ${tr('(Demo-Modus: Es werden die Daten in diesem Browser gelöscht.)')}` : ''}
      </p>
      <form onSubmit={submit} noValidate className="flex flex-col gap-4">
        <Field label={tr('Passwort zur Bestätigung *')} htmlFor="del-pw">
          <PasswordInput id="del-pw" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} invalid={!!error && !password} />
        </Field>
        <Checkbox checked={understood} onChange={setUnderstood} label={<span className="whitespace-normal">{tr('Ich möchte mein Konto endgültig löschen.')}</span>} />
        {error ? (
          <p role="alert" className="text-[13px] text-danger">
            {error}
          </p>
        ) : null}
        <button
          type="submit"
          disabled={busy}
          className="flex h-[52px] w-full cursor-pointer items-center justify-center gap-2 rounded-[26px] border border-danger/60 bg-danger/12 text-[15px] font-semibold text-danger transition-colors hover:bg-danger/18 disabled:opacity-50"
        >
          {busy ? <span className="size-4 animate-spin rounded-full border-2 border-danger/30 border-t-danger" /> : <Icon name="trash" />}
          {tr('Konto endgültig löschen')}
        </button>
      </form>
    </Sheet>
  );
}

// ---------------------------------------------------------------------------
// Profil: Persönliche Angaben / Geplanter Aufenthalt / Hilfe bei der Auswahl
// ---------------------------------------------------------------------------
export function PersonalSheet() {
  const { data, updateProfile } = useUserData();
  const { closeSheet } = useUi();
  const p = data.profile;
  const [form, setForm] = useState({ firstName: p.firstName, lastName: p.lastName, matrikel: p.matrikel });
  const [errors, setErrors] = useState<Record<string, string | null>>({});
  const [busy, setBusy] = useState(false);
  const dirty = form.firstName !== p.firstName || form.lastName !== p.lastName || form.matrikel !== p.matrikel;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const errs = {
      firstName: validateRequired(form.firstName, 'Bitte gib deinen Vornamen ein.'),
      lastName: validateRequired(form.lastName, 'Bitte gib deinen Nachnamen ein.'),
      matrikel: validateMatrikel(form.matrikel),
    };
    setErrors(errs);
    if (Object.values(errs).some(Boolean)) return;
    setBusy(true);
    const ok = await updateProfile({ firstName: form.firstName.trim(), lastName: form.lastName.trim(), matrikel: form.matrikel.trim() }, tr('Persönliche Angaben gespeichert.'));
    setBusy(false);
    if (ok) {
      track('profile_updated', { section: 'personal' });
      closeSheet();
    }
  };

  return (
    <Sheet title={tr('Persönliche Angaben')}>
      <form onSubmit={submit} noValidate className="flex flex-col gap-4">
        <SheetText className="text-white/85">{tr('Deine Stammdaten · Pflichtangaben für die Bewerbung')}</SheetText>
        <Field label={tr('Vorname')} htmlFor="pa-first" error={errors.firstName}>
          <TextInput id="pa-first" autoComplete="given-name" placeholder={tr('Vorname eingeben')} value={form.firstName} invalid={!!errors.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} />
        </Field>
        <Field label={tr('Nachname')} htmlFor="pa-last" error={errors.lastName}>
          <TextInput id="pa-last" autoComplete="family-name" placeholder={tr('Nachname eingeben')} value={form.lastName} invalid={!!errors.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} />
        </Field>
        <Field label={tr('Matrikelnummer')} htmlFor="pa-mat" error={errors.matrikel}>
          <TextInput id="pa-mat" inputMode="numeric" placeholder={tr('Matrikelnummer eingeben')} value={form.matrikel} invalid={!!errors.matrikel} onChange={(e) => setForm({ ...form, matrikel: e.target.value })} />
        </Field>
        <Field label={tr('E-Mail')} htmlFor="pa-mail" hint={tr('Die E-Mail-Adresse ist mit deinem Login verknüpft.')}>
          <TextInput id="pa-mail" type="email" value={p.email} readOnly disabled />
        </Field>
        <PrimaryButton type="submit" loading={busy} disabled={!dirty} icon={false}>
          {tr('Speichern')}
        </PrimaryButton>
      </form>
    </Sheet>
  );
}

export function StaySheet() {
  const { data, updateProfile } = useUserData();
  const { closeSheet } = useUi();
  const p = data.profile;
  const [form, setForm] = useState({ semester: p.semester, stayStart: p.stayStart, stayEnd: p.stayEnd });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const dirty = form.semester !== p.semester || form.stayStart !== p.stayStart || form.stayEnd !== p.stayEnd;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!form.stayStart || !form.stayEnd) return setError(tr('Bitte gib Beginn und Ende an.'));
    if (form.stayEnd < form.stayStart) return setError(tr('Das Ende muss nach dem Beginn liegen.'));
    setError(null);
    setBusy(true);
    const ok = await updateProfile(form, tr('Geplanter Aufenthalt gespeichert.'));
    setBusy(false);
    if (ok) {
      track('profile_updated', { section: 'stay' });
      closeSheet();
    }
  };

  return (
    <Sheet title={tr('Geplanter Aufenthalt')}>
      <form onSubmit={submit} noValidate className="flex flex-col gap-4">
        <SheetText>{tr('Dein Wunschzeitraum')}</SheetText>
        <Field label={tr('Semester')} htmlFor="st-sem">
          <SelectInput id="st-sem" value={form.semester} onChange={(e) => setForm({ ...form, semester: e.target.value })}>
            {SEMESTER_OPTIONS.map((s) => (
              <option key={s} value={s}>
                {semesterLabel(s)}
              </option>
            ))}
          </SelectInput>
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label={tr('Beginn')} htmlFor="st-start">
            <TextInput id="st-start" type="month" value={form.stayStart} invalid={!!error} onChange={(e) => setForm({ ...form, stayStart: e.target.value })} />
          </Field>
          <Field label={tr('Ende')} htmlFor="st-end">
            <TextInput id="st-end" type="month" value={form.stayEnd} invalid={!!error} onChange={(e) => setForm({ ...form, stayEnd: e.target.value })} />
          </Field>
        </div>
        {error ? (
          <p role="alert" className="text-[12px] text-danger">
            {error}
          </p>
        ) : null}
        <PrimaryButton type="submit" loading={busy} disabled={!dirty} icon={false}>
          {tr('Speichern')}
        </PrimaryButton>
      </form>
    </Sheet>
  );
}

export function SelectionHelpSheet() {
  const { openSheet, closeSheet } = useUi();
  const items: { title: string; text: string; k: InfoKey }[] = [
    { title: tr('Studienangebot & Anerkennung'), text: tr('Passen die Kurse zu deinem Studiengang? Kläre die Anerkennung vorab.'), k: 'anerkennung' },
    { title: tr('Sprache & Semesterzeiten'), text: tr('Prüfe Unterrichtssprache, Sprachnachweise und die genauen Vorlesungszeiten.'), k: 'angebot' },
    { title: tr('Kosten & Alltag'), text: tr('Vergleiche Lebenshaltungskosten, Wohnmöglichkeiten und Finanzierung.'), k: 'kosten' },
  ];
  return (
    <Sheet
      title={tr('Hilfe bei der Auswahl')}
      closeLabel={null}
      footer={
        <PrimaryButton
          onClick={() => {
            closeSheet();
            openSheet(<InfoSheet k="kontakt" />);
          }}
        >
          {tr('Beratung anfragen')}
        </PrimaryButton>
      }
    >
      <SheetText>{tr('Finde ein Ziel, das fachlich und persönlich zu dir passt.')}</SheetText>
      <div className="flex flex-col gap-3">
        {items.map((it) => (
          <button
            key={it.k}
            type="button"
            onClick={() => openSheet(<InfoSheet k={it.k} />)}
            className="flex w-full cursor-pointer items-center gap-3 rounded-[18px] border border-white/12 bg-white/5 p-[14px] text-left transition-colors hover:bg-white/9"
          >
            <span className="flex min-w-0 flex-1 flex-col gap-[2px]">
              <span className="text-[15px] font-semibold text-white">{it.title}</span>
              <span className="text-[12.5px] leading-[17px] text-white/65">{it.text}</span>
            </span>
            <Icon name="arrow-right" className="text-muted" />
          </button>
        ))}
      </div>
      <p className="text-[13px] leading-[18px] text-white/65">{tr('Noch unsicher? Dein International Office unterstützt dich bei der Planung.')}</p>
    </Sheet>
  );
}

export function AddUniversitySheet() {
  const { data, addFavorite } = useUserData();
  const { closeSheet } = useUi();
  const [query, setQuery] = useState('');
  const [custom, setCustom] = useState({ name: '', location: '' });
  const [mode, setMode] = useState<'list' | 'custom'>('list');
  const [errors, setErrors] = useState<{ name?: string | null }>({});
  const taken = new Set(data.favorites.map((f) => f.name.toLowerCase()));
  const remaining = MAX_FAVORITES - data.favorites.length;
  const results = useMemo(() => {
    const q = normalize(query.trim());
    return UNIVERSITY_CATALOG.filter((u) => !q || normalize(`${u.name} ${u.location} ${trData(u.name)} ${trData(u.location)}`).includes(q));
  }, [query]);

  const add = async (name: string, location: string) => {
    const ok = await addFavorite({ name, location });
    if (ok) closeSheet();
  };

  return (
    <Sheet title={tr('Hochschule hinzufügen')}>
      <p className="text-[14px] text-white/75">{tr('Noch {n} von {max} Plätzen frei. Die Reihenfolge änderst du danach mit den Pfeilen.', { n: remaining, max: MAX_FAVORITES })}</p>
      {mode === 'list' ? (
        <>
          <div className="flex items-center gap-2 rounded-[14px] border border-white/18 bg-white/6 px-[14px] focus-within:border-glow/80">
            <Icon name="search" className="text-muted" />
            <input
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={tr('Studienort oder Land suchen')}
              aria-label={tr('Studienort oder Land suchen')}
              className="min-w-0 flex-1 bg-transparent py-[13px] text-[14.5px] text-white outline-none placeholder:text-white/45"
            />
          </div>
          <ul className="flex max-h-[42dvh] flex-col gap-2 overflow-y-auto pr-1">
            {results.map((u) => {
              const isTaken = taken.has(u.name.toLowerCase());
              return (
                <li key={u.name}>
                  <button
                    type="button"
                    disabled={isTaken}
                    onClick={() => add(u.name, u.location)}
                    className="flex w-full cursor-pointer items-center gap-3 rounded-[16px] border border-white/12 bg-white/5 px-3 py-[10px] text-left transition-colors hover:bg-white/9 disabled:cursor-default disabled:opacity-45"
                  >
                    <IconSlot icon="cap" size={34} tone="glow" />
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="text-[15px] font-semibold text-white">{trData(u.name)}</span>
                      <span className="text-[12px] text-white/60">{trData(u.location)}</span>
                    </span>
                    {isTaken ? <Tag tone="glow">{tr('Favorit')}</Tag> : <Icon name="plus" className="text-glow" />}
                  </button>
                </li>
              );
            })}
            {!results.length ? <li className="py-3 text-center text-[13.5px] text-white/60">{tr('Kein Treffer für „{q}“.', { q: query })}</li> : null}
          </ul>
          <button
            type="button"
            onClick={() => {
              setMode('custom');
              setCustom({ name: query, location: '' });
            }}
            className="cursor-pointer self-start text-[14px] font-semibold text-glow hover:underline"
          >
            {tr('Nicht dabei? Eigene Hochschule eintragen')}
          </button>
        </>
      ) : (
        <form
          noValidate
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            const err = validateRequired(custom.name, 'Bitte gib einen Namen ein.');
            setErrors({ name: err });
            if (!err) add(custom.name, custom.location);
          }}
        >
          <Field label={tr('Hochschule oder Studienort *')} htmlFor="uni-name" error={errors.name}>
            <TextInput id="uni-name" autoFocus value={custom.name} invalid={!!errors.name} placeholder={tr('z. B. Universität Wien')} onChange={(e) => setCustom({ ...custom, name: e.target.value })} />
          </Field>
          <Field label={tr('Ort, Land')} htmlFor="uni-loc">
            <TextInput id="uni-loc" value={custom.location} placeholder={tr('z. B. Wien, Österreich')} onChange={(e) => setCustom({ ...custom, location: e.target.value })} />
          </Field>
          <PrimaryButton type="submit" icon={false}>
            {tr('Hinzufügen')}
          </PrimaryButton>
          <button type="button" onClick={() => setMode('list')} className="cursor-pointer self-start text-[14px] font-semibold text-glow hover:underline">
            {tr('← Zur Auswahlliste')}
          </button>
        </form>
      )}
    </Sheet>
  );
}

// ---------------------------------------------------------------------------
// Unterlagen
// ---------------------------------------------------------------------------
export function UploadSheet({ type, initialFile, onDone }: { type: DocType; initialFile?: File; onDone?: (type: DocType) => void }) {
  const { data, uploadDocument, validateFile } = useUserData();
  const { closeSheet, toast } = useUi();
  const [file, setFile] = useState<File | null>(initialFile ?? null);
  const [error, setError] = useState<string | null>(initialFile ? validateFile(initialFile) : null);
  const [busy, setBusy] = useState(false);
  const [drag, setDrag] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const existing = data.documents[type];
  const docTitle = tr(DOC_META[type].title);

  const pick = (f: File | undefined | null) => {
    if (!f) return;
    setFile(f);
    setError(validateFile(f));
  };

  const submit = async () => {
    if (!file) return input.current?.click();
    const err = validateFile(file);
    if (err) return setError(err);
    setBusy(true);
    const ok = await uploadDocument(type, file);
    setBusy(false);
    if (ok) {
      closeSheet();
      toast(existing ? tr('{doc} ersetzt.', { doc: docTitle }) : tr('{doc} hochgeladen.', { doc: docTitle }));
      onDone?.(type);
    }
  };

  return (
    <Sheet
      title={existing ? tr('Dokument ersetzen') : tr('Dokument hochladen')}
      closeLabel={null}
      dismissible={!busy}
      footer={
        <PrimaryButton icon={false} loading={busy} disabled={!!file && !!error} onClick={submit}>
          {file ? (existing ? tr('Dokument ersetzen') : tr('Dokument hochladen')) : tr('Datei auswählen')}
        </PrimaryButton>
      }
    >
      <SheetText>{tr('PDF · maximal 5 MB. Hochgeladen heißt nicht geprüft – die fachliche Prüfung erfolgt durch die zuständige Stelle.')}</SheetText>
      <div className="flex items-center gap-3">
        <IconSlot icon="file" size={40} tone="white" />
        <span className="text-[17px] font-medium text-white">{docTitle}</span>
      </div>
      <input ref={input} type="file" accept="application/pdf,.pdf" className="sr-only" tabIndex={-1} onChange={(e) => pick(e.target.files?.[0])} />
      <button
        type="button"
        onClick={() => input.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setDrag(true);
        }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDrag(false);
          pick(e.dataTransfer.files?.[0]);
        }}
        className={cx(
          'flex w-full cursor-pointer flex-col items-center justify-center gap-2 rounded-[22px] border-[1.5px] border-dashed p-[18px] text-center transition-colors',
          error ? 'border-danger/70 bg-danger/5' : drag ? 'border-glow bg-glow/12' : file ? 'border-glow/70 bg-glow/6' : 'border-white/25 bg-white/3 hover:bg-white/6',
        )}
      >
        <span className="flex size-[44px] items-center justify-center rounded-full bg-glow/16 text-glow shadow-[0_0_16px_rgba(94,226,168,0.35)]">
          <Icon name={file && !error ? 'check' : 'upload'} size={file && !error ? 14 : 22} />
        </span>
        {file ? (
          <>
            <span className="max-w-full truncate text-[14px] font-semibold text-white">{file.name}</span>
            <span className="text-[12px] text-white/60">
              {formatFileSize(file.size)} · {tr('zum Ändern tippen')}
            </span>
          </>
        ) : (
          <>
            <span className="text-[14px] font-medium text-white">{tr('Datei hierher ziehen und ablegen')}</span>
            <span className="text-[12px] text-white/60">{tr('oder tippen, um eine PDF-Datei auszuwählen')}</span>
          </>
        )}
      </button>
      {error ? (
        <p role="alert" className="text-[13px] text-danger">
          {error}
        </p>
      ) : null}
    </Sheet>
  );
}

export function ConfirmSheet({
  title,
  text,
  confirmLabel,
  onConfirm,
}: {
  title: string;
  text: string;
  confirmLabel: string;
  onConfirm: () => Promise<boolean | void> | void;
}) {
  const { closeSheet } = useUi();
  const [busy, setBusy] = useState(false);
  return (
    <Sheet
      title={title}
      closeLabel={tr('Abbrechen')}
      dismissible={!busy}
      footer={
        <button
          type="button"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            const r = await onConfirm();
            setBusy(false);
            if (r !== false) closeSheet();
          }}
          className="flex h-[52px] w-full cursor-pointer items-center justify-center gap-2 rounded-[26px] border border-danger/60 bg-danger/12 text-[15px] font-semibold text-danger transition-colors hover:bg-danger/18 disabled:opacity-50"
        >
          {busy ? <span className="size-4 animate-spin rounded-full border-2 border-danger/30 border-t-danger" /> : null}
          {confirmLabel}
        </button>
      }
    >
      <SheetText>{text}</SheetText>
    </Sheet>
  );
}

export function ReviewSheet() {
  const { data, steps } = useUserData();
  const { closeSheet } = useUi();
  const { navigate } = useRouter();
  const p = data.profile;
  const checks = [
    { label: tr('Persönliche Angaben'), ok: steps[0]?.done, detail: `${p.firstName} ${p.lastName} · ${tr('Matr.-Nr.')} ${p.matrikel}` },
    { label: tr('Wunschhochschule bestätigt'), ok: p.selectionConfirmed, detail: p.confirmedUniversity ? trData(p.confirmedUniversity) : tr('Noch nicht bestätigt') },
    ...DOC_ORDER.map((t) => ({ label: tr(DOC_META[t].title), ok: !!data.documents[t], detail: data.documents[t]?.fileName ?? tr('Fehlt') })),
  ];
  const allOk = checks.every((c) => c.ok);
  return (
    <Sheet
      title={tr('Bewerbung prüfen')}
      footer={
        allOk ? null : (
          <PrimaryButton
            onClick={() => {
              closeSheet();
              navigate(p.selectionConfirmed ? 'unterlagen' : 'profil');
            }}
          >
            {tr('Fehlende Angaben ergänzen')}
          </PrimaryButton>
        )
      }
    >
      <SheetText>{tr(INFO_TEXTS.bewerbung.body[0])}</SheetText>
      <ul className="flex flex-col gap-2">
        {checks.map((c) => (
          <li key={c.label} className="flex items-center gap-3 rounded-[16px] border border-white/10 bg-white/5 px-3 py-[10px]">
            <span className={cx('flex size-[22px] shrink-0 items-center justify-center rounded-full', c.ok ? 'bg-glow text-ink' : 'border-[1.5px] border-white/35')}>
              {c.ok ? <Icon name="check" size={11} /> : null}
            </span>
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="text-[14px] font-semibold text-white">{c.label}</span>
              <span className="truncate text-[12px] text-white/60">{c.detail}</span>
            </span>
          </li>
        ))}
      </ul>
      <div className="flex gap-3 rounded-[16px] bg-glow/7 p-3">
        <Icon name="info" size={18} className="mt-[1px] text-glow-soft" />
        <p className="text-[12.5px] leading-[18px] text-white/70">
          {allOk
            ? tr('Alles vollständig. Reiche deine Unterlagen jetzt bei der zuständigen Stelle ein – hochgeladen heißt nicht geprüft.')
            : tr('Hochgeladen heißt nicht geprüft. Reiche deine Unterlagen zusätzlich bei der zuständigen Stelle ein.')}
        </p>
      </div>
    </Sheet>
  );
}

// ---------------------------------------------------------------------------
// Vorlagen
// ---------------------------------------------------------------------------
/** CSV in der aktuellen Sprache erzeugen (Spaltenköpfe werden übersetzt). */
function localizedCsv(csv: string) {
  return csv
    .split('\r\n')
    .map((line) =>
      line
        .split(';')
        .map((cell) => (cell ? trData(cell) : cell))
        .join(';'),
    )
    .join('\r\n');
}

export async function downloadTemplate(t: TemplateDef) {
  if (!t.csv || !t.fileName) return 'failed' as const;
  const r = await saveFile(trData(t.fileName), new Blob(['﻿' + localizedCsv(t.csv)], { type: 'text/csv;charset=utf-8' }));
  if (r === 'saved') track('template_downloaded', { template: t.id });
  return r;
}

export function TemplateSheet({ id }: { id: TemplateDef['id'] }) {
  const t = TEMPLATES.find((x) => x.id === id)!;
  const { toast } = useUi();
  const fileName = t.fileName ? trData(t.fileName) : '';
  return (
    <Sheet
      title={tr('Vorlage {name}', { name: tr(t.title) })}
      footer={
        t.csv ? (
          <PrimaryButton
            icon={false}
            onClick={async () => {
              const r = await downloadTemplate(t);
              if (r === 'saved') toast(tr('{file} wird heruntergeladen.', { file: fileName }));
              else if (r === 'failed') toast(tr('Der Download ist in dieser Ansicht nicht möglich.'), 'error');
            }}
          >
            <span className="inline-flex items-center gap-2">
              <Icon name="download" /> {tr('Vorlage herunterladen')}
            </span>
          </PrimaryButton>
        ) : null
      }
    >
      <SheetText>{tr(t.description)}</SheetText>
      {t.fileName ? (
        <p className="text-[12.5px] text-white/55">
          {tr('Format: CSV-Tabelle')} · {fileName}
        </p>
      ) : (
        <Tag>{tr('Folgt')}</Tag>
      )}
    </Sheet>
  );
}
