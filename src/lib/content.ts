import type { IconName } from '../components/Icon';
import { tr } from '../i18n';
import type { AgendaEvent } from './types';

/** Texte der Info-Sheets – wörtlich aus dem Figma-Design übernommen. */
export const INFO_TEXTS = {
  angebote: { title: 'Angebote', body: ['Vergleiche Studienangebot, Unterrichtssprache und Semesterzeiten deiner Wunschhochschulen.'] },
  angebot: { title: 'Angebot', body: ['Vergleiche Studienangebot, Unterrichtssprache und Semesterzeiten deiner Wunschhochschulen.'] },
  kosten: { title: 'Kosten', body: ['Denke an Unterkunft, Lebenshaltung, Anreise und Versicherungen. Fördermöglichkeiten findest du unter Stipendien.'] },
  anerkennung: { title: 'Anerkennung', body: ['Stimme deine Kurswahl und das Learning Agreement vor deinem Aufenthalt mit der zuständigen Studienberatung ab.'] },
  bewerbung: { title: 'Bewerbung', body: ['Prüfe deine Daten, priorisiere deine Favoriten und ergänze die Dokumente. Bestätige anschließend deine Auswahl.'] },
  kontakt: { title: 'Kontakt', body: ['Das International Office ist deine Anlaufstelle bei Fragen zu Bewerbung und Auslandsaufenthalt. Kontaktdaten werden hier ergänzt.'] },
  ankunft: { title: 'Ankunft', body: ['Plane die Fahrt zu deiner Unterkunft und kläre Schlüsselübergabe und Erreichbarkeit. Halte Reisedokumente und Zulassungsunterlagen griffbereit.'] },
  anmeldung: { title: 'Anmeldung', body: ['Informiere dich nach Feststehen deiner Unterkunft bei der zuständigen Stadt über Termin, Verfahren und Fristen. Häufig brauchst du ein Identitätsdokument und eine Wohnungsgeberbestätigung.'] },
  krankenversicherung: { title: 'Krankenversicherung', body: ['Kläre früh mit deiner Hochschule, in welcher Form dein Versicherungsstatus gemeldet werden muss. Deine Krankenkasse sagt dir, welche Schritte nötig sind.'] },
  einschreibung: { title: 'Einschreibung', body: ['Die Zulassung ist noch nicht automatisch die Einschreibung. Prüfe im Hochschulportal Frist, geforderte Dokumente und Zahlungen wie den Semesterbeitrag.'] },
  stipendienfragen: { title: 'Stipendienfragen', body: ['Welche Förderung passt, hängt von deinem Vorhaben ab. Unter Arten findest du die Förderangebote.'] },
  'weitere-foerderung': { title: 'Weitere Förderung', body: ['Platzhalter für ein weiteres Förderprogramm. DAAD und JW sind als Detailansichten verknüpft.'] },
  zeitstrahl: {
    title: 'So liest du den Zeitstrahl',
    body: [
      'Das Flugzeug zeigt deinen Fortschritt auf dem Weg zum Abflug. „Heute“ zeigt das aktuelle Datum: Bleib mit dem Flugzeug vor der Linie.',
      'Die Pins zeigen, was wann dran ist: To-do, Meeting oder Event. Tippe auf einen Pin für die genauen Daten.',
    ],
    button: 'Verstanden',
  },
  fortschritt: {
    title: 'Dein Fortschritt',
    body: [
      'Vier Etappen bringen dich zum Abflug: Persönliche Angaben, Wunschhochschule, Learning Agreement und Sprachnachweis.',
      'Tippe auf eine Etappe, um direkt dort weiterzuarbeiten.',
    ],
    button: 'Verstanden',
  },
  'erst-bestaetigen': {
    title: 'Erst die Hochschule bestätigen',
    body: ['Bestätige zuerst deine Wunschhochschule im Profil. Danach kannst du das Learning Agreement hochladen.'],
  },
  'naechster-upload': {
    title: 'Nächster Upload',
    body: ['Hinterlege zuerst das Learning Agreement. Anschließend kannst du den Sprachnachweis ergänzen.'],
  },
  'vorlage-platzhalter': { title: 'Vorlage Platzhalter', body: ['In der Skizze ist dieser Bereich für eine weitere Vorlage vorgesehen. Sobald sie verfügbar ist, kannst du sie hier herunterladen.'] },
  datenschutz: {
    title: 'Datenschutz',
    body: [
      'Abroadly verarbeitet die Angaben aus deinem Konto (Name, Matrikelnummer, E-Mail-Adresse), deine Favoriten, Termine und hochgeladenen Dokumente ausschließlich, um dich durch die Bewerbung für dein Auslandssemester zu führen.',
      'Passwörter werden nie im Klartext gespeichert. Deine Daten sind nur für dich sichtbar und werden nicht an Dritte weitergegeben.',
      'Cookies & lokaler Speicher: Notwendige Einträge speichern deine Anmeldung, die gewählte Sprache und deine Cookie-Auswahl. Sie sind für den Betrieb erforderlich.',
      'Analyse: Nur wenn du zustimmst, nutzen wir PostHog (Server in der EU), um anonymisierte Nutzungsstatistiken zu erheben – z. B. welche Seiten aufgerufen werden. Dabei werden keine Namen, E-Mail-Adressen oder Dokumentinhalte übertragen. Deine Einwilligung kannst du jederzeit im Profil unter „Cookie-Einstellungen“ widerrufen.',
      'Du kannst deine Daten im Profil herunterladen und dein Konto dort jederzeit vollständig löschen.',
      'Die vollständigen Datenschutzhinweise deiner Hochschule werden hier ergänzt.',
    ],
  },
  impressum: {
  title: 'Impressum',
  body: [
    'Abroadly · Auslandssemester & Studienstart.',
    'Abroadly ist ein studentisches Projekt, das im Rahmen eines Hochschulprojekts entwickelt wurde und Informationen rund um das Thema Auslandssemester und Studienstart bereitstellt.',
    'Bei Fragen, Anmerkungen oder sonstigen Anliegen zum Projekt wenden Sie sich gerne an Prof. Feierabend.',
    'Kontakt: David.Feierabend@Reutlingen-University.DE oder an das Projektteam unter Rafael.Riesle@Student.Reutlingen-University.DE',
  ],
},
} satisfies Record<string, { title: string; body: string[]; button?: string }>;

export type InfoKey = keyof typeof INFO_TEXTS;

export interface InfoTile {
  key: string;
  title: string;
  subtitle: string;
  icon: IconName;
  target: { route: string } | { info: InfoKey };
}

export const INFO_TILES: InfoTile[] = [
  { key: 'angebote', title: 'Angebote', subtitle: 'Welche Hochschule passt zu dir?', icon: 'cap', target: { info: 'angebote' } },
  { key: 'stipendien', title: 'Stipendien', subtitle: 'Arten, Fragen & Antworten', icon: 'award', target: { route: 'stipendien' } },
  { key: 'wohnen', title: 'Wohnen', subtitle: 'Unterkunft am Studienort finden', icon: 'home', target: { route: 'wohnen' } },
  { key: 'bewerbung', title: 'Bewerbung', subtitle: 'Schritte und Unterlagen', icon: 'file', target: { info: 'bewerbung' } },
  { key: 'anerkennung', title: 'Anerkennung', subtitle: 'Leistungen im Ausland anrechnen', icon: 'badge', target: { info: 'anerkennung' } },
  { key: 'vorlagen', title: 'Vorlagen', subtitle: 'Muster & Anleitungen zum Herunterladen', icon: 'download', target: { route: 'vorlagen' } },
  { key: 'kontakt', title: 'Kontakt', subtitle: 'Deine Anlaufstellen auf einen Blick', icon: 'mail', target: { info: 'kontakt' } },
  { key: 'ankunft', title: 'Ankunft', subtitle: 'Die ersten Tage vorbereiten', icon: 'pin', target: { info: 'ankunft' } },
  { key: 'anmeldung', title: 'Anmeldung', subtitle: 'Bei der Stadt anmelden', icon: 'file', target: { info: 'anmeldung' } },
  { key: 'krankenversicherung', title: 'Kranken-\nversicherung', subtitle: 'Nachweis und Meldung', icon: 'heart', target: { info: 'krankenversicherung' } },
  { key: 'einschreibung', title: 'Einschreibung', subtitle: 'Zulassung und Frist prüfen', icon: 'cap', target: { info: 'einschreibung' } },
];

export interface QAItem {
  id: string;
  category: string;
  question: string;
  answer: string;
  hint: string;
  link?: { label: string; route: string };
}

export const QA_ITEMS: QAItem[] = [
  {
    id: 'ankunft',
    category: 'Ankunft',
    question: 'Was sollte ich für die ersten Tage vorbereiten?',
    answer:
      'Plane die Fahrt zu deiner Unterkunft und kläre Schlüsselübergabe und Erreichbarkeit. Halte Reisedokumente, Zulassungsunterlagen und wichtige Nachweise griffbereit. Welche Einreise- und Aufenthaltsunterlagen du brauchst, hängt von deiner persönlichen Situation ab.',
    hint: 'Orientierung: Hochschule und International Office',
  },
  {
    id: 'anmeldung',
    category: 'Anmeldung',
    question: 'Wie bereite ich die Anmeldung bei der Stadt vor?',
    answer:
      'Informiere dich nach Feststehen deiner Unterkunft bei der zuständigen Stadt über Termin, Verfahren und Fristen. Häufig brauchst du ein Identitätsdokument und eine Wohnungsgeberbestätigung.',
    hint: 'Orientierung: Bürgerbüro bzw. Meldebehörde am Studienort',
  },
  {
    id: 'krankenversicherung',
    category: 'Krankenversicherung',
    question: 'Welchen Versicherungsnachweis brauche ich fürs Studium?',
    answer:
      'Kläre früh mit deiner Hochschule, in welcher Form dein Versicherungsstatus gemeldet werden muss. Deine Krankenkasse sagt dir, welche Schritte nötig sind.',
    hint: 'Orientierung: Krankenkasse und Studierendensekretariat',
  },
  {
    id: 'einschreibung',
    category: 'Einschreibung',
    question: 'Wie schließe ich meine Einschreibung ab?',
    answer:
      'Die Zulassung ist noch nicht automatisch die Einschreibung. Prüfe im Hochschulportal Frist, geforderte Dokumente und Zahlungen wie den Semesterbeitrag.',
    hint: 'Orientierung: Hochschulportal der Gasthochschule',
  },
  {
    id: 'wohnen',
    category: 'Wohnen',
    question: 'Worauf sollte ich vor dem Mietvertrag achten?',
    answer:
      'Kläre Vertrag, Gesamtkosten und Übergabetermin. Frage nach der Wohnungsgeberbestätigung, besichtige die Unterkunft vor Ort oder per Live-Video und zahle nicht unter Druck – sei bei Vorkasse vor Vertragsprüfung vorsichtig.',
    hint: 'Orientierung: Studierendenwerk und International Office',
    link: { label: 'Mehr zum Wohnen', route: 'wohnen' },
  },
];

export const SCHOLARSHIPS = {
  daad: {
    title: 'DAAD',
    about: 'Platzhalter für die Beschreibung des DAAD-Angebots. Förderumfang und Bedingungen werden hier ergänzt.',
  },
  jw: {
    title: 'JW',
    about: 'Platzhalter für die Beschreibung des JW-Angebots. Förderumfang und Bedingungen werden hier ergänzt.',
  },
} as const;

export const SCHOLARSHIP_SECTIONS = {
  requirements: 'Platzhalter für Studienphase, Zielregion und weitere Förderkriterien.',
  documents: 'Hier werden später die erforderlichen Nachweise und Bewerbungsfristen ergänzt. Noch keine verbindlichen Förderangaben.',
};

/** Auswahlliste für „Hochschule hinzufügen“ (Ziel = Studienort, wie im Design). */
export const UNIVERSITY_CATALOG: { name: string; location: string }[] = [
  { name: 'Barcelona', location: 'Barcelona, Spanien' },
  { name: 'Utrecht', location: 'Utrecht, Niederlande' },
  { name: 'Bologna', location: 'Bologna, Italien' },
  { name: 'Valencia', location: 'Valencia, Spanien' },
  { name: 'Madrid', location: 'Madrid, Spanien' },
  { name: 'Granada', location: 'Granada, Spanien' },
  { name: 'Lissabon', location: 'Lissabon, Portugal' },
  { name: 'Porto', location: 'Porto, Portugal' },
  { name: 'Mailand', location: 'Mailand, Italien' },
  { name: 'Rom', location: 'Rom, Italien' },
  { name: 'Lyon', location: 'Lyon, Frankreich' },
  { name: 'Paris', location: 'Paris, Frankreich' },
  { name: 'Maastricht', location: 'Maastricht, Niederlande' },
  { name: 'Amsterdam', location: 'Amsterdam, Niederlande' },
  { name: 'Leuven', location: 'Leuven, Belgien' },
  { name: 'Wien', location: 'Wien, Österreich' },
  { name: 'Zürich', location: 'Zürich, Schweiz' },
  { name: 'Prag', location: 'Prag, Tschechien' },
  { name: 'Krakau', location: 'Krakau, Polen' },
  { name: 'Ljubljana', location: 'Ljubljana, Slowenien' },
  { name: 'Kopenhagen', location: 'Kopenhagen, Dänemark' },
  { name: 'Stockholm', location: 'Stockholm, Schweden' },
  { name: 'Göteborg', location: 'Göteborg, Schweden' },
  { name: 'Oslo', location: 'Oslo, Norwegen' },
  { name: 'Helsinki', location: 'Helsinki, Finnland' },
  { name: 'Tallinn', location: 'Tallinn, Estland' },
  { name: 'Dublin', location: 'Dublin, Irland' },
];

export const SEMESTER_OPTIONS = [
  'Wintersemester 2026/27',
  'Sommersemester 2027',
  'Wintersemester 2027/28',
  'Sommersemester 2028',
  'Wintersemester 2028/29',
];

export const STEP_OPTIONS = [
  { value: 1, label: '1 · Persönliche Angaben' },
  { value: 2, label: '2 · Wunschhochschule' },
  { value: 3, label: '3 · Unterlagen' },
  { value: 4, label: '4 · Sprachnachweis' },
];

export const TIMEZONE_OPTIONS = [
  { value: 'Europe/Berlin', label: 'Europe/Berlin · MEZ (UTC+01:00)' },
  { value: 'Europe/Madrid', label: 'Europe/Madrid · MEZ (UTC+01:00)' },
  { value: 'Europe/Amsterdam', label: 'Europe/Amsterdam · MEZ (UTC+01:00)' },
  { value: 'Europe/Rome', label: 'Europe/Rome · MEZ (UTC+01:00)' },
  { value: 'Europe/Lisbon', label: 'Europe/Lisbon · WEZ (UTC+00:00)' },
  { value: 'Europe/London', label: 'Europe/London · GMT (UTC+00:00)' },
  { value: 'Europe/Helsinki', label: 'Europe/Helsinki · OEZ (UTC+02:00)' },
];

export const REMINDER_OPTIONS = [
  { value: 'none', label: 'Keine' },
  { value: '15m', label: '15 Minuten vorher' },
  { value: '1h', label: '1 Stunde vorher' },
  { value: '1d', label: '1 Tag vorher' },
] as const;

export function reminderLabel(value: string): string {
  return tr(REMINDER_OPTIONS.find((o) => o.value === value)?.label ?? 'Keine');
}

export const HOUSING_CHECKLIST = [
  { id: 'vertrag', label: 'Vertrag prüfen' },
  { id: 'kosten', label: 'Gesamtkosten klären' },
  { id: 'uebergabe', label: 'Übergabetermin festhalten' },
  { id: 'wgb', label: 'Wohnungsgeberbestätigung anfragen' },
];

export const HOUSING_TIPS: { icon: IconName; title: string; text: string }[] = [
  { icon: 'shield', title: 'Angebot und Identität prüfen', text: 'Besichtige die Unterkunft vor Ort oder per Live-Video. Prüfe, wer vermietet und ob die Angaben im Vertrag dazu passen.' },
  { icon: 'alert', title: 'Nicht unter Druck zahlen', text: 'Sei bei Vorkasse vor Vertragsprüfung, Geldtransfers oder angeblichem Schlüsselversand vorsichtig. Lass Unklares unabhängig prüfen.' },
  { icon: 'list', title: 'Gesamtkosten vergleichen', text: 'Frage nach Kaltmiete, Nebenkosten, Strom, Internet und Kaution. „Warmmiete“ kann je nach Angebot Unterschiedliches umfassen.' },
  { icon: 'lock', title: 'Unterlagen bewusst teilen', text: 'Versende sensible Dokumente nur, wenn nötig und an geprüfte Empfänger. Kennzeichne Kopien für den jeweiligen Zweck.' },
];

export interface TemplateDef {
  id: 'wunschsemester' | 'notenuebersicht' | 'platzhalter';
  title: string;
  subtitle: string;
  description: string;
  fileName?: string;
  csv?: string;
}

export const TEMPLATES: TemplateDef[] = [
  {
    id: 'wunschsemester',
    title: 'Wunschsemester',
    subtitle: 'Vorlage zur Planung deines Wunschsemesters',
    description: 'Plane hier die Kurse an deiner Wunschhochschule und ordne sie den Modulen deines Studiengangs zu. Die Tabelle lässt sich mit Excel, Numbers oder Google Sheets öffnen und ausfüllen.',
    fileName: 'Abroadly_Vorlage_Wunschsemester.csv',
    csv: [
      'Kurs an der Wunschhochschule;Kurscode;ECTS;Entsprechendes Modul an der Heimathochschule;ECTS;Anmerkung',
      ';;;;;',
      ';;;;;',
      ';;;;;',
      ';;;;;',
      ';;;;;',
      'Summe;;;;;',
    ].join('\r\n'),
  },
  {
    id: 'notenuebersicht',
    title: 'Notenübersicht',
    subtitle: 'Vorlage für deine Notenübersicht',
    description: 'Trage deine bisherigen Module, Noten und ECTS-Punkte ein. Lass die Übersicht anschließend von deinem Prüfungsamt bestätigen, falls deine Wunschhochschule das verlangt.',
    fileName: 'Abroadly_Vorlage_Notenuebersicht.csv',
    csv: [
      'Modul;Semester;Note;ECTS;Status',
      ';;;;',
      ';;;;',
      ';;;;',
      ';;;;',
      ';;;;',
      'Durchschnitt;;;;',
    ].join('\r\n'),
  },
  {
    id: 'platzhalter',
    title: 'Platzhalter',
    subtitle: 'Weitere Vorlage · folgt',
    description: 'In der Skizze ist dieser Bereich für eine weitere Vorlage vorgesehen. Sobald sie verfügbar ist, kannst du sie hier herunterladen.',
  },
];

/** Standardtermine des International Office für neue Konten (Musterfristen aus dem Design). */
export function defaultOfficeEvents(makeId: () => string): AgendaEvent[] {
  const now = new Date().toISOString();
  return [
    {
      id: makeId(),
      kind: 'meeting',
      title: 'Beratungsgespräch',
      step: 2,
      date: '2026-12-05',
      start: '14:30',
      end: '15:00',
      timezone: 'Europe/Berlin',
      locationType: 'online',
      location: 'Online',
      note: '',
      reminder: '1d',
      emailReminder: false,
      organizer: 'International Office',
      status: 'confirmed',
      createdBy: 'office',
      createdAt: now,
    },
    {
      id: makeId(),
      kind: 'event',
      title: 'Infoabend Auslandssemester',
      step: 3,
      date: '2026-12-20',
      start: '18:00',
      end: '19:30',
      timezone: 'Europe/Berlin',
      locationType: 'vor-ort',
      location: 'Wird noch bekannt gegeben',
      note: '',
      reminder: '1d',
      emailReminder: false,
      organizer: 'International Office',
      status: 'open',
      createdBy: 'office',
      createdAt: now,
    },
  ];
}

/** Musterfrist des Bewerbungs-To-dos aus dem Design. */
export const TODO_DEADLINE = '2026-11-15';
