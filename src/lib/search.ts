import { tr, trData } from '../i18n';
import type { IconName } from '../components/Icon';
import type { StepKey } from '../state/data';
import { HOUSING_TIPS, INFO_TEXTS, INFO_TILES, QA_ITEMS, SCHOLARSHIPS, TEMPLATES, type InfoKey, type TemplateDef } from './content';
import { formatDayMonthYear } from './format';
import { DOC_META, DOC_ORDER, type DocType, type UserData } from './types';

/** Was beim Auswählen eines Treffers passiert. */
export type SearchAction =
  | { type: 'route'; route: string }
  | { type: 'info'; key: InfoKey }
  | { type: 'event'; id: string }
  | { type: 'template'; id: TemplateDef['id'] }
  | { type: 'doc'; doc: DocType }
  | { type: 'step'; step: StepKey };

export interface SearchItem {
  id: string;
  title: string;
  subtitle: string;
  category: string;
  icon: IconName;
  /** zusätzlicher Suchtext, wird nicht angezeigt */
  keywords: string;
  action: SearchAction;
}

export function normalize(s: string) {
  return s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ß/g, 'ss');
}

/** Baut den Suchindex aus allen Inhalten der App und den eigenen Daten (in der aktuellen Sprache). */
export function buildSearchIndex(data: UserData | null): SearchItem[] {
  const items: SearchItem[] = [];
  const page = tr('Seite');

  const pages: { route: string; title: string; subtitle: string; icon: IconName; keywords: string }[] = [
    { route: 'start', title: tr('Dashboard'), subtitle: tr('Fortschritt, Zeitstrahl und Übersicht'), icon: 'flag', keywords: tr('Start Übersicht Home') },
    { route: 'profil', title: tr('Profil'), subtitle: tr('Persönliche Daten, Favoriten, Konto & Einstellungen'), icon: 'user', keywords: tr('Konto Einstellungen Sprache Abmelden Passwort löschen Cookies Benachrichtigungen') },
    { route: 'unterlagen', title: tr('Meine Unterlagen'), subtitle: tr('Pflichtunterlagen hochladen und Status ansehen'), icon: 'folder', keywords: tr('Dokumente Upload PDF Bewerbung prüfen') },
    { route: 'vorlagen', title: tr('Vorlagen'), subtitle: tr('Muster & Anleitungen zum Herunterladen'), icon: 'download', keywords: tr('Download Muster CSV') },
    { route: 'infos', title: tr('Wissen & Material'), subtitle: tr('Zusätzliche Informationen und Material'), icon: 'list', keywords: tr('Info Infos Ressourcen Material') },
    { route: 'qa', title: tr('Q&A'), subtitle: tr('Antworten auf häufige Fragen'), icon: 'help', keywords: tr('Fragen FAQ Hilfe') },
    { route: 'stipendien', title: tr('Stipendien'), subtitle: tr('Fördermöglichkeiten im Überblick'), icon: 'award', keywords: tr('Förderung Finanzierung Geld DAAD') },
    { route: 'wohnen', title: tr('Wohnen'), subtitle: tr('Hinweise für deine Unterkunft'), icon: 'home', keywords: tr('Unterkunft Wohnung Miete Checkliste') },
    { route: 'termin-neu', title: tr('Termin hinzufügen'), subtitle: tr('Eigenen Termin oder To-do anlegen'), icon: 'calendar', keywords: tr('Termin Meeting Event To-do Kalender') },
  ];
  pages.forEach((p) => items.push({ id: 'page-' + p.route, title: p.title, subtitle: p.subtitle, category: page, icon: p.icon, keywords: p.keywords, action: { type: 'route', route: p.route } }));

  const scholarships = SCHOLARSHIPS;
  (Object.keys(scholarships) as (keyof typeof scholarships)[]).forEach((k) =>
    items.push({
      id: 'scholarship-' + k,
      title: scholarships[k].title,
      subtitle: tr('Stipendium · Detailansicht'),
      category: tr('Stipendien'),
      icon: 'award',
      keywords: tr(scholarships[k].about),
      action: { type: 'route', route: 'stipendium-' + k },
    }),
  );

  INFO_TILES.forEach((t) => {
    if ('route' in t.target) return; // Seiten sind oben bereits enthalten
    const info = INFO_TEXTS[t.target.info];
    items.push({
      id: 'info-' + t.key,
      title: tr(t.title).replace('-\n', '').replace('\n', ' '),
      subtitle: tr(t.subtitle),
      category: tr('Wissen & Material'),
      icon: t.icon,
      keywords: info.body.map((b) => tr(b)).join(' '),
      action: { type: 'info', key: t.target.info },
    });
  });
  (['datenschutz', 'impressum', 'zeitstrahl', 'fortschritt'] as InfoKey[]).forEach((k) => {
    const info = INFO_TEXTS[k];
    items.push({ id: 'info-' + k, title: tr(info.title), subtitle: tr('Information'), category: tr('Wissen & Material'), icon: 'info', keywords: info.body.map((b) => tr(b)).join(' '), action: { type: 'info', key: k } });
  });

  QA_ITEMS.forEach((q) =>
    items.push({
      id: 'qa-' + q.id,
      title: tr(q.question),
      subtitle: tr(q.category),
      category: tr('Q&A'),
      icon: 'help',
      keywords: `${tr(q.answer)} ${tr(q.hint)}`,
      action: { type: 'route', route: 'qa-' + q.id },
    }),
  );

  HOUSING_TIPS.forEach((h, i) =>
    items.push({ id: 'housing-' + i, title: tr(h.title), subtitle: tr('Wohnen'), category: tr('Wissen & Material'), icon: h.icon, keywords: tr(h.text), action: { type: 'route', route: 'wohnen' } }),
  );

  TEMPLATES.forEach((t) =>
    items.push({ id: 'tpl-' + t.id, title: tr(t.title), subtitle: tr(t.subtitle), category: tr('Vorlagen'), icon: 'download', keywords: tr(t.description), action: { type: 'template', id: t.id } }),
  );

  if (data) {
    DOC_ORDER.forEach((d) => {
      const rec = data.documents[d];
      items.push({
        id: 'doc-' + d,
        title: tr(DOC_META[d].title),
        subtitle: rec ? `${tr('Hochgeladen')} · ${rec.fileName}` : tr('Fehlt noch'),
        category: tr('Unterlagen'),
        icon: 'file',
        keywords: `${tr(DOC_META[d].description)} ${rec?.fileName ?? ''}`,
        action: { type: 'doc', doc: d },
      });
    });

    const stepLabels: Record<StepKey, string> = {
      personal: tr('Persönliche Angaben'),
      university: tr('Wunschhochschule'),
      la: tr('Learning Agreement'),
      lang: tr('Sprachnachweis'),
    };
    (Object.keys(stepLabels) as StepKey[]).forEach((k) =>
      items.push({ id: 'step-' + k, title: stepLabels[k], subtitle: tr('Etappe im Fortschritt'), category: tr('Fortschritt'), icon: 'check', keywords: tr('Etappe Schritt Fortschritt'), action: { type: 'step', step: k } }),
    );

    data.events.forEach((e) => {
      const title = e.createdBy === 'office' ? trData(e.title) : e.title;
      items.push({
        id: 'event-' + e.id,
        title,
        subtitle: `${formatDayMonthYear(e.date)}${e.kind !== 'todo' ? ', ' + e.start : ''}`,
        category: tr('Termine'),
        icon: e.kind === 'todo' ? 'todo' : e.kind === 'meeting' ? 'users' : 'calendar',
        keywords: `${e.location} ${e.note} ${e.organizer} ${e.kind}`,
        action: { type: 'event', id: e.id },
      });
    });

    data.favorites.forEach((f, i) =>
      items.push({
        id: 'fav-' + f.id,
        title: trData(f.name),
        subtitle: `${tr('Favorit')} ${i + 1}${f.location ? ' · ' + trData(f.location) : ''}`,
        category: tr('Favoriten'),
        icon: 'cap',
        keywords: `${f.name} ${f.location}`,
        action: { type: 'route', route: 'profil' },
      }),
    );
  }
  return items;
}

/** Alle Suchbegriffe müssen vorkommen; Treffer im Titel werden höher gewichtet. */
export function searchItems(index: SearchItem[], query: string, limit = 8): SearchItem[] {
  const terms = normalize(query).split(/\s+/).filter(Boolean);
  if (!terms.length) return [];
  const scored: { item: SearchItem; score: number }[] = [];
  index.forEach((item) => {
    const title = normalize(item.title);
    const rest = normalize(`${item.subtitle} ${item.category} ${item.keywords}`);
    let score = 0;
    for (const t of terms) {
      if (title.startsWith(t)) score += 6;
      else if (title.split(/[\s\-/·]+/).some((w) => w.startsWith(t))) score += 4;
      else if (title.includes(t)) score += 3;
      else if (rest.includes(t)) score += 1;
      else return;
    }
    scored.push({ item, score });
  });
  return scored.sort((a, b) => b.score - a.score).slice(0, limit).map((s) => s.item);
}
