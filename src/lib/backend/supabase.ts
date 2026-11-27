/**
 * Supabase-Backend: Authentifizierung (Supabase Auth, Passwörter serverseitig mit bcrypt gehasht),
 * Datenbank (Postgres mit Row Level Security) und Dateispeicher (Storage-Bucket „documents“).
 * Schema: supabase/schema.sql
 */
import { createClient, type SupabaseClient, type User } from '@supabase/supabase-js';
import { tr } from '../../i18n';
import type { AgendaEvent, DocRecord, DocType, Favorite, Profile, SessionUser, UserData } from '../types';
import { BackendError, emptyProfile, type AuthEvent, type Backend, type SignUpInput } from './types';

const REMEMBER_KEY = 'abroadly.remember';

/** Speichert die Sitzung je nach „Angemeldet bleiben“ dauerhaft (localStorage) oder nur für diesen Tab (sessionStorage). */
const rememberAwareStorage = {
  getItem(key: string) {
    try {
      return window.localStorage.getItem(key) ?? window.sessionStorage.getItem(key);
    } catch {
      return null;
    }
  },
  setItem(key: string, value: string) {
    try {
      const remember = window.localStorage.getItem(REMEMBER_KEY) !== '0';
      (remember ? window.localStorage : window.sessionStorage).setItem(key, value);
      (remember ? window.sessionStorage : window.localStorage).removeItem(key);
    } catch {
      /* Speicher nicht verfügbar */
    }
  },
  removeItem(key: string) {
    try {
      window.localStorage.removeItem(key);
      window.sessionStorage.removeItem(key);
    } catch {
      /* ignore */
    }
  },
};

function setRemember(remember: boolean) {
  try {
    window.localStorage.setItem(REMEMBER_KEY, remember ? '1' : '0');
  } catch {
    /* ignore */
  }
}

const toSession = (u: User | null | undefined): SessionUser | null => (u ? { id: u.id, email: u.email ?? '' } : null);

function translateAuthError(message: string): string {
  const m = message.toLowerCase();
  if (m.includes('invalid login credentials')) return tr('E-Mail-Adresse oder Passwort ist nicht korrekt.');
  if (m.includes('email not confirmed')) return tr('Bitte bestätige zuerst deine E-Mail-Adresse über den Link in deinem Postfach.');
  if (m.includes('already registered') || m.includes('already been registered')) return tr('Zu dieser E-Mail-Adresse besteht bereits ein Konto. Melde dich an oder setze dein Passwort zurück.');
  if (m.includes('password')) return tr('Das Passwort erfüllt die Anforderungen nicht (mind. 12 Zeichen, Groß- und Kleinbuchstaben, eine Zahl).');
  if (m.includes('rate limit') || m.includes('too many')) return tr('Zu viele Versuche. Bitte warte einen Moment und versuche es erneut.');
  if (m.includes('fetch') || m.includes('network')) return tr('Keine Verbindung zum Server. Bitte prüfe deine Internetverbindung.');
  return tr('Das hat leider nicht geklappt. Bitte versuche es erneut.');
}

function fail(error: { message: string } | null, fallback?: string): void {
  if (error) throw new BackendError(fallback ?? translateAuthError(error.message));
}

// ---------- Mapping DB <-> App ----------
type ProfileRow = {
  first_name: string | null;
  last_name: string | null;
  matrikel: string | null;
  email: string | null;
  semester: string | null;
  stay_start: string | null;
  stay_end: string | null;
  selection_confirmed: boolean | null;
  confirmed_university: string | null;
  confirmed_at: string | null;
  notif_deadlines: boolean | null;
  notif_events: boolean | null;
  notif_status: boolean | null;
  housing_checklist: string[] | null;
};

const PROFILE_MAP: Record<keyof Profile, keyof ProfileRow> = {
  firstName: 'first_name',
  lastName: 'last_name',
  matrikel: 'matrikel',
  email: 'email',
  semester: 'semester',
  stayStart: 'stay_start',
  stayEnd: 'stay_end',
  selectionConfirmed: 'selection_confirmed',
  confirmedUniversity: 'confirmed_university',
  confirmedAt: 'confirmed_at',
  notifDeadlines: 'notif_deadlines',
  notifEvents: 'notif_events',
  notifStatus: 'notif_status',
  housingChecklist: 'housing_checklist',
};

function rowToProfile(row: Partial<ProfileRow> | null, email: string): Profile {
  const base = emptyProfile(email);
  if (!row) return base;
  const out = { ...base } as Record<string, unknown>;
  (Object.keys(PROFILE_MAP) as (keyof Profile)[]).forEach((k) => {
    const v = row[PROFILE_MAP[k]];
    if (v !== null && v !== undefined) out[k] = v;
  });
  return out as unknown as Profile;
}

function profileToRow(patch: Partial<Profile>): Partial<ProfileRow> {
  const out: Record<string, unknown> = {};
  (Object.keys(patch) as (keyof Profile)[]).forEach((k) => {
    out[PROFILE_MAP[k]] = patch[k];
  });
  return out as Partial<ProfileRow>;
}

type EventRow = {
  id: string;
  user_id: string;
  kind: AgendaEvent['kind'];
  title: string;
  step: number;
  date: string;
  start_time: string;
  end_time: string;
  timezone: string;
  location_type: AgendaEvent['locationType'];
  location: string;
  note: string;
  reminder: AgendaEvent['reminder'];
  email_reminder: boolean;
  organizer: string;
  status: AgendaEvent['status'];
  created_by: AgendaEvent['createdBy'];
  created_at: string;
};

const eventToRow = (userId: string, e: AgendaEvent): EventRow => ({
  id: e.id,
  user_id: userId,
  kind: e.kind,
  title: e.title,
  step: e.step,
  date: e.date,
  start_time: e.start,
  end_time: e.end,
  timezone: e.timezone,
  location_type: e.locationType,
  location: e.location,
  note: e.note,
  reminder: e.reminder,
  email_reminder: e.emailReminder,
  organizer: e.organizer,
  status: e.status,
  created_by: e.createdBy,
  created_at: e.createdAt,
});

const rowToEvent = (r: EventRow): AgendaEvent => ({
  id: r.id,
  kind: r.kind,
  title: r.title,
  step: r.step,
  date: r.date,
  start: (r.start_time ?? '').slice(0, 5),
  end: (r.end_time ?? '').slice(0, 5),
  timezone: r.timezone,
  locationType: r.location_type,
  location: r.location ?? '',
  note: r.note ?? '',
  reminder: r.reminder,
  emailReminder: r.email_reminder,
  organizer: r.organizer ?? '',
  status: r.status,
  createdBy: r.created_by,
  createdAt: r.created_at,
});

type DocRow = { doc_type: DocType; file_name: string; file_size: number; storage_path: string; uploaded_at: string };

const BUCKET = 'documents';

export class SupabaseBackend implements Backend {
  readonly mode = 'supabase' as const;
  private client: SupabaseClient;

  constructor(url: string, anonKey: string) {
    this.client = createClient(url, anonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        flowType: 'pkce',
        storage: rememberAwareStorage,
        storageKey: 'abroadly.auth',
      },
    });
  }

  async getSession() {
    const { data } = await this.client.auth.getSession();
    return toSession(data.session?.user);
  }

  onAuthChange(cb: (event: AuthEvent, user: SessionUser | null) => void) {
    const { data } = this.client.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_IN' || event === 'SIGNED_OUT' || event === 'PASSWORD_RECOVERY' || event === 'USER_UPDATED') {
        cb(event, toSession(session?.user));
      }
    });
    return () => data.subscription.unsubscribe();
  }

  private redirectUrl() {
    return window.location.origin + window.location.pathname;
  }

  async signUp(input: SignUpInput, remember: boolean) {
    setRemember(remember);
    const { data, error } = await this.client.auth.signUp({
      email: input.email.trim(),
      password: input.password,
      options: {
        emailRedirectTo: this.redirectUrl(),
        data: { first_name: input.firstName.trim(), last_name: input.lastName.trim(), matrikel: input.matrikel.trim() },
      },
    });
    fail(error);
    // Supabase liefert bei bereits registrierter Adresse (mit aktiver Bestätigung) einen Nutzer ohne Identitäten zurück.
    if (data.user && data.user.identities && data.user.identities.length === 0) {
      throw new BackendError(tr('Zu dieser E-Mail-Adresse besteht bereits ein Konto. Melde dich an oder setze dein Passwort zurück.'));
    }
    return { user: toSession(data.session?.user), needsConfirmation: !data.session };
  }

  async signIn(email: string, password: string, remember: boolean) {
    setRemember(remember);
    const { data, error } = await this.client.auth.signInWithPassword({ email: email.trim(), password });
    fail(error);
    const user = toSession(data.user);
    if (!user) throw new BackendError(tr('Anmeldung fehlgeschlagen.'));
    return user;
  }

  async signOut() {
    const { error } = await this.client.auth.signOut();
    fail(error, tr('Abmelden fehlgeschlagen. Bitte versuche es erneut.'));
  }

  async requestPasswordReset(email: string) {
    // PKCE übermittelt den Code als Query-Parameter. Der Marker zeigt der App,
    // dass nach dem Rücksprung die Seite zum Festlegen eines neuen Passworts nötig ist.
    const redirect = new URL(this.redirectUrl());
    redirect.searchParams.set('reset', '1');
    const { error } = await this.client.auth.resetPasswordForEmail(email.trim(), { redirectTo: redirect.toString() });
    fail(error);
  }

  async updatePassword(newPassword: string) {
    const { error } = await this.client.auth.updateUser({ password: newPassword });
    fail(error);
  }

  /** Prüft das Passwort der angemeldeten Person über einen erneuten Login. */
  private async verify(password: string) {
    const { data } = await this.client.auth.getUser();
    const email = data.user?.email;
    if (!email) throw new BackendError(tr('Deine Sitzung ist abgelaufen. Bitte melde dich erneut an.'));
    const { error } = await this.client.auth.signInWithPassword({ email, password });
    if (error) {
      const m = error.message.toLowerCase();
      if (m.includes('invalid login credentials')) throw new BackendError(tr('Das aktuelle Passwort ist nicht korrekt.'), 'invalid_credentials');
      fail(error);
    }
    return data.user!;
  }

  async changePassword(currentPassword: string, newPassword: string) {
    await this.verify(currentPassword);
    await this.updatePassword(newPassword);
  }

  async deleteAccount(password: string) {
    const user = await this.verify(password);
    // 1. Dateien im Storage entfernen (direktes Löschen über SQL ist in Supabase gesperrt)
    const paths = new Set<string>();
    const docs = await this.client.from('documents').select('storage_path').eq('user_id', user.id);
    ((docs.data ?? []) as { storage_path: string }[]).forEach((d) => paths.add(d.storage_path));
    for (const type of ['cv', 'grades', 'la', 'lang']) {
      const list = await this.client.storage.from(BUCKET).list(`${user.id}/${type}`, { limit: 100 });
      (list.data ?? []).forEach((f) => paths.add(`${user.id}/${type}/${f.name}`));
    }
    if (paths.size) {
      const { error } = await this.client.storage.from(BUCKET).remove([...paths]);
      fail(error, tr('Deine Dateien konnten nicht gelöscht werden. Bitte versuche es erneut.'));
    }
    // 2. Konto löschen – Profil, Favoriten, Dokument-Einträge und Termine folgen per ON DELETE CASCADE
    const { error } = await this.client.rpc('delete_own_account');
    if (error) {
      throw new BackendError(
        error.message.toLowerCase().includes('function')
          ? tr('Das Löschen ist auf dem Server noch nicht eingerichtet. Bitte führe das aktuelle supabase/schema.sql aus.')
          : tr('Dein Konto konnte nicht gelöscht werden. Bitte versuche es erneut.'),
      );
    }
    // 3. Lokale Sitzung beenden (das Konto existiert serverseitig nicht mehr)
    await this.client.auth.signOut({ scope: 'local' }).catch(() => undefined);
  }

  async loadUserData(user: SessionUser): Promise<UserData> {
    const [p, f, d, e] = await Promise.all([
      this.client.from('profiles').select('*').eq('id', user.id).maybeSingle(),
      this.client.from('favorites').select('id,name,location,position').eq('user_id', user.id).order('position'),
      this.client.from('documents').select('doc_type,file_name,file_size,storage_path,uploaded_at').eq('user_id', user.id),
      this.client.from('events').select('*').eq('user_id', user.id).order('date'),
    ]);
    const err = p.error || f.error || d.error || e.error;
    if (err) throw new BackendError(tr('Deine Daten konnten nicht geladen werden. Bitte lade die Seite neu.'));

    let profileRow = p.data as Partial<ProfileRow> | null;
    if (!profileRow) {
      // Fallback, falls der Datenbank-Trigger nicht eingerichtet ist
      const meta = (await this.client.auth.getUser()).data.user?.user_metadata ?? {};
      const row = { id: user.id, email: user.email, first_name: meta.first_name ?? '', last_name: meta.last_name ?? '', matrikel: meta.matrikel ?? '' };
      const ins = await this.client.from('profiles').upsert(row).select('*').maybeSingle();
      profileRow = (ins.data as Partial<ProfileRow>) ?? row;
    }

    const documents: UserData['documents'] = {};
    ((d.data ?? []) as DocRow[]).forEach((r) => {
      documents[r.doc_type] = { type: r.doc_type, fileName: r.file_name, size: r.file_size, path: r.storage_path, uploadedAt: r.uploaded_at };
    });

    return {
      profile: rowToProfile(profileRow, user.email),
      favorites: ((f.data ?? []) as { id: string; name: string; location: string }[]).map((r) => ({ id: r.id, name: r.name, location: r.location ?? '' })),
      documents,
      events: ((e.data ?? []) as EventRow[]).map(rowToEvent),
    };
  }

  async saveProfile(userId: string, patch: Partial<Profile>) {
    const { error } = await this.client.from('profiles').update({ ...profileToRow(patch), updated_at: new Date().toISOString() }).eq('id', userId);
    fail(error, tr('Deine Änderungen konnten nicht gespeichert werden.'));
  }

  async saveFavorites(userId: string, favorites: Favorite[]) {
    const rows = favorites.map((fav, i) => ({ id: fav.id, user_id: userId, name: fav.name, location: fav.location, position: i }));
    if (rows.length) {
      const { error } = await this.client.from('favorites').upsert(rows);
      fail(error, tr('Deine Favoriten konnten nicht gespeichert werden.'));
    }
    let del = this.client.from('favorites').delete().eq('user_id', userId);
    if (rows.length) del = del.not('id', 'in', `(${rows.map((r) => r.id).join(',')})`);
    const { error } = await del;
    fail(error, tr('Deine Favoriten konnten nicht gespeichert werden.'));
  }

  async upsertEvent(userId: string, event: AgendaEvent) {
    const { error } = await this.client.from('events').upsert(eventToRow(userId, event));
    fail(error, tr('Der Termin konnte nicht gespeichert werden.'));
  }

  async deleteEvent(userId: string, eventId: string) {
    const { error } = await this.client.from('events').delete().eq('id', eventId).eq('user_id', userId);
    fail(error, tr('Der Termin konnte nicht gelöscht werden.'));
  }

  async uploadDocument(userId: string, type: DocType, file: File, previous?: DocRecord) {
    const safeName = file.name.normalize('NFKD').replace(/[^\w.-]+/g, '_');
    const path = `${userId}/${type}/${Date.now()}-${safeName}`;
    const up = await this.client.storage.from(BUCKET).upload(path, file, { contentType: file.type || 'application/pdf', upsert: false });
    fail(up.error, tr('Die Datei konnte nicht hochgeladen werden.'));
    const record: DocRecord = { type, fileName: file.name, size: file.size, path, uploadedAt: new Date().toISOString() };
    const { error } = await this.client.from('documents').upsert(
      { user_id: userId, doc_type: type, file_name: record.fileName, file_size: record.size, storage_path: path, uploaded_at: record.uploadedAt },
      { onConflict: 'user_id,doc_type' },
    );
    if (error) {
      await this.client.storage.from(BUCKET).remove([path]);
      fail(error, tr('Die Datei konnte nicht gespeichert werden.'));
    }
    if (previous && previous.path !== path) await this.client.storage.from(BUCKET).remove([previous.path]);
    return record;
  }

  async removeDocument(userId: string, record: DocRecord) {
    const { error } = await this.client.from('documents').delete().eq('user_id', userId).eq('doc_type', record.type);
    fail(error, tr('Das Dokument konnte nicht entfernt werden.'));
    await this.client.storage.from(BUCKET).remove([record.path]);
  }

  async getDocumentUrl(_userId: string, record: DocRecord) {
    const { data, error } = await this.client.storage.from(BUCKET).createSignedUrl(record.path, 120);
    fail(error, tr('Die Datei konnte nicht geöffnet werden.'));
    return data!.signedUrl;
  }
}
