import { useSyncExternalStore } from 'react';
import { EN } from './en';

/**
 * Schlanke Übersetzung: Der deutsche Originaltext ist zugleich der Schlüssel.
 * `tr('Profil')` liefert auf Deutsch „Profil“, auf Englisch den Eintrag aus en.ts.
 * Platzhalter: `tr('{name} wurde entfernt.', { name })`.
 * Fehlt eine Übersetzung, bleibt der deutsche Text stehen (und es gibt im Dev-Modus eine Warnung).
 */
export type Lang = 'de' | 'en';
export const LANGUAGES: { value: Lang; label: string; short: string }[] = [
  { value: 'de', label: 'Deutsch', short: 'DE' },
  { value: 'en', label: 'English', short: 'EN' },
];

const STORAGE_KEY = 'abroadly.lang';
const listeners = new Set<() => void>();

function detect(): Lang {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored === 'de' || stored === 'en') return stored;
  } catch {
    /* Speicher gesperrt */
  }
  const nav = typeof navigator !== 'undefined' ? navigator.language?.toLowerCase() ?? 'de' : 'de';
  return nav.startsWith('de') ? 'de' : 'en';
}

let current: Lang = typeof window === 'undefined' ? 'de' : detect();
if (typeof document !== 'undefined') document.documentElement.lang = current;

export function getLang(): Lang {
  return current;
}

export function setLang(lang: Lang) {
  if (lang === current) return;
  current = lang;
  try {
    window.localStorage.setItem(STORAGE_KEY, lang);
  } catch {
    /* ignore */
  }
  document.documentElement.lang = lang;
  listeners.forEach((l) => l());
}

const warned = new Set<string>();

export function tr(text: string, vars?: Record<string, string | number>): string {
  let out = text;
  if (current === 'en') {
    const hit = EN[text];
    if (hit !== undefined) out = hit;
    else if (import.meta.env?.DEV && text && !warned.has(text)) {
      warned.add(text);
      console.warn('[i18n] Fehlende Übersetzung:', text);
    }
  }
  if (vars) out = out.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m));
  return out;
}

/** Übersetzt nur, wenn ein Eintrag existiert (für Nutzerdaten wie Hochschulnamen). */
export function trData(text: string): string {
  return current === 'en' ? EN[text] ?? text : text;
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

/** Hook: rendert bei Sprachwechsel neu. */
export function useI18n() {
  const lang = useSyncExternalStore(subscribe, getLang, getLang);
  return { lang, setLang, t: tr };
}

/** Locale-String für Intl/Date-APIs. */
export function locale(): string {
  return current === 'en' ? 'en-GB' : 'de-DE';
}
