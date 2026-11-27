export type DocType = 'cv' | 'grades' | 'la' | 'lang';

export interface Profile {
  firstName: string;
  lastName: string;
  matrikel: string;
  email: string;
  semester: string;
  stayStart: string; // YYYY-MM
  stayEnd: string; // YYYY-MM
  selectionConfirmed: boolean;
  confirmedUniversity: string | null;
  confirmedAt: string | null;
  notifDeadlines: boolean;
  notifEvents: boolean;
  notifStatus: boolean;
  housingChecklist: string[];
}

export interface Favorite {
  id: string;
  name: string;
  location: string;
}

export interface DocRecord {
  type: DocType;
  fileName: string;
  size: number;
  path: string;
  uploadedAt: string;
}

export type EventKind = 'meeting' | 'todo' | 'event';
export type Reminder = 'none' | '15m' | '1h' | '1d';

export interface AgendaEvent {
  id: string;
  kind: EventKind;
  title: string;
  step: number;
  date: string; // YYYY-MM-DD
  start: string; // HH:MM
  end: string; // HH:MM
  timezone: string;
  locationType: 'vor-ort' | 'online';
  location: string;
  note: string;
  reminder: Reminder;
  emailReminder: boolean;
  organizer: string;
  status: 'open' | 'confirmed' | 'done';
  createdBy: 'user' | 'office';
  createdAt: string;
}

export interface UserData {
  profile: Profile;
  favorites: Favorite[];
  documents: Partial<Record<DocType, DocRecord>>;
  events: AgendaEvent[];
}

export interface SessionUser {
  id: string;
  email: string;
}

export const MAX_FAVORITES = 5;
export const MAX_FILE_SIZE = 5 * 1024 * 1024;

export const DOC_META: Record<DocType, { title: string; description: string; short: string }> = {
  cv: { title: 'Lebenslauf', description: 'Dein aktueller Lebenslauf.', short: 'LV' },
  grades: { title: 'Notenübersicht', description: 'Aktuelle Übersicht deiner Studienleistungen und Noten.', short: 'Noten' },
  la: { title: 'Learning Agreement', description: 'Vereinbarung über die Kurse, die du im Ausland belegst.', short: 'LA' },
  lang: { title: 'Sprachnachweis', description: 'Nachweis deiner Sprachkenntnisse für die Wunschhochschule.', short: 'SN' },
};

export const DOC_ORDER: DocType[] = ['cv', 'grades', 'la', 'lang'];
