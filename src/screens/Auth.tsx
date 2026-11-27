import { useState, type ChangeEvent, type FormEvent, type ReactNode } from 'react';
import { Icon, PlaneGlyph, type IconName } from '../components/Icon';
import { Orb } from '../components/Layout';
import { Checkbox, Field, Hero, PasswordInput, PrimaryButton, TextInput } from '../components/ui';
import { supabaseConfigured } from '../lib/backend';
import { persistentStorageAvailable } from '../lib/backend/local';
import { BackendError } from '../lib/backend/types';
import { useRouter } from '../lib/router';
import { passwordChecks, validateEmail, validateMatrikel, validatePassword, validateRequired } from '../lib/validation';
import { InfoSheet } from '../sheets/Sheets';
import { useAuth } from '../state/auth';
import { useUi } from '../state/ui';

function errorText(e: unknown) {
  return e instanceof BackendError ? e.message : 'Das hat leider nicht geklappt. Bitte versuche es erneut.';
}

export function Brand() {
  return (
    <div className="flex items-center gap-3">
      <span className="flex size-[44px] items-center justify-center rounded-[22px] bg-gradient-to-r from-mint to-mint-strong text-ink">
        <PlaneGlyph size={22} />
      </span>
      <span className="flex flex-col gap-px">
        <span className="text-[15px] font-medium tracking-[0.9px] text-white">ABROADLY</span>
        <span className="text-[11.5px] text-white/60">Your Semester Abroad, Simplified</span>
      </span>
    </div>
  );
}

function AuthLayout({ children }: { children: ReactNode }) {
  const { openSheet } = useUi();
  return (
    <div className="relative isolate flex min-h-dvh flex-col overflow-x-clip">
      <main className="relative z-10 mx-auto flex w-full max-w-[440px] flex-1 flex-col gap-5 px-6 pb-[150px] pt-[max(28px,calc(env(safe-area-inset-top)+20px))] md:max-w-[480px] md:pt-12">
        <Brand />
        {children}
        <footer className="mt-auto flex flex-col items-center gap-1 pt-2">
          <p className="text-center text-[11.5px] text-white/45">Auslandssemester &amp; Studienstart · Abroadly</p>
          <div className="flex gap-[14px] text-[12px] font-medium text-glow">
            <button type="button" className="cursor-pointer hover:underline" onClick={() => openSheet(<InfoSheet k="datenschutz" />)}>
              Datenschutz
            </button>
            <button type="button" className="cursor-pointer hover:underline" onClick={() => openSheet(<InfoSheet k="impressum" />)}>
              Impressum
            </button>
          </div>
        </footer>
      </main>
      <Orb />
    </div>
  );
}

function FormError({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <div role="alert" className="flex items-start gap-2 rounded-[14px] border border-danger/50 bg-danger/10 px-3 py-[10px] text-[13px] leading-[18px] text-white">
      <Icon name="alert" size={18} className="mt-[1px] shrink-0 text-danger" />
      <span>{message}</span>
    </div>
  );
}

function DemoNotice() {
  if (supabaseConfigured) return null;
  if (!persistentStorageAvailable)
    return (
      <div role="alert" className="flex gap-[10px] rounded-[16px] border border-danger/50 bg-danger/10 p-3">
        <Icon name="alert" size={18} className="mt-[1px] shrink-0 text-danger" />
        <p className="text-[12.5px] leading-[18px] text-white/80">
          Dein Browser blockiert in dieser Ansicht das Speichern. Deine Eingaben gehen beim Schließen verloren. Öffne die App am besten direkt im Browser.
        </p>
      </div>
    );
  return null;
}

// ---------------------------------------------------------------------------
export function LoginScreen() {
  const { signIn, backend } = useAuth();
  const { navigate } = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(false);
  const [errors, setErrors] = useState<{ email?: string | null; password?: string | null }>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const errs = { email: validateEmail(email), password: password ? null : 'Bitte gib dein Passwort ein.' };
    setErrors(errs);
    setFormError(null);
    if (errs.email || errs.password) return;
    setBusy(true);
    try {
      await signIn(email, password, remember);
      navigate('intro', { replace: true });
    } catch (err) {
      setFormError(errorText(err));
    } finally {
      setBusy(false);
    }
  };

  const features: { icon: IconName; label: string }[] = [
    { icon: 'user', label: 'Profil & Favoriten bearbeiten' },
    { icon: 'file', label: 'Dokumente & Unterlagen' },
    { icon: 'flag', label: 'Bewerbungsfortschritt' },
  ];

  return (
    <AuthLayout>
      <Hero eyebrow="Dein Abroadly-Profil" title="Willkommen zurück bei Abroadly" subtitle="Melde dich an, um dein Profil, deine Unterlagen und deinen Zeitstrahl fortzusetzen." size={34} />
      <form onSubmit={submit} noValidate className="glass flex flex-col gap-4 rounded-[24px] p-[18px]">
        <FormError message={formError} />
        <Field label="E-Mail-Adresse" htmlFor="login-email" error={errors.email}>
          <TextInput id="login-email" type="email" autoComplete="email" inputMode="email" placeholder="Deine E-Mail-Adresse" value={email} invalid={!!errors.email} onChange={(e) => setEmail(e.target.value)} />
        </Field>
        <Field label="Passwort" htmlFor="login-pw" error={errors.password}>
          <PasswordInput id="login-pw" autoComplete="current-password" placeholder="Dein Passwort" value={password} invalid={!!errors.password} onChange={(e) => setPassword(e.target.value)} />
        </Field>
        <div className="flex items-center gap-2">
          <div className="flex-1">
            <Checkbox checked={remember} onChange={setRemember} label="Angemeldet bleiben" />
          </div>
          <button type="button" onClick={() => navigate('passwort-vergessen')} className="cursor-pointer text-[13.5px] font-semibold text-glow hover:underline">
            Passwort vergessen?
          </button>
        </div>
        <PrimaryButton type="submit" loading={busy || !backend}>
          Anmelden
        </PrimaryButton>
      </form>
      <p className="flex items-center justify-center gap-[6px] text-[14px]">
        <span className="text-white/70">Noch kein Konto?</span>
        <button type="button" onClick={() => navigate('registrieren')} className="cursor-pointer font-semibold text-glow hover:underline">
          Registrieren
        </button>
      </p>
      <div className="flex flex-col gap-3 rounded-[22px] border border-white/12 bg-white/5 p-4 backdrop-blur-[12px]">
        {features.map((f) => (
          <div key={f.label} className="flex items-center gap-3">
            <span className="flex size-[34px] items-center justify-center rounded-full border border-white/16 bg-white/10 text-glow">
              <Icon name={f.icon} size={17} />
            </span>
            <span className="text-[14.5px] font-medium text-white">{f.label}</span>
          </div>
        ))}
      </div>
      <div className="flex gap-[10px] rounded-[16px] bg-glow/7 p-3">
        <Icon name="info" size={18} className="mt-[1px] text-glow-soft" />
        <p className="text-[12.5px] leading-[18px] text-white/70">Auf einem gemeinsam genutzten Gerät? Lass „Angemeldet bleiben“ deaktiviert und melde dich nach der Nutzung bei Abroadly ab.</p>
      </div>
      <DemoNotice />
    </AuthLayout>
  );
}

// ---------------------------------------------------------------------------
export function RegisterScreen() {
  const { signUp, backend } = useAuth();
  const { navigate } = useRouter();
  const { toast } = useUi();
  const [f, setF] = useState({ firstName: '', lastName: '', matrikel: '', email: '', password: '', password2: '' });
  const [errors, setErrors] = useState<Record<string, string | null>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const set = (k: keyof typeof f) => (e: ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string | null> = {
      firstName: validateRequired(f.firstName, 'deinen Vornamen'),
      lastName: validateRequired(f.lastName, 'deinen Nachnamen'),
      matrikel: validateMatrikel(f.matrikel),
      email: validateEmail(f.email),
      password: validatePassword(f.password),
      password2: !f.password2 ? 'Bitte bestätige dein Passwort.' : f.password2 !== f.password ? 'Die Passwörter stimmen nicht überein.' : null,
    };
    setErrors(errs);
    setFormError(null);
    if (Object.values(errs).some(Boolean)) {
      const first = Object.keys(errs).find((k) => errs[k]);
      document.getElementById('reg-' + first)?.focus();
      return;
    }
    setBusy(true);
    try {
      const res = await signUp({ email: f.email, password: f.password, firstName: f.firstName, lastName: f.lastName, matrikel: f.matrikel }, true);
      if (res.needsConfirmation) setSentTo(f.email.trim());
      else {
        toast('Dein Abroadly-Konto wurde erstellt.');
        navigate('intro', { replace: true });
      }
    } catch (err) {
      setFormError(errorText(err));
    } finally {
      setBusy(false);
    }
  };

  if (sentTo) {
    return (
      <AuthLayout>
        <Hero eyebrow="Neu bei Abroadly" title="Bitte bestätige deine E-Mail-Adresse" subtitle={`Wir haben einen Bestätigungslink an ${sentTo} gesendet. Öffne ihn, um dein Konto zu aktivieren – danach kannst du dich anmelden.`} size={34} />
        <PrimaryButton onClick={() => navigate('login', { replace: true })}>Zum Login</PrimaryButton>
      </AuthLayout>
    );
  }

  const checks = passwordChecks(f.password);
  return (
    <AuthLayout>
      <Hero eyebrow="Neu bei Abroadly" title="Abroadly-Konto erstellen" subtitle="Registriere dich und verwalte Auslandssemester und Studienstart in einem Konto." size={34} />
      <p className="text-[12px] text-white/65">Alle mit * markierten Felder sind Pflichtfelder.</p>
      <form onSubmit={submit} noValidate className="glass flex flex-col gap-4 rounded-[24px] p-[18px]">
        <FormError message={formError} />
        <div className="grid grid-cols-2 gap-3">
          <Field label="Vorname *" htmlFor="reg-firstName" error={errors.firstName}>
            <TextInput id="reg-firstName" autoComplete="given-name" placeholder="Dein Vorname" value={f.firstName} invalid={!!errors.firstName} onChange={set('firstName')} />
          </Field>
          <Field label="Nachname *" htmlFor="reg-lastName" error={errors.lastName}>
            <TextInput id="reg-lastName" autoComplete="family-name" placeholder="Dein Nachname" value={f.lastName} invalid={!!errors.lastName} onChange={set('lastName')} />
          </Field>
        </div>
        <Field label="Matrikelnummer *" htmlFor="reg-matrikel" error={errors.matrikel}>
          <TextInput id="reg-matrikel" inputMode="numeric" placeholder="Deine Matrikelnummer" value={f.matrikel} invalid={!!errors.matrikel} onChange={set('matrikel')} />
        </Field>
        <Field label="E-Mail-Adresse *" htmlFor="reg-email" error={errors.email} hint="Verwende eine E-Mail-Adresse, auf die du regelmäßig zugreifen kannst.">
          <TextInput id="reg-email" type="email" autoComplete="email" inputMode="email" placeholder="Deine E-Mail-Adresse" value={f.email} invalid={!!errors.email} onChange={set('email')} />
        </Field>
        <Field label="Passwort *" htmlFor="reg-password" error={errors.password} hint="Mindestens 12 Zeichen, mit Groß- und Kleinbuchstaben sowie mindestens einer Zahl.">
          <PasswordInput id="reg-password" autoComplete="new-password" placeholder="Passwort festlegen" value={f.password} invalid={!!errors.password} onChange={set('password')} />
        </Field>
        {f.password ? (
          <ul className="-mt-2 flex flex-wrap gap-x-3 gap-y-1" aria-label="Passwort-Anforderungen">
            {checks.map((c) => (
              <li key={c.label} className={`flex items-center gap-1 text-[11.5px] ${c.ok ? 'text-glow' : 'text-white/50'}`}>
                <Icon name={c.ok ? 'check' : 'x'} size={c.ok ? 9 : 11} />
                {c.label}
              </li>
            ))}
          </ul>
        ) : null}
        <Field label="Passwort bestätigen *" htmlFor="reg-password2" error={errors.password2}>
          <PasswordInput id="reg-password2" autoComplete="new-password" placeholder="Passwort erneut eingeben" value={f.password2} invalid={!!errors.password2} onChange={set('password2')} />
        </Field>
        <p className="text-[12px] leading-[16px] text-white/55">Deine Angaben werden für dein Konto und das Bewerbungsverfahren verarbeitet. Informationen zu Verarbeitung und Rechten findest du in den Datenschutzhinweisen.</p>
        <PrimaryButton type="submit" loading={busy || !backend}>
          Konto erstellen
        </PrimaryButton>
      </form>
      <BackToLogin />
      <DemoNotice />
    </AuthLayout>
  );
}

function BackToLogin() {
  const { navigate } = useRouter();
  return (
    <button type="button" onClick={() => navigate('login')} className="flex cursor-pointer items-center justify-center gap-2 self-center text-[14px] font-semibold text-glow hover:underline">
      <Icon name="arrow-left" size={16} /> Zurück zum Login
    </button>
  );
}

// ---------------------------------------------------------------------------
export function ResetPasswordScreen() {
  const { requestPasswordReset, backend } = useAuth();
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const err = validateEmail(email);
    setError(err);
    setFormError(null);
    if (err) return;
    if (backend?.mode === 'local') {
      setFormError('Diese Demo speichert Konten nur in deinem Browser und kann keine E-Mails versenden. Für Passwort-Reset per E-Mail musst du Supabase auf Netlify verbinden.');
      return;
    }
    setBusy(true);
    try {
      await requestPasswordReset(email);
      setSent(true);
    } catch (e2) {
      setFormError(errorText(e2));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout>
      <Hero eyebrow="Dein Abroadly-Profil" title="Passwort zurücksetzen" subtitle="Gib die E-Mail-Adresse deines Abroadly-Kontos ein. Du kannst einen Link anfordern, um ein neues Passwort festzulegen." size={34} />
      {backend?.mode === 'local' && (
        <div role="alert" className="flex gap-[10px] rounded-[16px] border border-danger/50 bg-danger/10 p-3">
          <Icon name="alert" size={18} className="mt-[1px] shrink-0 text-danger" />
          <p className="text-[12.5px] leading-[18px] text-white/80">
            Demo-Modus aktiv: Konten liegen nur in diesem Browser. E-Mails können hier nicht versendet werden. Richte Supabase und den E-Mail-Versand ein, um Passwörter zurückzusetzen.
          </p>
        </div>
      )}
      <form onSubmit={submit} noValidate className="glass flex flex-col gap-4 rounded-[24px] p-[18px]">
        <FormError message={formError} />
        <Field label="E-Mail-Adresse" htmlFor="reset-email" error={error} hint="Verwende die E-Mail-Adresse, mit der du dein Abroadly-Konto erstellt hast.">
          <TextInput id="reset-email" type="email" autoComplete="email" inputMode="email" placeholder="Deine Abroadly-E-Mail" value={email} invalid={!!error} onChange={(e) => setEmail(e.target.value)} />
        </Field>
        <PrimaryButton type="submit" loading={busy || !backend} disabled={backend?.mode === 'local'}>
          {sent ? 'Link erneut anfordern' : 'Link anfordern'}
        </PrimaryButton>
      </form>
      <div className={`flex gap-3 rounded-[20px] border-[1.5px] p-4 ${sent ? 'border-glow/80 bg-glow/12 shadow-[0_0_16px_rgba(94,226,168,0.25)]' : 'border-glow/55 bg-glow/8'}`} role={sent ? 'status' : undefined}>
        <span className="flex size-[34px] shrink-0 items-center justify-center rounded-full border border-white/16 bg-white/12 text-glow">
          <Icon name={sent ? 'check' : 'mail'} size={sent ? 13 : 17} />
        </span>
        <div className="flex flex-col gap-1">
          <p className="text-[15.5px] font-semibold text-white">{sent ? 'Anfrage gesendet' : 'So geht es bei Abroadly weiter'}</p>
          <p className="text-[13px] leading-[19px] text-white/78">
            {backend?.mode === 'local'
              ? 'Diese Testversion versendet keine E-Mails. Echte Passwort-Reset-Links sind erst nach Aktivierung von Supabase und eines E-Mail-Versanddienstes möglich.'
              : 'Wenn zu dieser Adresse ein Abroadly-Konto besteht, kann Supabase eine E-Mail mit den nächsten Schritten verschicken. Prüfe auch deinen Spam-Ordner. Eine erfolgreiche Anfrage bestätigt noch nicht die Zustellung.'}
          </p>
        </div>
      </div>
      <p className="text-[12.5px] leading-[18px] text-white/60">Wähle ein neues Passwort, das du nicht für andere Konten verwendest.</p>
      <BackToLogin />
    </AuthLayout>
  );
}

// ---------------------------------------------------------------------------
export function NewPasswordScreen() {
  const { updatePassword, status } = useAuth();
  const { navigate } = useRouter();
  const { toast } = useUi();
  const [pw, setPw] = useState('');
  const [pw2, setPw2] = useState('');
  const [errors, setErrors] = useState<{ pw?: string | null; pw2?: string | null }>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const errs = { pw: validatePassword(pw), pw2: pw2 !== pw ? 'Die Passwörter stimmen nicht überein.' : null };
    setErrors(errs);
    if (errs.pw || errs.pw2) return;
    setBusy(true);
    try {
      await updatePassword(pw);
      toast('Dein Passwort wurde geändert.');
      navigate('start', { replace: true });
    } catch (err) {
      setFormError(errorText(err));
    } finally {
      setBusy(false);
    }
  };

  if (status !== 'signedIn') {
    return (
      <AuthLayout>
        <Hero eyebrow="Dein Abroadly-Profil" title="Link abgelaufen" subtitle="Der Link zum Zurücksetzen ist ungültig oder abgelaufen. Fordere einen neuen Link an." size={34} />
        <PrimaryButton onClick={() => navigate('passwort-vergessen', { replace: true })}>Neuen Link anfordern</PrimaryButton>
        <BackToLogin />
      </AuthLayout>
    );
  }

  return (
    <AuthLayout>
      <Hero eyebrow="Dein Abroadly-Profil" title="Neues Passwort festlegen" subtitle="Wähle ein neues Passwort, das du nicht für andere Konten verwendest." size={34} />
      <form onSubmit={submit} noValidate className="glass flex flex-col gap-4 rounded-[24px] p-[18px]">
        <FormError message={formError} />
        <Field label="Neues Passwort *" htmlFor="np-1" error={errors.pw} hint="Mindestens 12 Zeichen, mit Groß- und Kleinbuchstaben sowie mindestens einer Zahl.">
          <PasswordInput id="np-1" autoComplete="new-password" placeholder="Passwort festlegen" value={pw} invalid={!!errors.pw} onChange={(e) => setPw(e.target.value)} />
        </Field>
        <Field label="Passwort bestätigen *" htmlFor="np-2" error={errors.pw2}>
          <PasswordInput id="np-2" autoComplete="new-password" placeholder="Passwort erneut eingeben" value={pw2} invalid={!!errors.pw2} onChange={(e) => setPw2(e.target.value)} />
        </Field>
        <PrimaryButton type="submit" loading={busy}>
          Passwort speichern
        </PrimaryButton>
      </form>
    </AuthLayout>
  );
}
