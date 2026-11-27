import type { AgendaEvent, DocRecord, DocType, Favorite, Profile, SessionUser, UserData } from '../types';

export interface SignUpInput {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  matrikel: string;
}

export type AuthEvent = 'SIGNED_IN' | 'SIGNED_OUT' | 'PASSWORD_RECOVERY' | 'USER_UPDATED';

export interface Backend {
  readonly mode: 'supabase' | 'local';
  /** Aktuelle Sitzung (nach Seitenneuladen wiederhergestellt) oder null. */
  getSession(): Promise<SessionUser | null>;
  onAuthChange(cb: (event: AuthEvent, user: SessionUser | null) => void): () => void;
  signUp(input: SignUpInput, remember: boolean): Promise<{ user: SessionUser | null; needsConfirmation: boolean }>;
  signIn(email: string, password: string, remember: boolean): Promise<SessionUser>;
  signOut(): Promise<void>;
  requestPasswordReset(email: string): Promise<void>;
  updatePassword(newPassword: string): Promise<void>;
  /** Prüft das aktuelle Passwort und setzt ein neues (Profil → Passwort ändern). */
  changePassword(currentPassword: string, newPassword: string): Promise<void>;
  /** Löscht Konto, alle Daten und Dateien endgültig (nach Passwortprüfung) und meldet ab. */
  deleteAccount(password: string): Promise<void>;

  loadUserData(user: SessionUser): Promise<UserData>;
  saveProfile(userId: string, patch: Partial<Profile>): Promise<void>;
  saveFavorites(userId: string, favorites: Favorite[]): Promise<void>;
  upsertEvent(userId: string, event: AgendaEvent): Promise<void>;
  deleteEvent(userId: string, eventId: string): Promise<void>;
  uploadDocument(userId: string, type: DocType, file: File, previous?: DocRecord): Promise<DocRecord>;
  removeDocument(userId: string, record: DocRecord): Promise<void>;
  getDocumentUrl(userId: string, record: DocRecord): Promise<string>;
}

export class BackendError extends Error {
  constructor(message: string, public code?: string) {
    super(message);
  }
}

export function uid(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  return 'id-' + Math.random().toString(36).slice(2) + Date.now().toString(36);
}

export function emptyProfile(email: string, partial?: Partial<Profile>): Profile {
  return {
    firstName: '',
    lastName: '',
    matrikel: '',
    email,
    semester: 'Wintersemester 2027/28',
    stayStart: '2027-09',
    stayEnd: '2028-02',
    selectionConfirmed: false,
    confirmedUniversity: null,
    confirmedAt: null,
    notifDeadlines: true,
    notifEvents: true,
    notifStatus: false,
    housingChecklist: [],
    ...partial,
  };
}
