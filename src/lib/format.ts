import { getLang, locale, tr } from '../i18n';

const MONTHS = {
  de: {
    short: ['Jan.', 'Feb.', 'März', 'Apr.', 'Mai', 'Juni', 'Juli', 'Aug.', 'Sept.', 'Okt.', 'Nov.', 'Dez.'],
    long: ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'],
  },
  en: {
    short: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
    long: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
  },
};

const months = () => MONTHS[getLang()];

export function parseISODate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function toISODate(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function todayISO(): string {
  return toISODate(new Date());
}

export function addDays(iso: string, days: number): string {
  const d = parseISODate(iso);
  d.setDate(d.getDate() + days);
  return toISODate(d);
}

/** „5. Dez.“ bzw. „5 Dec“ */
export function formatDayMonth(iso: string): string {
  const d = parseISODate(iso);
  return getLang() === 'en' ? `${d.getDate()} ${months().short[d.getMonth()]}` : `${d.getDate()}. ${months().short[d.getMonth()]}`;
}

/** „5. Dez. 2026“ bzw. „5 Dec 2026“ */
export function formatDayMonthYear(iso: string): string {
  const d = parseISODate(iso);
  return `${formatDayMonth(iso)} ${d.getFullYear()}`;
}

/** „September 2027“ aus „2027-09“ */
export function formatMonthYear(ym: string): string {
  if (!ym) return '–';
  const [y, m] = ym.split('-').map(Number);
  if (!y || !m) return ym;
  return `${months().long[m - 1]} ${y}`;
}

export function monthShort(monthIndex: number): string {
  return months().short[((monthIndex % 12) + 12) % 12];
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  const mb = (bytes / (1024 * 1024)).toFixed(1);
  return `${getLang() === 'de' ? mb.replace('.', ',') : mb} MB`;
}

export function formatDateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleString(locale(), { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

/** Kurzes Semesterlabel für die Dashboard-Kachel („2027/28“). */
export function semesterShort(semester: string): string {
  const m = semester.match(/(\d{4}(?:\/\d{2})?)/);
  return m ? m[1] : semester || '–';
}

/** „Wintersemester“ / „Sommersemester“ aus dem gespeicherten Semester-Text. */
export function semesterKind(semester: string): string {
  if (semester.startsWith('Winter')) return tr('Wintersemester');
  if (semester.startsWith('Sommer')) return tr('Sommersemester');
  return ' ';
}

/** Gespeicherten Semester-Text („Wintersemester 2027/28“) in der aktuellen Sprache anzeigen. */
export function semesterLabel(semester: string): string {
  return semester.replace(/^Wintersemester/, tr('Wintersemester')).replace(/^Sommersemester/, tr('Sommersemester'));
}
