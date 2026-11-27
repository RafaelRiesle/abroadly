import { useMemo, useRef, useState, type FormEvent } from 'react';
import { Icon } from '../components/Icon';
import { DetailList, Sheet, SheetText } from '../components/Sheet';
import { cx, Field, IconSlot, PrimaryButton, SecondaryButton, SelectInput, Tag, TextInput, Toggle } from '../components/ui';
import { INFO_TEXTS, reminderLabel, SEMESTER_OPTIONS, TEMPLATES, UNIVERSITY_CATALOG, type InfoKey, type TemplateDef } from '../lib/content';
import { formatDayMonthYear, formatFileSize } from '../lib/format';
import { saveFile } from '../lib/download';
import { useRouter } from '../lib/router';
import { DOC_META, DOC_ORDER, MAX_FAVORITES, type AgendaEvent, type DocType, type Profile } from '../lib/types';
import { validateMatrikel, validateRequired } from '../lib/validation';
import { useStepActions } from '../state/actions';
import { useAuth } from '../state/auth';
import { useData, useUserData } from '../state/data';
import { useUi } from '../state/ui';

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
        Zum Profil
      </PrimaryButton>
    ) : null;
  return (
    <Sheet title={info.title} footer={footer} closeLabel={info.button ?? 'Schließen'}>
      {info.body.map((p) => (
        <SheetText key={p}>{p}</SheetText>
      ))}
    </Sheet>
  );
}

export function HinweisWunschSheet() {
  const { closeSheet } = useUi();
  const { navigate } = useRouter();
  return (
    <Sheet
      title="Wunschhochschule bestätigen"
      closeLabel={null}
      footer={
        <PrimaryButton
          onClick={() => {
            closeSheet();
            navigate('profil');
          }}
        >
          Zum Profil
        </PrimaryButton>
      }
    >
      <SheetText>Prüfe zuerst im Profil die Reihenfolge deiner Favoriten. Dort kannst du sie ändern und deine Wunschhochschule bestätigen.</SheetText>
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
      title="Auswahl bestätigt"
      closeLabel={null}
      footer={
        <PrimaryButton
          onClick={() => {
            closeSheet();
            navigate('start');
          }}
        >
          Zum Dashboard
        </PrimaryButton>
      }
    >
      <p className="text-[14px] text-white/75">Deine erste Wahl wurde übernommen:</p>
      <div className="flex items-center gap-4 rounded-[20px] border border-glow/55 bg-glow/10 p-4 shadow-[0_0_16px_rgba(94,226,168,0.2)]">
        <span className="flex size-[44px] shrink-0 items-center justify-center rounded-full bg-glow text-ink shadow-[0_0_10px_rgba(94,226,168,0.5)]">
          <Icon name="check" size={16} />
        </span>
        <span className="text-[24px] font-normal text-white">{name}</span>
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
            Jetzt erledigen
          </PrimaryButton>
        )
      }
    >
      <div className="flex gap-[6px]">
        <Tag>To-do</Tag>
        <Tag tone={todo.done ? 'glow' : 'default'}>{todo.done ? 'Erledigt' : 'Offen'}</Tag>
      </div>
      <DetailList
        rows={
          todo.done
            ? [
                ['Fällig', 'erledigt'],
                ['Schritt', todo.stepLabel],
                ['Status', 'Erledigt'],
                ['Hinweis', 'Hochgeladen heißt nicht geprüft'],
              ]
            : [
                ['Fällig', `bis ${formatDayMonthYear(todo.due)}`],
                ['Schritt', todo.stepLabel],
                ['Status', 'Offen'],
                ['Erinnerung', '1 Tag vorher'],
              ]
        }
      />
    </Sheet>
  );
}

const KIND_LABEL: Record<AgendaEvent['kind'], string> = { meeting: 'Meeting', todo: 'To-do', event: 'Event' };
const STATUS_LABEL: Record<AgendaEvent['status'], string> = { open: 'Offen', confirmed: 'Bestätigt', done: 'Erledigt' };

export function EventSheet({ id }: { id: string }) {
  const { data, saveEvent } = useUserData();
  const { closeSheet, toast } = useUi();
  const { navigate } = useRouter();
  const ev = data.events.find((e) => e.id === id);
  if (!ev) return <Sheet title="Termin nicht gefunden"><SheetText>Dieser Termin wurde gelöscht.</SheetText></Sheet>;
  const rows: [string, string][] = [
    [ev.kind === 'todo' ? 'Fällig' : 'Datum', ev.kind === 'todo' ? `bis ${formatDayMonthYear(ev.date)}` : formatDayMonthYear(ev.date)],
  ];
  if (ev.kind !== 'todo') rows.push(['Uhrzeit', `${ev.start} – ${ev.end}`]);
  if (ev.organizer) rows.push([ev.kind === 'event' ? 'Von' : 'Mit', ev.organizer]);
  rows.push(['Ort', ev.location || (ev.locationType === 'online' ? 'Online' : 'Vor Ort')]);
  rows.push(['Erinnerung', reminderLabel(ev.reminder)]);
  if (ev.note) rows.push(['Notiz', ev.note]);

  const edit = () => {
    closeSheet();
    navigate('termin-' + ev.id);
  };

  const toggleDone = async () => {
    const ok = await saveEvent({ ...ev, status: ev.status === 'done' ? 'open' : 'done' });
    if (ok) {
      toast(ev.status === 'done' ? 'To-do wieder geöffnet.' : 'To-do erledigt.');
      closeSheet();
    }
  };

  return (
    <Sheet
      title={ev.title}
      footer={
        <>
          {ev.kind === 'todo' ? (
            <>
              <PrimaryButton onClick={toggleDone} icon={false}>
                {ev.status === 'done' ? 'Wieder öffnen' : 'Als erledigt markieren'}
              </PrimaryButton>
              <SecondaryButton onClick={edit}>Termin bearbeiten</SecondaryButton>
            </>
          ) : (
            <PrimaryButton onClick={edit}>Termin bearbeiten</PrimaryButton>
          )}
        </>
      }
    >
      <div className="flex flex-wrap gap-[6px]">
        <Tag>{KIND_LABEL[ev.kind]}</Tag>
        <Tag tone={ev.status === 'open' ? 'default' : 'glow'}>{STATUS_LABEL[ev.status]}</Tag>
        {ev.createdBy === 'user' ? <Tag tone="glow">Von dir erstellt</Tag> : null}
      </div>
      <DetailList rows={rows} />
    </Sheet>
  );
}

// ---------------------------------------------------------------------------
// Einstellungen
// ---------------------------------------------------------------------------
export function SettingsSheet() {
  const { data, updateProfile } = useUserData();
  const { signOut } = useAuth();
  const { closeSheet, toast } = useUi();
  const [busy, setBusy] = useState(false);
  const p = data.profile;
  const rows: { key: 'notifDeadlines' | 'notifEvents' | 'notifStatus'; label: string }[] = [
    { key: 'notifDeadlines', label: 'Fristen & Erinnerungen' },
    { key: 'notifEvents', label: 'Termine & Änderungen' },
    { key: 'notifStatus', label: 'Bewerbungsstatus' },
  ];
  return (
    <Sheet
      title="Einstellungen"
      footer={
        <SecondaryButton
          loading={busy}
          onClick={async () => {
            setBusy(true);
            try {
              closeSheet();
              await signOut();
              window.location.hash = '#login';
              toast('Du wurdest abgemeldet.');
            } catch {
              toast('Abmelden fehlgeschlagen. Bitte versuche es erneut.', 'error');
            } finally {
              setBusy(false);
            }
          }}
        >
          Abmelden
        </SecondaryButton>
      }
    >
      <div className="flex flex-col gap-2">
        <h3 className="text-[17px] font-semibold text-white">Benachrichtigungen</h3>
        <p className="text-[15px] text-white/85">Damit du keinen Termin und kein To-do vergisst.</p>
      </div>
      <div className="flex flex-col gap-2">
        {rows.map((r) => (
          <div key={r.key} className="flex h-[54px] items-center justify-between rounded-[16px] bg-white/6 px-[14px]">
            <span className="text-[15px] text-white">{r.label}</span>
            <Toggle label={r.label} checked={p[r.key]} onChange={(v) => updateProfile({ [r.key]: v } as Partial<Profile>, v ? `${r.label}: aktiviert` : `${r.label}: deaktiviert`)} />
          </div>
        ))}
      </div>
      <p className="text-[12.5px] leading-[18px] text-white/55">
        E-Mail-Hinweise: Nicht verbunden · Es werden keine Benachrichtigungen per E-Mail aus Abroadly übertragen.
      </p>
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
      firstName: validateRequired(form.firstName, 'deinen Vornamen'),
      lastName: validateRequired(form.lastName, 'deinen Nachnamen'),
      matrikel: validateMatrikel(form.matrikel),
    };
    setErrors(errs);
    if (Object.values(errs).some(Boolean)) return;
    setBusy(true);
    const ok = await updateProfile({ firstName: form.firstName.trim(), lastName: form.lastName.trim(), matrikel: form.matrikel.trim() }, 'Persönliche Angaben gespeichert.');
    setBusy(false);
    if (ok) closeSheet();
  };

  return (
    <Sheet title="Persönliche Angaben">
      <form onSubmit={submit} noValidate className="flex flex-col gap-4">
        <SheetText className="text-white/85">Deine Stammdaten · Pflichtangaben für die Bewerbung</SheetText>
        <Field label="Vorname" htmlFor="pa-first" error={errors.firstName}>
          <TextInput id="pa-first" autoComplete="given-name" placeholder="Vorname eingeben" value={form.firstName} invalid={!!errors.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} />
        </Field>
        <Field label="Nachname" htmlFor="pa-last" error={errors.lastName}>
          <TextInput id="pa-last" autoComplete="family-name" placeholder="Nachname eingeben" value={form.lastName} invalid={!!errors.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} />
        </Field>
        <Field label="Matrikelnummer" htmlFor="pa-mat" error={errors.matrikel}>
          <TextInput id="pa-mat" inputMode="numeric" placeholder="Matrikelnummer eingeben" value={form.matrikel} invalid={!!errors.matrikel} onChange={(e) => setForm({ ...form, matrikel: e.target.value })} />
        </Field>
        <Field label="E-Mail" htmlFor="pa-mail" hint="Die E-Mail-Adresse ist mit deinem Login verknüpft.">
          <TextInput id="pa-mail" type="email" value={p.email} readOnly disabled />
        </Field>
        <PrimaryButton type="submit" loading={busy} disabled={!dirty} icon={false}>
          Speichern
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
    if (!form.stayStart || !form.stayEnd) return setError('Bitte gib Beginn und Ende an.');
    if (form.stayEnd < form.stayStart) return setError('Das Ende muss nach dem Beginn liegen.');
    setError(null);
    setBusy(true);
    const ok = await updateProfile(form, 'Geplanter Aufenthalt gespeichert.');
    setBusy(false);
    if (ok) closeSheet();
  };

  return (
    <Sheet title="Geplanter Aufenthalt">
      <form onSubmit={submit} noValidate className="flex flex-col gap-4">
        <SheetText>Dein Wunschzeitraum</SheetText>
        <Field label="Semester" htmlFor="st-sem">
          <SelectInput id="st-sem" value={form.semester} onChange={(e) => setForm({ ...form, semester: e.target.value })}>
            {SEMESTER_OPTIONS.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </SelectInput>
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Beginn" htmlFor="st-start">
            <TextInput id="st-start" type="month" value={form.stayStart} invalid={!!error} onChange={(e) => setForm({ ...form, stayStart: e.target.value })} />
          </Field>
          <Field label="Ende" htmlFor="st-end">
            <TextInput id="st-end" type="month" value={form.stayEnd} invalid={!!error} onChange={(e) => setForm({ ...form, stayEnd: e.target.value })} />
          </Field>
        </div>
        {error ? <p role="alert" className="text-[12px] text-danger">{error}</p> : null}
        <PrimaryButton type="submit" loading={busy} disabled={!dirty} icon={false}>
          Speichern
        </PrimaryButton>
      </form>
    </Sheet>
  );
}

export function SelectionHelpSheet() {
  const { openSheet, closeSheet } = useUi();
  const items: { title: string; text: string; k: InfoKey }[] = [
    { title: 'Studienangebot & Anerkennung', text: 'Passen die Kurse zu deinem Studiengang? Kläre die Anerkennung vorab.', k: 'anerkennung' },
    { title: 'Sprache & Semesterzeiten', text: 'Prüfe Unterrichtssprache, Sprachnachweise und die genauen Vorlesungszeiten.', k: 'angebot' },
    { title: 'Kosten & Alltag', text: 'Vergleiche Lebenshaltungskosten, Wohnmöglichkeiten und Finanzierung.', k: 'kosten' },
  ];
  return (
    <Sheet
      title="Hilfe bei der Auswahl"
      closeLabel={null}
      footer={
        <PrimaryButton
          onClick={() => {
            closeSheet();
            openSheet(<InfoSheet k="kontakt" />);
          }}
        >
          Beratung anfragen
        </PrimaryButton>
      }
    >
      <SheetText>Finde ein Ziel, das fachlich und persönlich zu dir passt.</SheetText>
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
      <p className="text-[13px] leading-[18px] text-white/65">Noch unsicher? Dein International Office unterstützt dich bei der Planung.</p>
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
    const q = query.trim().toLowerCase();
    return UNIVERSITY_CATALOG.filter((u) => !q || u.name.toLowerCase().includes(q) || u.location.toLowerCase().includes(q));
  }, [query]);

  const add = async (name: string, location: string) => {
    const ok = await addFavorite({ name, location });
    if (ok) closeSheet();
  };

  return (
    <Sheet title="Hochschule hinzufügen">
      <p className="text-[14px] text-white/75">
        Noch {remaining} von {MAX_FAVORITES} Plätzen frei. Die Reihenfolge änderst du danach mit den Pfeilen.
      </p>
      {mode === 'list' ? (
        <>
          <div className="flex items-center gap-2 rounded-[14px] border border-white/18 bg-white/6 px-[14px] focus-within:border-glow/80">
            <Icon name="search" className="text-muted" />
            <input
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Studienort oder Land suchen"
              aria-label="Studienort oder Land suchen"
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
                      <span className="text-[15px] font-semibold text-white">{u.name}</span>
                      <span className="text-[12px] text-white/60">{u.location}</span>
                    </span>
                    {isTaken ? <Tag tone="glow">Favorit</Tag> : <Icon name="plus" className="text-glow" />}
                  </button>
                </li>
              );
            })}
            {!results.length ? <li className="py-3 text-center text-[13.5px] text-white/60">Kein Treffer für „{query}“.</li> : null}
          </ul>
          <button type="button" onClick={() => { setMode('custom'); setCustom({ name: query, location: '' }); }} className="cursor-pointer self-start text-[14px] font-semibold text-glow hover:underline">
            Nicht dabei? Eigene Hochschule eintragen
          </button>
        </>
      ) : (
        <form
          noValidate
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            const err = validateRequired(custom.name, 'einen Namen');
            setErrors({ name: err });
            if (!err) add(custom.name, custom.location);
          }}
        >
          <Field label="Hochschule oder Studienort *" htmlFor="uni-name" error={errors.name}>
            <TextInput id="uni-name" autoFocus value={custom.name} invalid={!!errors.name} placeholder="z. B. Universität Wien" onChange={(e) => setCustom({ ...custom, name: e.target.value })} />
          </Field>
          <Field label="Ort, Land" htmlFor="uni-loc">
            <TextInput id="uni-loc" value={custom.location} placeholder="z. B. Wien, Österreich" onChange={(e) => setCustom({ ...custom, location: e.target.value })} />
          </Field>
          <PrimaryButton type="submit" icon={false}>
            Hinzufügen
          </PrimaryButton>
          <button type="button" onClick={() => setMode('list')} className="cursor-pointer self-start text-[14px] font-semibold text-glow hover:underline">
            ← Zur Auswahlliste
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
      toast(`${DOC_META[type].title} ${existing ? 'ersetzt' : 'hochgeladen'}.`);
      onDone?.(type);
    }
  };

  return (
    <Sheet
      title={existing ? 'Dokument ersetzen' : 'Dokument hochladen'}
      closeLabel={null}
      dismissible={!busy}
      footer={
        <PrimaryButton icon={false} loading={busy} disabled={!!file && !!error} onClick={submit}>
          {file ? (existing ? 'Dokument ersetzen' : 'Dokument hochladen') : 'Datei auswählen'}
        </PrimaryButton>
      }
    >
      <SheetText>PDF · maximal 5 MB. Hochgeladen heißt nicht geprüft – die fachliche Prüfung erfolgt durch die zuständige Stelle.</SheetText>
      <div className="flex items-center gap-3">
        <IconSlot icon="file" size={40} tone="white" />
        <span className="text-[17px] font-medium text-white">{DOC_META[type].title}</span>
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
            <span className="text-[12px] text-white/60">{formatFileSize(file.size)} · zum Ändern tippen</span>
          </>
        ) : (
          <>
            <span className="text-[14px] font-medium text-white">Datei hierher ziehen und ablegen</span>
            <span className="text-[12px] text-white/60">oder tippen, um eine PDF-Datei auszuwählen</span>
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
      closeLabel="Abbrechen"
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
    { label: 'Persönliche Angaben', ok: steps[0]?.done, detail: `${p.firstName} ${p.lastName} · Matr.-Nr. ${p.matrikel}` },
    { label: 'Wunschhochschule bestätigt', ok: p.selectionConfirmed, detail: p.confirmedUniversity ?? 'Noch nicht bestätigt' },
    ...DOC_ORDER.map((t) => ({ label: DOC_META[t].title, ok: !!data.documents[t], detail: data.documents[t]?.fileName ?? 'Fehlt' })),
  ];
  const allOk = checks.every((c) => c.ok);
  return (
    <Sheet
      title="Bewerbung prüfen"
      footer={
        allOk ? null : (
          <PrimaryButton
            onClick={() => {
              closeSheet();
              navigate(p.selectionConfirmed ? 'unterlagen' : 'profil');
            }}
          >
            Fehlende Angaben ergänzen
          </PrimaryButton>
        )
      }
    >
      <SheetText>{INFO_TEXTS.bewerbung.body[0]}</SheetText>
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
            ? 'Alles vollständig. Reiche deine Unterlagen jetzt bei der zuständigen Stelle ein – hochgeladen heißt nicht geprüft.'
            : 'Hochgeladen heißt nicht geprüft. Reiche deine Unterlagen zusätzlich bei der zuständigen Stelle ein.'}
        </p>
      </div>
    </Sheet>
  );
}

// ---------------------------------------------------------------------------
// Vorlagen
// ---------------------------------------------------------------------------
export async function downloadTemplate(t: TemplateDef) {
  if (!t.csv || !t.fileName) return 'failed' as const;
  return saveFile(t.fileName, new Blob(['\uFEFF' + t.csv], { type: 'text/csv;charset=utf-8' }));
}

export function TemplateSheet({ id }: { id: TemplateDef['id'] }) {
  const t = TEMPLATES.find((x) => x.id === id)!;
  const { toast } = useUi();
  return (
    <Sheet
      title={`Vorlage ${t.title}`}
      footer={
        t.csv ? (
          <PrimaryButton
            icon={false}
            onClick={async () => {
              const r = await downloadTemplate(t);
              if (r === 'saved') toast(`${t.fileName} wird heruntergeladen.`);
              else if (r === 'failed') toast('Der Download ist in dieser Ansicht nicht möglich.', 'error');
            }}
          >
            <span className="inline-flex items-center gap-2">
              <Icon name="download" /> Vorlage herunterladen
            </span>
          </PrimaryButton>
        ) : null
      }
    >
      <SheetText>{t.description}</SheetText>
      {t.fileName ? <p className="text-[12.5px] text-white/55">Format: CSV-Tabelle · {t.fileName}</p> : <Tag>Folgt</Tag>}
    </Sheet>
  );
}
