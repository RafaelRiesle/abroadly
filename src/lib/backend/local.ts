/**
 * Lokales Backend (Demo-Modus, wenn keine Supabase-Zugangsdaten gesetzt sind).
 * - Konten: Passwörter werden mit PBKDF2-SHA-256 (210.000 Iterationen, zufälliges Salt) gehasht – nie im Klartext.
 * - Daten: localStorage (bleibt nach Neuladen erhalten), Dateien: IndexedDB.
 * Die Daten liegen nur in diesem Browser. Für echten Mehrgeräte-Betrieb Supabase konfigurieren.
 */
import { tr } from '../../i18n';
import { defaultOfficeEvents } from '../content';
import type { AgendaEvent, DocRecord, DocType, Favorite, Profile, SessionUser, UserData } from '../types';
import { BackendError, emptyProfile, uid, type AuthEvent, type Backend, type SignUpInput } from './types';

const PREFIX = 'abroadly.v1.';
const memory = new Map<string, string>();

function storageFor(kind: 'local' | 'session'): Storage | null {
  try {
    const s = kind === 'local' ? window.localStorage : window.sessionStorage;
    const probe = PREFIX + 'probe';
    s.setItem(probe, '1');
    s.removeItem(probe);
    return s;
  } catch {
    return null;
  }
}

export const persistentStorageAvailable = (() => {
  try {
    return storageFor('local') !== null;
  } catch {
    return false;
  }
})();

function read<T>(key: string, kind: 'local' | 'session' = 'local'): T | null {
  const s = storageFor(kind);
  const raw = s ? s.getItem(PREFIX + key) : memory.get(kind + key) ?? null;
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

function write(key: string, value: unknown, kind: 'local' | 'session' = 'local') {
  const raw = JSON.stringify(value);
  const s = storageFor(kind);
  if (s) {
    try {
      s.setItem(PREFIX + key, raw);
      return;
    } catch {
      throw new BackendError(tr('Der Speicher deines Browsers ist voll oder gesperrt. Bitte gib Speicherplatz frei.'));
    }
  }
  memory.set(kind + key, raw);
}

function remove(key: string, kind: 'local' | 'session' = 'local') {
  const s = storageFor(kind);
  if (s) s.removeItem(PREFIX + key);
  else memory.delete(kind + key);
}

// ---------- Passwort-Hashing ----------
function toB64(buf: ArrayBuffer | Uint8Array): string {
  const bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  let s = '';
  bytes.forEach((b) => (s += String.fromCharCode(b)));
  return btoa(s);
}
function fromB64(b64: string): Uint8Array {
  const s = atob(b64);
  const out = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
  return out;
}

async function hashPassword(password: string, salt: Uint8Array): Promise<string> {
  if (!crypto?.subtle) throw new BackendError(tr('Sichere Anmeldung benötigt eine HTTPS-Verbindung.'));
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt: salt as BufferSource, iterations: 210_000, hash: 'SHA-256' },
    key,
    256,
  );
  return toB64(bits);
}

function timingSafeEqual(a: string, b: string) {
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

// ---------- IndexedDB für Dateien ----------
const DB_NAME = 'abroadly-files';
function openDb(): Promise<IDBDatabase | null> {
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => req.result.createObjectStore('files');
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}
const memoryFiles = new Map<string, Blob>();
async function putFile(path: string, blob: Blob) {
  const db = await openDb();
  if (!db) {
    memoryFiles.set(path, blob);
    return;
  }
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction('files', 'readwrite');
    tx.objectStore('files').put(blob, path);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(new BackendError(tr('Die Datei konnte nicht gespeichert werden.')));
  });
}
async function getFile(path: string): Promise<Blob | null> {
  const db = await openDb();
  if (!db) return memoryFiles.get(path) ?? null;
  return new Promise((resolve) => {
    const tx = db.transaction('files', 'readonly');
    const req = tx.objectStore('files').get(path);
    req.onsuccess = () => resolve((req.result as Blob) ?? null);
    req.onerror = () => resolve(null);
  });
}
async function deleteFilesWithPrefix(prefix: string) {
  for (const key of [...memoryFiles.keys()]) if (key.startsWith(prefix)) memoryFiles.delete(key);
  const db = await openDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    const tx = db.transaction('files', 'readwrite');
    const req = tx.objectStore('files').openCursor();
    req.onsuccess = () => {
      const cursor = req.result;
      if (!cursor) return;
      if (String(cursor.key).startsWith(prefix)) cursor.delete();
      cursor.continue();
    };
    tx.oncomplete = () => resolve();
    tx.onerror = () => resolve();
  });
}

async function deleteFile(path: string) {
  const db = await openDb();
  if (!db) {
    memoryFiles.delete(path);
    return;
  }
  await new Promise<void>((resolve) => {
    const tx = db.transaction('files', 'readwrite');
    tx.objectStore('files').delete(path);
    tx.oncomplete = () => resolve();
    tx.onerror = () => resolve();
  });
}

// ---------- Backend ----------
interface Account {
  id: string;
  email: string;
  salt: string;
  hash: string;
  createdAt: string;
}
interface StoredSession {
  user: SessionUser;
  expiresAt: number;
}

const SESSION_KEY = 'session';
const SESSION_DAYS = 30;

const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));

export class LocalBackend implements Backend {
  readonly mode = 'local' as const;
  private listeners = new Set<(event: AuthEvent, user: SessionUser | null) => void>();

  private accounts(): Record<string, Account> {
    return read<Record<string, Account>>('accounts') ?? {};
  }

  private emit(event: AuthEvent, user: SessionUser | null) {
    this.listeners.forEach((l) => l(event, user));
  }

  private setSession(user: SessionUser, remember: boolean) {
    const session: StoredSession = { user, expiresAt: Date.now() + SESSION_DAYS * 864e5 };
    remove(SESSION_KEY, 'local');
    remove(SESSION_KEY, 'session');
    write(SESSION_KEY, session, remember ? 'local' : 'session');
  }

  async getSession(): Promise<SessionUser | null> {
    const s = read<StoredSession>(SESSION_KEY, 'local') ?? read<StoredSession>(SESSION_KEY, 'session');
    if (!s || s.expiresAt < Date.now()) return null;
    const acc = this.accounts()[s.user.email.toLowerCase()];
    return acc ? s.user : null;
  }

  onAuthChange(cb: (event: AuthEvent, user: SessionUser | null) => void) {
    this.listeners.add(cb);
    return () => this.listeners.delete(cb);
  }

  async signUp(input: SignUpInput, remember: boolean) {
    const email = input.email.trim().toLowerCase();
    const accounts = this.accounts();
    if (accounts[email]) throw new BackendError(tr('Zu dieser E-Mail-Adresse besteht bereits ein Konto. Melde dich an oder setze dein Passwort zurück.'), 'user_exists');
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const hash = await hashPassword(input.password, salt);
    const account: Account = { id: uid(), email, salt: toB64(salt), hash, createdAt: new Date().toISOString() };
    accounts[email] = account;
    write('accounts', accounts);
    const data: UserData = {
      profile: emptyProfile(email, {
        firstName: input.firstName.trim(),
        lastName: input.lastName.trim(),
        matrikel: input.matrikel.trim(),
      }),
      favorites: [],
      documents: {},
      events: defaultOfficeEvents(uid),
    };
    write('data.' + account.id, data);
    const user = { id: account.id, email };
    this.setSession(user, remember);
    this.emit('SIGNED_IN', user);
    return { user, needsConfirmation: false };
  }

  async signIn(email: string, password: string, remember: boolean) {
    const acc = this.accounts()[email.trim().toLowerCase()];
    // gleiche Rechenzeit, auch wenn das Konto nicht existiert
    const hash = await hashPassword(password, acc ? fromB64(acc.salt) : new Uint8Array(16));
    if (!acc || !timingSafeEqual(hash, acc.hash)) {
      await delay(350);
      throw new BackendError(tr('E-Mail-Adresse oder Passwort ist nicht korrekt.'), 'invalid_credentials');
    }
    const user = { id: acc.id, email: acc.email };
    this.setSession(user, remember);
    this.emit('SIGNED_IN', user);
    return user;
  }

  async signOut() {
    remove(SESSION_KEY, 'local');
    remove(SESSION_KEY, 'session');
    this.emit('SIGNED_OUT', null);
  }

  async requestPasswordReset(email: string) {
    // Ein rein browserlokales Konto besitzt keinen Mailserver. Keine Schein-Erfolgsmeldung.
    void email;
    throw new BackendError(
      tr('Im Demo-Modus kann Abroadly keine Passwort-E-Mail verschicken. Bitte verbinde die App mit Supabase und veröffentliche einen neuen Netlify-Build.'),
      'email_unavailable',
    );
  }

  async updatePassword(newPassword: string) {
    const user = await this.getSession();
    if (!user) throw new BackendError(tr('Deine Sitzung ist abgelaufen. Bitte melde dich erneut an.'));
    const accounts = this.accounts();
    const acc = accounts[user.email];
    const salt = crypto.getRandomValues(new Uint8Array(16));
    acc.salt = toB64(salt);
    acc.hash = await hashPassword(newPassword, salt);
    write('accounts', accounts);
    this.emit('USER_UPDATED', user);
  }

  /** Prüft das Passwort des angemeldeten Kontos. */
  private async verify(password: string): Promise<Account> {
    const user = await this.getSession();
    if (!user) throw new BackendError(tr('Deine Sitzung ist abgelaufen. Bitte melde dich erneut an.'));
    const acc = this.accounts()[user.email.toLowerCase()];
    if (!acc) throw new BackendError(tr('Deine Sitzung ist abgelaufen. Bitte melde dich erneut an.'));
    const hash = await hashPassword(password, fromB64(acc.salt));
    if (!timingSafeEqual(hash, acc.hash)) {
      await delay(350);
      throw new BackendError(tr('Das aktuelle Passwort ist nicht korrekt.'), 'invalid_credentials');
    }
    return acc;
  }

  async changePassword(currentPassword: string, newPassword: string) {
    await this.verify(currentPassword);
    await this.updatePassword(newPassword);
  }

  async deleteAccount(password: string) {
    const acc = await this.verify(password);
    await deleteFilesWithPrefix(acc.id + '/');
    remove('data.' + acc.id);
    const accounts = this.accounts();
    delete accounts[acc.email];
    write('accounts', accounts);
    await this.signOut();
  }

  private data(userId: string, email = ''): UserData {
    const d = read<UserData>('data.' + userId);
    if (d) return { ...d, profile: { ...emptyProfile(d.profile?.email ?? email), ...d.profile } };
    return { profile: emptyProfile(email), favorites: [], documents: {}, events: defaultOfficeEvents(uid) };
  }

  private persist(userId: string, mut: (d: UserData) => void) {
    const d = this.data(userId);
    mut(d);
    write('data.' + userId, d);
  }

  async loadUserData(user: SessionUser) {
    await delay(120);
    return this.data(user.id, user.email);
  }

  async saveProfile(userId: string, patch: Partial<Profile>) {
    this.persist(userId, (d) => (d.profile = { ...d.profile, ...patch }));
  }

  async saveFavorites(userId: string, favorites: Favorite[]) {
    this.persist(userId, (d) => (d.favorites = favorites));
  }

  async upsertEvent(userId: string, event: AgendaEvent) {
    this.persist(userId, (d) => {
      const i = d.events.findIndex((e) => e.id === event.id);
      if (i >= 0) d.events[i] = event;
      else d.events.push(event);
    });
  }

  async deleteEvent(userId: string, eventId: string) {
    this.persist(userId, (d) => (d.events = d.events.filter((e) => e.id !== eventId)));
  }

  async uploadDocument(userId: string, type: DocType, file: File, previous?: DocRecord) {
    const path = `${userId}/${type}/${Date.now()}-${file.name}`;
    await putFile(path, file);
    if (previous) await deleteFile(previous.path);
    const record: DocRecord = { type, fileName: file.name, size: file.size, path, uploadedAt: new Date().toISOString() };
    this.persist(userId, (d) => (d.documents = { ...d.documents, [type]: record }));
    await delay(450);
    return record;
  }

  async removeDocument(userId: string, record: DocRecord) {
    await deleteFile(record.path);
    this.persist(userId, (d) => {
      const docs = { ...d.documents };
      delete docs[record.type];
      d.documents = docs;
    });
  }

  async getDocumentUrl(_userId: string, record: DocRecord) {
    const blob = await getFile(record.path);
    if (!blob) throw new BackendError(tr('Die Datei ist in diesem Browser nicht mehr verfügbar.'));
    return URL.createObjectURL(blob);
  }
}
